import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respond } from '../src/assistant.js';
import { createSession } from '../src/dialog.js';
import { detectTopic, weatherText } from '../src/helpdesk.js';
import { tokenize } from '../src/nlu.js';
import { aiConfig, askAI } from '../src/ai.js';
import { loadDb, createApp } from '../src/app.js';
import { HELP, TOPICS } from '../src/lang/help.js';

const db = loadDb();
const topic = (t) => detectTopic(tokenize(t));

// Fake network: Open-Meteo geocoding + forecast, Gemini and Anthropic.
function fakeFetch({ rainy = true, aiText = 'Use mulch to keep moisture.', failAi = false, log = [] } = {}) {
  return async (url, opts = {}) => {
    log.push({ url: String(url), body: opts.body ? JSON.parse(opts.body) : null, headers: opts.headers });
    const json = (data, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => data });
    if (String(url).includes('geocoding-api')) {
      return json(String(url).toLowerCase().includes('name=pune') ? { results: [{ latitude: 18.52, longitude: 73.85, name: 'Pune' }] } : {});
    }
    if (String(url).includes('api.open-meteo.com')) {
      return json({ daily: { time: ['2026-11-28', '2026-11-29', '2026-11-30'], precipitation_sum: rainy ? [2, 34.5, 8] : [0, 0, 1], precipitation_probability_max: rainy ? [30, 90, 60] : [5, 10, 10], temperature_2m_max: [29, 26, 27] } });
    }
    if (failAi) return json({}, false);
    if (String(url).includes('generativelanguage')) return json({ candidates: [{ content: { parts: [{ text: 'thinking…', thought: true }, { text: aiText }] } }] });
    if (String(url).includes('anthropic')) return json({ content: [{ type: 'text', text: aiText }] });
    return json({}, false);
  };
}

test('every language has every help answer, weather string and label', () => {
  for (const [lang, h] of Object.entries(HELP)) {
    for (const t of TOPICS) assert.ok(h.labels[t], `${lang} label ${t}`);
    for (const k of ['pmkisan', 'insurance', 'loan', 'price', 'disease', 'helpline', 'menu', 'aiError']) assert.ok(h.a[k], `${lang} answer ${k}`);
    for (const k of ['intro', 'day', 'heavy', 'dry', 'ask', 'fail']) assert.ok(h.w[k], `${lang} weather ${k}`);
    assert.match(h.a.helpline, /1800-180-1551/);
  }
});

test('topics are recognised across languages (and chip labels trigger them)', () => {
  assert.equal(topic('PM Kisan ka paisa nahi aaya'), 'pmkisan');
  assert.equal(topic('fasal bima kaise karein'), 'insurance');
  assert.equal(topic('mujhe kisan credit card loan chahiye'), 'loan');
  assert.equal(topic('aaj gehun ka mandi bhav kya hai'), 'price');
  assert.equal(topic('mere tamatar me rog lag gaya, kaunsi dawai'), 'disease');
  assert.equal(topic('kal barish hogi kya'), 'weather');
  assert.equal(topic('நாளை வானிலை எப்படி'), 'weather');
  assert.equal(topic('పంట బీమా గురించి చెప్పండి'), 'insurance');
  assert.equal(topic('ফসলের রোগ'), 'disease');
  assert.equal(topic('बीमारी'), 'disease', '"बीमारी" (disease) is not "बीमा" (insurance)');
  for (const [lang, h] of Object.entries(HELP)) for (const t of TOPICS) assert.equal(topic(h.labels[t]), t, `${lang} chip ${t}`);
});

test('help answers come in the farmer\'s language without any key', async () => {
  const s = createSession('hi');
  let r = await respond(s, 'PM Kisan ka paisa nahi aaya', db, {});
  assert.equal(r.kind, 'section', 'a PM-Kisan problem opens "Awaaz se Arzi"');
  assert.match(r.reply, /155261/, 'with the helpline straight away');
  s.mode = null;
  assert.equal(s.stage, 'start', 'a question does not start a rescue');
  r = await respond(s, 'பயிர் காப்பீடு', db, {});
  assert.equal(s.lang, 'ta');
  assert.match(r.reply, /14447/);
});

test('rescue requests still go to the rescue flow', async () => {
  const s = createSession('hi');
  await respond(s, 'Kal baarish hone wali hai, meri dhan ki fasal taiyaar hai, mujhe machine aur paanch mazdoor chahiye', db, {});
  assert.equal(s.stage, 'collecting');
  // pest question with no machinery/labour request → disease advice, not a booking
  const s2 = createSession('hi');
  const r2 = await respond(s2, 'mere dhan me keede lag gaye, kya dawai daalun', db, {});
  assert.equal(r2.kind, 'disease');
  assert.equal(s2.stage, 'start');
  // mandi price question is not a transport booking
  const s3 = createSession('hi');
  assert.equal((await respond(s3, 'mandi bhav kya hai', db, {})).kind, 'price');
});

