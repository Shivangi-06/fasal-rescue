import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respond } from '../src/assistant.js';
import { createSession } from '../src/dialog.js';
import { loadDb } from '../src/app.js';
import { yojanaStep, profileFrom, isYojanaRequest, schemesFor } from '../src/yojana.js';

const db = loadDb();
const talk = (s, t) => respond(s, t, db, {});

test('one sentence about himself: every scheme that fits, no questions', async () => {
  const s = createSession('hi');
  const r = await talk(s, 'कोई सरकारी योजना है? दो एकड़ ज़मीन है, गेहूं उगाता हूं, एक भैंस है, उम्र 45, बिहार');
  const card = s.transcript.at(-1).card;
  assert.equal(card.type, 'yojana');
  const ids = card.schemes.map((x) => x.id);
  for (const id of ['pmkisan', 'pmfby', 'kcc', 'kcc_animal', 'soil']) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes('pmkmy'), 'pension is for ages 18 to 40');
  assert.equal(card.profile.acres, 2);
  assert.equal(card.profile.age, 45);
  assert.equal(card.profile.state, 'बिहार');
  assert.match(r.reply, /योजनाएं मिलीं/);
});

test('a named need is answered at once, in any wording', async () => {
  const cases = [
    ['solar pump ke liye paisa milega?', 'kusum'],
    ['ड्रिप लगाने पर सब्सिडी मिलती है क्या', 'pdmc'],
    ['pension milegi kya, umar 35 saal', 'pmkmy'],
    ['ट्रैक्टर खरीदने पर सरकार से छूट मिलेगी?', 'smam'],
    ['loan kaise milega', 'kcc'],
  ];
  for (const [q, id] of cases) {
    const s = createSession('hi');
    await talk(s, q);
    const card = s.transcript.at(-1).card;
    assert.equal(card?.type, 'yojana', q);
    assert.equal(card.schemes[0].id, id, q);
  }
});

test('an open question asks at most two short questions, then answers', () => {
  const st = {};
  assert.match(yojanaStep(st, 'सरकार से मुझे क्या मिल सकता है?', 'hi').reply, /ज़मीन/);
  assert.match(yojanaStep(st, 'तीन एकड़', 'hi').reply, /उम्र/);
  const r = yojanaStep(st, '32', 'hi');
  assert.equal(r.card.type, 'yojana');
  assert.ok(r.card.schemes.some((x) => x.id === 'pmkmy'), 'age 32 and 3 acres: pension fits');
});

test('complaints stay applications; harvester requests stay rescues', () => {
  assert.equal(isYojanaRequest('pm kisan ki kist nahi aayi'), false);
  assert.equal(isYojanaRequest('kal harvester chahiye'), false);
  assert.equal(isYojanaRequest('koi yojana hai kya'), true);
});

test('profile: land in acres or hectares, landless, age, women and SC/ST', () => {
  assert.equal(profileFrom('दो हेक्टेयर').acres, 4.9);
  assert.equal(profileFrom('ज़मीन नहीं है, बटाई पर करता हूं').landless, true);
  assert.equal(profileFrom('उम्र 72 साल').age, 72);
  assert.equal(profileFrom('मैं महिला किसान हूं').woman, true);
  const ids = schemesFor({ age: 72, landless: true });
  assert.ok(ids.includes('pmjay') && !ids.includes('pmkisan'));
});
