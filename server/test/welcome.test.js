import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respond } from '../src/assistant.js';
import { createSession } from '../src/dialog.js';
import { loadDb, createApp } from '../src/app.js';
import { smallTalk } from '../src/welcome.js';

const db = loadDb();

test('small talk is spotted only in short messages', () => {
  for (const t of ['hi', 'Hello!', 'नमस्ते', 'राम राम भाई', 'வணக்கம்', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ']) assert.equal(smallTalk(t), 'greet', t);
  for (const t of ['क्या क्या कर सकते हो', 'what can you do?', 'तुम कौन हो', 'मदद चाहिए']) assert.equal(smallTalk(t), 'help', t);
  for (const t of ['धन्यवाद', 'thank you', 'ধন্যবাদ']) assert.equal(smallTalk(t), 'thanks', t);
  for (const t of ['हां', 'नहीं', 'रुको, गलत बोल दिया']) assert.equal(smallTalk(t), 'bare', t);
  assert.equal(smallTalk('नमस्ते, कल बारिश है, दो एकड़ गेहूं खड़ा है, हार्वेस्टर और चार मज़दूर चाहिए'), null);
  assert.equal(smallTalk('व्यापारी गेहूं 2000 में ले रहा है'), null);
});

test('a greeting gets a warm reply and the services as taps, never a technical message', async () => {
  for (const [lang, text, re] of [['hi', 'नमस्ते', /नमस्ते! मैं बोलो किसान हूं।/], ['en', 'hello', /Namaste! I'm Bolo Kisan/], ['ta', 'வணக்கம்', /போலோ கிசான்/]]) {
    const s = createSession(lang);
    const r = await respond(s, text, db, {});
    assert.equal(r.kind, 'welcome');
    assert.match(r.reply, re);
    assert.doesNotMatch(r.reply, /key/i);
    assert.equal(s.transcript.at(-1).card?.type, 'services');
  }
  const s = createSession('hi');
  const r = await respond(s, 'क्या क्या कर सकते हो', db, {});
  assert.match(r.reply, /योजना मित्र/);
});

test('a greeting with a real need still goes straight to the need', async () => {
  const s = createSession('hi');
  const r = await respond(s, 'नमस्ते, कल बारिश है, दो एकड़ गेहूं खड़ा है, हार्वेस्टर चाहिए', db, {});
  assert.notEqual(r.kind, 'welcome');
  assert.ok(s.request.machinery.length, 'the harvester was understood');
});

test('a fresh session opens with a greeting and the services; the profile personalises it', async () => {
  const app = createApp();
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  try {
    const s = await (await fetch(`${base}/api/sessions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: 'hi' }) })).json();
    assert.equal(s.transcript[0].card?.type, 'services');
    assert.doesNotMatch(s.transcript[0].text, /खतरा/, 'the opening is not only about a disaster');
    const v = db.villages[0];
    const p = await (await fetch(`${base}/api/sessions/${s.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profile: { name: 'रमेश', village: v.aliases[0] } }) })).json();
    assert.match(p.transcript[0].text, /नमस्ते रमेश जी!/);
    assert.equal(p.request.village, v.id, 'his village is remembered for a booking');
  } finally {
    server.close();
  }
});

test('a loan for a wedding is not sent to the crop loan', async () => {
  const s = createSession('hi');
  const r = await respond(s, 'बेटे की शादी के लिए लोन चाहिए', db, {});
  assert.match(r.reply, /सिर्फ़ खेती के खर्च के लिए/);
});

test('tapping help tiles one after another: each gets its own answer, no repeated question', async () => {
  const s = createSession('hi');
  await respond(s, 'हार्वेस्टर', db, {});
  const w = await respond(s, 'पीएम-किसान', db, {});
  assert.match(w.reply, /कौन सी फसल/, 'one side answer, then the open question again');
  const w2 = await respond(s, 'फसल बीमा क्या है', db, {});
  assert.doesNotMatch(w2.reply, /कौन सी फसल/, 'not again on the very next side answer');
  const t = await respond(s, 'ट्रैक्टर', db, {});
  assert.match(t.reply, /ट्रैक्टर/, 'a need added mid-way is acknowledged');
});

test('weather asks for a place, and a one-word answer is taken as that place', async () => {
  const s = createSession('hi');
  const a = await respond(s, 'मौसम', db, {});
  assert.match(a.reply, /किस गांव/);
  const b = await respond(s, db.villages[0].aliases[0], db, {});
  assert.equal(b.kind, 'weather');
});

test('a tapped tile leaves an open section and gets its own answer', async () => {
  const s = createSession('hi');
  await respond(s, 'फसल बीमा', db, {}, { tile: true });
  assert.equal(s.mode ?? null, null, 'the insurance tile gives facts, not a claim form');
  await respond(s, 'कल रात ओले गिरे, मेरी 3 एकड़ गेहूं बर्बाद हो गई', db, {});
  assert.equal(s.mode, 'claim');
  const g = await respond(s, 'फसल गाइड', db, {}, { tile: true });
  assert.equal(s.mode ?? null, null, 'out of the claim');
  assert.equal(g.kind, 'grow');
});

test('home weather: the same forecast, read-only, honest when it cannot be fetched', async () => {
  const fakeFetch = async (url) => ({ ok: true, json: async () => ({ daily: { time: ['2026-12-13', '2026-12-14', '2026-12-15'], precipitation_sum: [24, 2, 0], precipitation_probability_max: [85, 30, 10], temperature_2m_max: [27, 29, 30] } }) });
  const app = createApp({ svc: { fetch: fakeFetch, ai: null, wispr: null } });
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const j = (p, o) => fetch(base + p, { headers: { 'content-type': 'application/json' }, ...o }).then((r) => r.json());
  try {
    const s = await j('/api/sessions', { method: 'POST', body: JSON.stringify({ lang: 'hi' }) });
    assert.equal((await j(`/api/sessions/${s.id}/weather`)).status, 'noplace');
    await j(`/api/sessions/${s.id}`, { method: 'PATCH', body: JSON.stringify({ profile: { name: 'सुनील', village: db.villages[0].aliases[0] } }) });
    const w = await j(`/api/sessions/${s.id}/weather`);
    assert.equal(w.status, 'ok');
    assert.equal(w.today.prob, 85);
    assert.equal(w.heavy, true);
    const after = await j(`/api/sessions/${s.id}`);
    assert.equal(after.transcript.length, 1, 'reading the weather adds nothing to the conversation');
  } finally { server.close(); }
});
