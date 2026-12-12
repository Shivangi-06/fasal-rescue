import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, loadDb } from '../src/app.js';
import { splitDictation } from '../src/mitra.js';
import { WISPR_URL, languagesFor, checkAudio, wisprSpeaks } from '../src/wispr.js';

// a tiny valid-looking WAV, base64 ("RIFF....WAVE")
const WAV = Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ').toString('base64');

function server(svc) {
  const srv = createApp({ svc: { fetch: null, ai: null, wispr: null, ...svc } }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (path, body) => {
    const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json() };
  };
  return { srv, call };
}

test('Wispr mic: without a key the app says so and the client falls back to the device mic', async () => {
  const { srv, call } = server();
  try {
    assert.equal((await call('/api/meta')).body.wispr.enabled, false);
    const r = await call('/api/voice/transcribe', { audio: WAV, lang: 'hi' });
    assert.equal(r.status, 503);
    assert.equal(r.body.error, 'wispr_not_configured');
  } finally {
    srv.close();
  }
});

test('Wispr mic: audio goes to the Wispr Flow API with the key, Hinglish languages and village names', async () => {
  let sent = null;
  const fakeFetch = async (url, init) => {
    sent = { url, headers: init.headers, body: JSON.parse(init.body) };
    return { ok: true, status: 200, json: async () => ({ id: 'x', text: 'Kal baarish hai, meri dhaan ki fasal taiyaar hai.', detected_language: 'hi', total_time: 420 }) };
  };
  const { srv, call } = server({ fetch: fakeFetch, wispr: { key: 'test-key', url: WISPR_URL } });
  try {
    assert.equal((await call('/api/meta')).body.wispr.enabled, true);
    const r = await call('/api/voice/transcribe', { audio: WAV, lang: 'hi' });
    assert.equal(r.status, 200);
    assert.equal(r.body.text, 'Kal baarish hai, meri dhaan ki fasal taiyaar hai.');
    assert.equal(r.body.engine, 'wispr-flow');
    assert.equal(sent.url, WISPR_URL);
    assert.equal(sent.headers.authorization, 'Bearer test-key');
    assert.equal(sent.body.language[0], 'hi');
    assert.deepEqual(sent.body.language, ['hi', 'en'], 'the farmer\'s language plus English, as Wispr advises');
    assert.equal(sent.body.audio, WAV);
    assert.ok(sent.body.context.dictionary_context.includes('Kanke'));
  } finally {
    srv.close();
  }
});

test('Wispr mic: bad audio is refused and a Wispr error is reported, not crashed on', async () => {
  const failing = async () => ({ ok: false, status: 401, json: async () => ({ detail: 'Invalid API key' }) });
  const { srv, call } = server({ fetch: failing, wispr: { key: 'bad', url: WISPR_URL } });
  try {
    assert.equal((await call('/api/voice/transcribe', { audio: 'not audio!' })).body.error, 'audio_not_base64');
    assert.equal((await call('/api/voice/transcribe', { audio: Buffer.from('hello').toString('base64') })).body.error, 'audio_not_wav');
    const r = await call('/api/voice/transcribe', { audio: WAV, lang: 'hi' });
    assert.equal(r.status, 502);
    assert.equal(r.body.error, 'wispr_failed');
  } finally {
    srv.close();
  }
  assert.equal(checkAudio(WAV, 10), 'audio_too_long');
  assert.equal(languagesFor('ta')[0], 'ta');
  assert.deepEqual(languagesFor('ta'), ['ta', 'en']);
  assert.deepEqual(languagesFor('ml'), ['ml', 'en'], 'Malayalam: heard by Wispr, answered by the AI');
  assert.equal(wisprSpeaks('or'), false, 'Odia is not on Wispr\'s list: the phone mic is used');
});

