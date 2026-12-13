import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respond, respondPhoto } from '../src/assistant.js';
import { createSession } from '../src/dialog.js';
import { detectTopic, detectSymptom, growAnswer } from '../src/helpdesk.js';
import { tokenize } from '../src/nlu.js';
import { aiConfig } from '../src/ai.js';
import { loadDb, createApp } from '../src/app.js';
import { KNOW, CROP_FACTS, SYMPTOMS } from '../src/lang/knowledge.js';
import { HELP } from '../src/lang/help.js';

const db = loadDb();
const toks = (t) => tokenize(t);
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function fakeAi(log, text = 'Leaf blast in paddy.') {
  return async (url, opts = {}) => {
    log.push({ url: String(url), body: JSON.parse(opts.body) });
    const json = (data) => ({ ok: true, status: 200, json: async () => data });
    if (String(url).includes('generativelanguage')) return json({ candidates: [{ content: { parts: [{ text }] } }] });
    return json({ content: [{ type: 'text', text }] });
  };
}

// a fake AI that translates by direction: into English for the app, into Malayalam / French for the farmer
function byDirection(log) {
  return async (url, opts = {}) => {
    const body = JSON.parse(opts.body);
    log.push({ url: String(url), body });
    const sys = body.systemInstruction?.parts?.[0]?.text || '';
    if (/JSON object/.test(sys)) {
      const items = JSON.parse(body.contents.at(-1).parts.at(-1).text);
      const text = JSON.stringify(Object.fromEntries(Object.keys(items).map((k) => [k, `sw:${items[k]}`])));
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) };
    }
    const text = /into Malayalam/.test(sys) ? 'മലയാളം മറുപടി' : /into French/.test(sys) ? 'Réponse en français' : /into English/.test(sys) ? 'kal baarish hai, 2 acre gehu katna hai, harvester chahiye' : 'ok';
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) };
  };
}

test('every language has the full crop guide, symptom and photo texts', () => {
  for (const [lang, k] of Object.entries(KNOW)) {
    for (const key of ['label', 'grow', 'askCrop', 'anyTime', 'photoOffline', 'photoError']) assert.ok(k[key], `${lang}.${key}`);
    for (const s of SYMPTOMS) assert.ok(k.sym[s] && k.symKw[s]?.length, `${lang} symptom ${s}`);
    for (const s of ['kharif', 'rabi', 'both', 'year']) assert.ok(k.season[s], `${lang} season ${s}`);
    for (const w of ['low', 'medium', 'high']) assert.ok(k.water[w], `${lang} water ${w}`);
    for (const crop of Object.keys(CROP_FACTS)) {
      const a = growAnswer(crop, lang);
      assert.ok(!/\{\w+\}/.test(a), `${lang} ${crop} has unfilled slot`);
      assert.match(a, /1800-180-1551/);
    }
  }
  assert.equal(Object.keys(KNOW).length, Object.keys(HELP).length);
});

test('crop guide questions are recognised and answered offline', () => {
  assert.equal(detectTopic(toks('gehun ki kheti kaise kare')), 'grow');
  assert.equal(detectTopic(toks('धान में खाद कब डालें')), 'grow');
  assert.equal(detectTopic(toks('how to grow mustard')), 'grow');
  assert.equal(detectTopic(toks('ಗೊಬ್ಬರ ಎಷ್ಟು ಹಾಕಬೇಕು')), 'grow');
  assert.match(growAnswer('wheat', 'hi'), /रबी/);
  assert.match(growAnswer('wheat', 'hi'), /नवंबर/);
  assert.match(growAnswer('mustard', 'en'), /October–November/);
  assert.equal(growAnswer(undefined, 'ta'), KNOW.ta.askCrop);
});

test('crop symptoms map to first-aid guidance', () => {
  assert.equal(detectSymptom(toks('dhaan ke patte peele ho rahe hain')), 'yellow');
  assert.equal(detectSymptom(toks('टमाटर के पत्तों में छेद')), 'holes');
  assert.equal(detectSymptom(toks('leaves have brown spots')), 'spots');
  assert.equal(detectSymptom(toks('पौधे मुरझा रहे हैं')), 'wilt');
  assert.equal(detectSymptom(toks('ಎಲೆ ಹಳದಿ ಆಗಿದೆ')), 'yellow');
  assert.equal(detectTopic(toks('patte peele ho rahe hain')), 'disease');
});

test('assistant: crop questions answered offline, AI used when a key is set', async () => {
  let s = createSession('hi');
  let r = await respond(s, 'dhaan ke patte peele ho rahe hain kya karu', db, {});
  assert.equal(r.kind, 'disease');
  assert.match(r.reply, /नाइट्रोजन/);
  assert.equal(s.stage, 'start');

  s = createSession('hi');
  r = await respond(s, 'aalu ki kheti kaise kare', db, {});
  assert.equal(r.kind, 'grow');
  assert.match(r.reply, /आलू/);

  const log = [];
  s = createSession('hi');
  r = await respond(s, 'aalu ki kheti kaise kare', db, { ai: aiConfig({ GEMINI_API_KEY: 'k' }), fetch: fakeAi(log, 'आलू के लिए…') });
  assert.equal(r.kind, 'ai');
  assert.equal(log.length, 1);
  // a rescue request with a symptom word still starts the rescue flow
  s = createSession('hi');
  r = await respond(s, 'fasal sukh rahi hai, kal tak harvester chahiye', db, {});
  assert.notEqual(s.stage, 'start');
});