test('a side question mid-flow is answered, then the pending question is repeated', async () => {
  const s = createSession('hi');
  await respond(s, 'Kal baarish hone wali hai, meri dhan ki fasal taiyaar hai, mujhe machine aur paanch mazdoor chahiye', db, {});
  const r = await respond(s, 'fasal bima kaise milega', db, {});
  assert.match(r.reply, /14447/);
  assert.match(r.reply, /गांव/, 're-asks for the village');
  assert.equal(s.pendingField, 'village');
  await respond(s, 'Kanke', db, {});
  assert.equal(s.pendingField, 'farmSize', 'flow continues normally');
});

test('weather: live forecast with heavy-rain advice, for a named town or the farmer\'s village', async () => {
  const log = [];
  const s = createSession('en');
  const r = await respond(s, 'Pune weather', db, { fetch: fakeFetch({ log }) });
  assert.equal(r.kind, 'weather');
  assert.match(r.reply, /Pune/);
  assert.match(r.reply, /34\.5 mm/);
  assert.match(r.reply, /harvester/i, 'heavy rain → offers a harvester');
  assert.ok(log.some((l) => l.url.includes('latitude=18.52')));

  const s2 = createSession('hi');
  await respond(s2, 'Kal baarish hone wali hai, meri dhan ki fasal taiyaar hai, mujhe machine aur paanch mazdoor chahiye', db, {});
  await respond(s2, 'Kanke', db, {});
  const r2 = await respond(s2, 'mausam kaisa rahega', db, { fetch: fakeFetch({ rainy: false }) });
  assert.match(r2.reply, /कांके|Kanke/);
  assert.match(r2.reply, /भारी बारिश की संभावना नहीं/);
  assert.match(r2.reply, /खेत कितना बड़ा/, 'then back to the farm-size question');
});

test('weather without internet or place degrades gracefully', async () => {
  const s = createSession('hi');
  const r = await respond(s, 'mausam batao', db, {});
  assert.match(r.reply, /किस गांव/);
  const r2 = await respond(s, 'Kanke ka mausam', db, {});
  assert.match(r2.reply, /इंटरनेट/);
});

test('general questions: menu without a key, AI answer with a key, safe fallback on AI failure', async () => {
  const s = createSession('en');
  let r = await respond(s, 'how do I improve my soil', db, {});
  assert.equal(r.kind, 'general');
  assert.match(r.reply, /didn't quite get that.*1800-180-1551/);
  assert.equal(s.transcript.at(-1).card?.type, 'services', 'the services come as taps');

  const log = [];
  const gemini = aiConfig({ GEMINI_API_KEY: 'test-key' });
  r = await respond(s, 'how do I improve my soil', db, { ai: gemini, fetch: fakeFetch({ log }) });
  assert.equal(r.kind, 'ai');
  assert.equal(r.reply, 'Use mulch to keep moisture.', 'thought parts are dropped');
  const call = log.find((l) => l.url.includes('generativelanguage'));
  assert.equal(call.headers['x-goog-api-key'], 'test-key');
  assert.match(call.body.systemInstruction.parts[0].text, /English/);
  assert.equal(call.body.contents.at(-1).role, 'user');

  r = await respond(s, 'how do I improve my soil', db, { ai: gemini, fetch: fakeFetch({ failAi: true }) });
  assert.match(r.reply, /1800-180-1551/);
});

test('Anthropic provider and language-aware system prompt', async () => {
  const log = [];
  const cfg = aiConfig({ ANTHROPIC_API_KEY: 'k' });
  assert.equal(cfg.provider, 'anthropic');
  const text = await askAI('mitti kaise sudhare', { lang: 'ta', cfg, fetchImpl: fakeFetch({ log, aiText: 'பதில்' }) });
  assert.equal(text, 'பதில்');
  assert.match(log[0].body.system, /Tamil/);
  assert.equal(aiConfig({}), null);
});

test('weather text works in every language', () => {
  const days = [{ rain: 0, prob: 5, tmax: 30 }, { rain: 25, prob: 90, tmax: 27 }, { rain: 1, prob: 10, tmax: 28 }];
  for (const lang of Object.keys(HELP)) {
    const t = weatherText(days, 'X', lang);
    assert.ok(t.includes('25') && t.includes('X'), lang);
  }
});

test('HTTP: health reports AI status and the message route answers questions', async () => {
  const server = createApp({ svc: { fetch: null, ai: null } }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.ai.enabled, false);
    assert.equal(health.ai.message, 'AI key not set');
    const meta = await (await fetch(`${base}/api/meta`)).json();
    assert.equal(meta.labels.helpTopics.weather.ta, 'வானிலை');
    const s = await (await fetch(`${base}/api/sessions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"lang":"hi"}' })).json();
    const r = await (await fetch(`${base}/api/sessions/${s.id}/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'kisan helpline number' }) })).json();
    assert.equal(r.kind, 'helpline');
    assert.match(r.reply, /1800-180-1551/);
  } finally {
    server.close();
  }
});