test('Kisan Mitra: one dictation is split into one rescue per farmer, shared details apply to all', () => {
  const db = loadDb();
  const ctx = { villages: db.villages, lang: 'hi' };
  const a = splitDictation('Sab Kanke ke hain, kal baarish hai. Ramesh ji, teen acre dhaan, harvester. Sunita devi, do acre gehun, chaar mazdoor. Haan ji, Mohan bhai, paanch acre makka, harvester.', ctx);
  assert.equal(a.preamble, 'Sab Kanke ke hain, kal baarish hai.');
  assert.deepEqual(a.farmers.map((f) => f.name), ['Ramesh', 'Sunita', 'Mohan']);

  const b = splitDictation('रमेश जी, तीन एकड़ धान। सुनीता देवी, दो एकड़ गेहूं।', ctx);
  assert.deepEqual(b.farmers.map((f) => f.name), ['रमेश', 'सुनीता']);

  const c = splitDictation('1. Ramesh, 3 acre paddy, Kanke, harvester.\n2. Sunita, 2.5 acre wheat, Namkum, 4 labourers.', ctx);
  assert.deepEqual(c.farmers.map((f) => f.name), ['Ramesh', 'Sunita']);
  assert.match(c.farmers[1].text, /2\.5 acre/);

  const d = splitDictation('Kanke mein 3 acre dhaan, harvester kal tak. Namkum mein 2 acre gehun, 4 mazdoor.', ctx);
  assert.equal(d.farmers.length, 2);
});

test('Kisan Mitra desk: bookings, confirm on the farmers\' behalf, and a follow-up answer for a missing detail', async () => {
  const { srv, call } = server();
  try {
    const r = await call('/api/mitra/bookings', { lang: 'hi', text: 'Sab Kanke ke kisan hain, kal subah baarish hai. Ramesh ji, teen acre dhaan, harvester chahiye. Sunita devi, do acre gehun, chaar mazdoor. Mohan ji, makka, harvester.' });
    assert.equal(r.status, 201);
    const [ramesh, sunita, mohan] = r.body.farmers;
    assert.equal(ramesh.name, 'Ramesh');
    assert.equal(ramesh.stage, 'review');
    assert.equal(ramesh.request.village, 'kanke');
    assert.deepEqual(ramesh.inherited.sort(), ['deadline', 'emergency', 'village']);
    assert.equal(sunita.request.labour, 4);
    assert.equal(mohan.missing, 'farmSize'); // Mohan's field size was not said

    // the Kisan Mitra asks Mohan and types or dictates the answer into his card
    const ans = await call(`/api/sessions/${mohan.id}/messages`, { text: 'paanch acre' });
    assert.equal(ans.body.session.stage, 'review');

    const done = await call('/api/mitra/confirm', { ids: [ramesh.id, sunita.id, mohan.id] });
    assert.deepEqual(done.body.farmers.map((f) => f.stage), ['booked', 'booked', 'booked']);
    assert.ok(done.body.farmers[0].booking.items.length > 0);

    const cards = await call('/api/mitra/cards', { ids: [ramesh.id, 'nope'] });
    assert.equal(cards.body.farmers.length, 1);

    // the same farmer can be opened in the farmer app
    assert.equal((await call(`/api/sessions/${ramesh.id}`)).body.stage, 'booked');
    assert.equal((await call('/api/mitra/bookings', { text: '' })).status, 400);
  } finally {
    srv.close();
  }
});

test('a message is marked "Wispr Flow" only when Wispr Flow really transcribed it; otherwise mic or dictated/pasted', async () => {
  const said = 'Kanke mein do acre dhaan, harvester chahiye kal tak';
  const fakeFetch = async () => ({ ok: true, status: 200, json: async () => ({ id: 'x', text: said, detected_language: 'hi', total_time: 300 }) });
  const { srv, call } = server({ fetch: fakeFetch, wispr: { key: 'test-key', url: WISPR_URL } });
  try {
    const s = (await call('/api/sessions', { lang: 'hi' })).body;
    // claimed Wispr Flow, but never transcribed by it: stored as a dictated/pasted burst
    await call(`/api/sessions/${s.id}/messages`, { text: 'namkum mein gehun', via: 'wispr' });
    // really transcribed by Wispr Flow first
    assert.equal((await call('/api/voice/transcribe', { audio: WAV, lang: 'hi' })).body.text, said);
    await call(`/api/sessions/${s.id}/messages`, { text: said, via: 'wispr' });
    await call(`/api/sessions/${s.id}/messages`, { text: 'haan', via: 'mic' });
    const mine = (await call(`/api/sessions/${s.id}`)).body.transcript.filter((m) => m.role === 'user');
    assert.deepEqual(mine.map((m) => m.via), ['burst', 'wispr', 'mic']);
  } finally {
    srv.close();
  }
});