test('photo without an AI key: honest offline guidance, kept in the transcript', async () => {
  const s = createSession('hi');
  const r = await respondPhoto(s, { image: { mime: 'image/png', data: PNG }, text: '', thumb: `data:image/jpeg;base64,${PNG}` }, db, {});
  assert.equal(r.kind, 'photo_offline');
  assert.equal(r.reply, KNOW.hi.photoOffline);
  const user = s.transcript.at(-2);
  assert.equal(user.role, 'user');
  assert.ok(user.photo.startsWith('data:image/jpeg'));
});

test('photo with Gemini and with Claude: image is sent inline, answer in the farmer language', async () => {
  for (const env of [{ GEMINI_API_KEY: 'g' }, { ANTHROPIC_API_KEY: 'a' }]) {
    const log = [];
    const s = createSession('ta');
    const r = await respondPhoto(s, { image: { mime: 'image/png', data: PNG }, text: 'இந்த இலைக்கு என்ன ஆச்சு' }, db, { ai: aiConfig(env), fetch: fakeAi(log) });
    assert.equal(r.kind, 'photo_ai');
    assert.equal(r.reply, 'Leaf blast in paddy.');
    const body = log[0].body;
    if (env.GEMINI_API_KEY) {
      assert.equal(body.contents.at(-1).parts[0].inline_data.data, PNG);
      assert.match(body.systemInstruction.parts[0].text, /Tamil/);
      assert.match(body.systemInstruction.parts[0].text, /OTP/);
    } else {
      assert.equal(body.messages.at(-1).content[0].source.data, PNG);
      assert.match(body.system, /Tamil/);
    }
  }
  // AI failure falls back to a helpful message, not an error
  const s = createSession('en');
  const r = await respondPhoto(s, { image: { mime: 'image/png', data: PNG } }, db, { ai: aiConfig({ GEMINI_API_KEY: 'g' }), fetch: async () => ({ ok: false, status: 500, json: async () => ({}) }) });
  assert.equal(r.kind, 'photo_error');
  assert.match(r.reply, /1800-180-1551/);
});

