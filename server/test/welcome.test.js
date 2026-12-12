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
