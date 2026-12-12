import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { TTS_URL, clearTtsCache, speakableText } from '../src/tts.js';

function server(svc) {
  const srv = createApp({ svc: { fetch: null, ai: null, wispr: null, tts: null, ...svc } }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (path, body) => {
    const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json() };
  };
  return { srv, call };
}

test('server voice is optional: without a key it says so and the app stays keyless', async () => {
  const { srv, call } = server();
  try {
    assert.equal((await call('/api/tts')).body.enabled, false);
    assert.equal((await call('/api/health')).body.keysRequired, false);
    assert.equal((await call('/api/tts', { text: 'নমস্কার', lang: 'bn' })).status, 503);
  } finally { srv.close(); }
});

test('server voice: Sarvam request shape, Odia as od-IN, key only in the header, cached repeats', async () => {
  clearTtsCache();
  const sent = [];
  const fakeFetch = async (url, init) => { sent.push({ url, headers: init.headers, body: JSON.parse(init.body) }); return { ok: true, status: 200, json: async () => ({ request_id: 'r', audios: ['SUQz'] }) }; };
  const { srv, call } = server({ fetch: fakeFetch, tts: { provider: 'sarvam', key: 'secret-key', url: TTS_URL } });
  try {
    assert.equal((await call('/api/tts')).body.enabled, true);
    const r = await call('/api/tts', { text: 'নমস্কার! আমি বলো কিষাণ।', lang: 'bn', rate: 1 });
    assert.equal(r.status, 200);
    assert.equal(r.body.audio, 'SUQz');
    assert.equal(r.body.mime, 'audio/mpeg');
    assert.equal(sent[0].url, TTS_URL);
    assert.equal(sent[0].headers['api-subscription-key'], 'secret-key');
    assert.equal(sent[0].body.language_code, 'bn-IN');
    assert.equal(sent[0].body.output_audio_codec, 'mp3');
    assert.ok(!JSON.stringify(r.body).includes('secret-key'), 'the key never reaches the browser');
    await call('/api/tts', { text: 'ନମସ୍କାର', lang: 'or' });
    assert.equal(sent[1].body.language_code, 'od-IN');
    const again = await call('/api/tts', { text: 'নমস্কার! আমি বলো কিষাণ।', lang: 'bn', rate: 1 });
    assert.equal(again.body.cached, true);
    assert.equal(sent.length, 2, 'a repeated line is not sent again');
    assert.equal((await call('/api/tts', { text: 'hello', lang: 'xx' })).status, 400);
  } finally { srv.close(); }
});

test('server voice: a provider failure is reported, never faked', async () => {
  clearTtsCache();
  const fakeFetch = async () => ({ ok: false, status: 429, json: async () => ({ error: { message: 'rate limited' } }) });
  const { srv, call } = server({ fetch: fakeFetch, tts: { provider: 'sarvam', key: 'k', url: TTS_URL } });
  try {
    const r = await call('/api/tts', { text: 'வணக்கம்', lang: 'ta' });
    assert.equal(r.status, 502);
    assert.equal(r.body.error, 'tts_failed');
  } finally { srv.close(); }
});

test('speakable text drops emoji and markup and stops at a sentence end', () => {
  assert.equal(speakableText('🌾 <b>गेहूं</b> तैयार है।'), 'गेहूं तैयार है।');
  const long = 'एक वाक्य। '.repeat(400);
  const out = speakableText(long);
  assert.ok(out.length <= 1500 && out.endsWith('।'));
});