test('HTTP: photo route validates input and answers without keys', async () => {
  const server = createApp({ svc: { fetch: null, ai: null } }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (p, body) => fetch(`${base}${p}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    const s = await (await post('/api/sessions', { lang: 'en' })).json();
    assert.equal((await post(`/api/sessions/${s.id}/photo`, { image: 'not an image' })).status, 400);
    const ok = await post(`/api/sessions/${s.id}/photo`, { image: `data:image/png;base64,${PNG}`, text: 'what is this notice' });
    assert.equal(ok.status, 200);
    const r = await ok.json();
    assert.equal(r.kind, 'photo_offline');
    assert.match(r.session.transcript.at(-2).text, /what is this notice/);
    // the normal message route still rejects big bodies
    assert.equal((await post(`/api/sessions/${s.id}/messages`, { text: 'x'.repeat(30000) })).status, 413);
  } finally {
    server.close();
  }
});

test('camera without an AI key: reads the words in the photo and checks them', async () => {
  // a scam SMS photographed: the phone sends the words it read (OCR)
  let s = createSession('hi');
  let r = await respondPhoto(s, { image: { mime: 'image/png', data: PNG }, text: 'यह सही है?', ocr: 'Dear customer your PM Kisan will be blocked. Update KYC now, share OTP on this link' }, db, {});
  assert.equal(r.kind, 'photo_read');
  assert.match(r.reply, /फ़ोटो में लिखा है/);
  assert.equal(s.transcript.at(-1).card.type, 'dhokha');
  assert.notEqual(s.transcript.at(-1).card.level, 'green');

  // a trader's slip with a low wheat price
  s = createSession('hi');
  r = await respondPhoto(s, { image: { mime: 'image/png', data: PNG }, ocr: 'गेहूं 2000 रुपये क्विंटल' }, db, {});
  assert.equal(s.transcript.at(-1).card.type, 'daam');

  // a leaf photo with a spoken question: offline crop advice for the symptom
  s = createSession('hi');
  r = await respondPhoto(s, { image: { mime: 'image/png', data: PNG }, text: 'पत्ते पीले हो गए हैं क्या करूं', ocr: '' }, db, {});
  assert.equal(r.kind, 'photo_symptom');
});

test('camera with AI: the prompt asks to reply in the language of the question', async () => {
  const log = [];
  const s = createSession('hi');
  await respondPhoto(s, { image: { mime: 'image/png', data: PNG }, text: 'ഈ ഇലയ്ക്ക് എന്താണ് പറ്റിയത്?' }, db, { ai: aiConfig({ GEMINI_API_KEY: 'g' }), fetch: fakeAi(log) });
  const sent = JSON.stringify(log[0].body);
  assert.match(sent, /same language and script/);
  assert.match(sent, /inline_data/);
});

test('Wispr Flow languages beyond the app: Malayalam, Urdu, Assamese answered in the same language', async () => {
  const { extraLanguage } = await import('../src/lang/extra.js');
  assert.equal(extraLanguage('എന്റെ നെല്ലിന് എന്ത് പറ്റി?').code, 'ml');
  assert.equal(extraLanguage('میری فصل خراب ہو گئی ہے').code, 'ur');
  assert.equal(extraLanguage('মোৰ ধান খেতি কেনেকৈ ভাল হ\'ব?').code, 'as');
  assert.equal(extraLanguage('আমার ধান কেমন আছে'), null, 'Bengali stays Bengali');
  // without a key: an honest answer and a helpline that speaks 22 languages
  let s = createSession('hi');
  let r = await respond(s, 'എന്റെ നെല്ലിന് എന്ത് പറ്റി?', db, {});
  assert.equal(r.kind, 'extra_offline');
  assert.match(r.reply, /Malayalam/);
  assert.match(r.reply, /1800-180-1551/);
  // with a key: translated into English, handled by the full app, translated back
  const log = [];
  s = createSession('hi');
  r = await respond(s, 'എന്റെ നെല്ലിന് എന്ത് പറ്റി?', db, { ai: aiConfig({ GEMINI_API_KEY: 'g' }), fetch: byDirection(log) });
  assert.equal(r.reply, 'മലയാളം മറുപടി');
  assert.match(log[0].body.systemInstruction.parts[0].text, /into English/);
  assert.match(log.at(-1).body.systemInstruction.parts[0].text, /into Malayalam/);
  assert.equal(s.transcript.at(-1).lang, 'ml');
  assert.ok(s.transcript.at(-1).base, 'the base-language reply is kept beside it');
});

test('any Wispr Flow language: a French-speaking farmer chooses French and gets the full app', async () => {
  const srv = createApp({ svc: { fetch: byDirection([]), ai: aiConfig({ GEMINI_API_KEY: 'g' }), wispr: null } }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, p, body) => { const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return r.json(); };
  try {
    const meta = await call('GET', '/api/meta');
    assert.ok(meta.wispr.languages.length >= 95, 'every language on Wispr Flow\'s list');
    const s = await call('POST', '/api/sessions', { lang: 'hi' });
    const fr = await call('PATCH', `/api/sessions/${s.id}`, { speak: 'fr' });
    assert.equal(fr.speak, 'fr');
    assert.equal(fr.lang, 'en', 'screens in English, voice in French');
    const r = await call('POST', `/api/sessions/${s.id}/messages`, { text: 'Demain il pleut, je dois récolter deux acres de blé, il me faut une moissonneuse' });
    assert.equal(r.reply, 'Réponse en français');
    assert.notEqual(r.session.stage, 'start', 'the harvest rescue started from French');
    const t = await call('POST', '/api/translate', { to: 'sw', items: { potato: 'potato' } });
    assert.equal(t.items.potato, 'sw:potato');
  } finally {
    srv.close();
  }
});

test('crop guide: after "which crop?", a bare crop name is the answer (गेहूं, gehun, aalu, गेहूँ)', async () => {
  const { respond } = await import('../src/assistant.js');
  const { createSession } = await import('../src/dialog.js');
  const { loadDb } = await import('../src/app.js');
  const db = loadDb();
  for (const [word, expect] of [['गेहूं', /गेहूं रबी/], ['gehun', /गेहूं रबी/], ['aalu', /आलू रबी/], ['गेहूँ', /गेहूं रबी/], ['गेहूं के बारे में बताओ', /गेहूं रबी/]]) {
    const s = createSession({ lang: 'hi' });
    const ask = await respond(s, 'फसल गाइड', db, {}, { tile: true });
    assert.match(ask.reply, /किस फसल/);
    const r = await respond(s, word, db);
    assert.match(r.reply, expect, word);
  }
  // without the guide open, "tell me about wheat" is still a crop question
  const s = createSession({ lang: 'hi' });
  assert.match((await respond(s, 'गेहूं के बारे में बताओ', db)).reply, /गेहूं रबी/);
  // a full rescue request after the question still starts a rescue
  const s2 = createSession({ lang: 'hi' });
  await respond(s2, 'फसल गाइड', db, {}, { tile: true });
  const r2 = await respond(s2, 'मेरा गेहूं पक गया है, कल बारिश है, हार्वेस्टर चाहिए', db);
  assert.doesNotMatch(r2.reply, /रबी/);
});

test('crop guide: a crop name on its own, with no guide open, gets the guide (आलू, gehun, धान)', async () => {
  const { respond } = await import('../src/assistant.js');
  const { createSession } = await import('../src/dialog.js');
  const { loadDb } = await import('../src/app.js');
  const db = loadDb();
  for (const [word, expect] of [['आलू', /आलू रबी/], ['gehun', /गेहूं रबी/], ['धान', /धान खरीफ/], ['aloo', /आलू रबी/]]) {
    const r = await respond(createSession({ lang: 'hi' }), word, db);
    assert.match(r.reply, expect, word);
  }
});

