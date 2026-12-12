import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extract } from '../src/nlu.js';
import { detectLanguage, PACKS, LANG_CODES } from '../src/lang/index.js';
import { createSession, handleMessage, setLocation, simulateCancellation } from '../src/dialog.js';
import { loadDb } from '../src/app.js';
import { generateNetwork } from '../src/network.js';

const db = loadDb();
const x = (t, ctx = {}) => extract(t, { villages: db.villages, ...ctx });

// One natural harvest-emergency request per language.
const REQUESTS = {
  hi: 'कल बारिश होने वाली है, मेरी धान की फसल तैयार है, मुझे हार्वेस्टर और पांच मज़दूर चाहिए',
  en: 'Heavy rain tomorrow, my paddy is ready, I need a harvester and 5 labourers',
  bn: 'কাল ভারী বৃষ্টি হবে, আমার ধান পেকে গেছে। একটা হারভেস্টার আর পাঁচ জন মজুর দরকার।',
  mr: 'उद्या मुसळधार पाऊस येणार आहे, माझे भात पीक तयार आहे. मला हार्वेस्टर आणि पाच मजूर हवेत.',
  ta: 'நாளை கனமழை வரும், என் நெல் அறுவடைக்கு தயார். அறுவடை இயந்திரம் மற்றும் ஐந்து கூலியாட்கள் வேண்டும்.',
  te: 'రేపు భారీ వర్షం వస్తుంది, నా వరి పంట కోతకు సిద్ధంగా ఉంది. హార్వెస్టర్ మరియు ఐదుగురు కూలీలు కావాలి.',
  kn: 'ನಾಳೆ ಭಾರಿ ಮಳೆ ಬರುತ್ತದೆ, ನನ್ನ ಭತ್ತ ಕಟಾವಿಗೆ ಸಿದ್ಧವಾಗಿದೆ. ಹಾರ್ವೆಸ್ಟರ್ ಮತ್ತು ಐದು ಕೂಲಿಯಾಳುಗಳು ಬೇಕು.',
  gu: 'કાલે ભારે વરસાદ આવવાનો છે, મારી ડાંગર તૈયાર છે. હાર્વેસ્ટર અને પાંચ મજૂર જોઈએ.',
  pa: 'ਕੱਲ੍ਹ ਭਾਰੀ ਮੀਂਹ ਪੈਣਾ ਹੈ, ਮੇਰਾ ਝੋਨਾ ਪੱਕ ਗਿਆ ਹੈ। ਕੰਬਾਈਨ ਅਤੇ ਪੰਜ ਮਜ਼ਦੂਰ ਚਾਹੀਦੇ ਹਨ।',
  or: 'କାଲି ପ୍ରବଳ ବର୍ଷା ହେବ, ମୋ ଧାନ ପାଚିଛି। ହାରଭେଷ୍ଟର ଆଉ ପାଞ୍ଚ ଜଣ ମୂଲିଆ ଦରକାର।',
};

for (const [lang, text] of Object.entries(REQUESTS)) {
  test(`[${lang}] full request is understood`, () => {
    const r = x(text, { lang });
    assert.equal(r.crop, 'paddy');
    assert.equal(r.emergency, 'rain');
    assert.deepEqual(r.machineryAdd, ['harvester']);
    assert.equal(r.labour, 5);
    assert.equal(r.deadline.id, 'tomorrow');
  });
}

test('every language pack has every reply string and label', () => {
  const keys = Object.keys(PACKS.en.strings);
  for (const code of LANG_CODES) {
    for (const k of keys) assert.ok(PACKS[code].strings[k], `${code} is missing string "${k}"`);
    for (const group of ['crops', 'threats', 'machines', 'units', 'deadline']) {
      for (const id of Object.keys(PACKS.en.labels[group])) assert.ok(PACKS[code].labels[group][id], `${code} missing label ${group}.${id}`);
    }
  }
});

test('language is detected from script, and Hindi vs Marathi from words', () => {
  for (const [lang, text] of Object.entries(REQUESTS)) {
    if (lang === 'en') continue;
    assert.equal(detectLanguage(text, 'en'), lang, `detect ${lang}`);
  }
  assert.equal(detectLanguage('Kal baarish hai', 'ta'), 'ta', 'Latin text never switches language');
  assert.equal(detectLanguage('Kanke', 'bn'), 'bn');
});

test('corrections and negations work in regional languages', () => {
  assert.equal(x('ఐదు కాదు, ఏడుగురు కూలీలు').labour, 7);
  assert.equal(x('ஐந்து இல்லை, ஏழு கூலியாட்கள்').labour, 7);
  assert.equal(x('পাঁচ না, সাত জন মজুর').labour, 7);
  assert.equal(x('ਪੰਜ ਨਹੀਂ, ਸੱਤ ਮਜ਼ਦੂਰ').labour, 7);
  assert.deepEqual(x('டிராக்டர் வேண்டாம்').machineryRemove, ['tractor']);
  assert.equal(x('కూలీలు మాత్రమే').removeAllMachines, true);
  assert.deepEqual(x('యంత్రం దొరకడం లేదు').machineryAdd, ['harvester'], '"cannot find a machine" means we need one');
});

test('regional land units', () => {
  assert.equal(x('वीस गुंठे').farmSize.acres, 0.5);
  assert.equal(x('ਦੋ ਕਿੱਲੇ').farmSize.acres, 2);
  assert.equal(x('பத்து ஏக்கர்').farmSize.acres, 10);
  assert.equal(x('50 சென்ட்').farmSize.acres, 0.5);
  assert.equal(x('৫০ শতক').farmSize.acres, 0.5, 'Bengali digits');
});

test('Marathi-only "हो" means yes only in a Marathi conversation', () => {
  assert.equal(x('हो', { lang: 'mr' }).yes, true);
  assert.equal(x('हो', { lang: 'hi' }).yes, false);
});

test('a Tamil farmer anywhere in India: auto-switch, any village, booking, backup', () => {
  const s = createSession('hi');
  handleMessage(s, REQUESTS.ta, db);
  assert.equal(s.lang, 'ta', 'switched to Tamil automatically');
  assert.equal(s.pendingField, 'village');
  const r = handleMessage(s, 'மதுரை', db);
  assert.equal(s.request.village, 'custom:மதுரை');
  assert.match(r.reply, /நிலம்/, 'next question asked in Tamil');
  handleMessage(s, 'இரண்டு ஏக்கர்', db);
  assert.equal(s.stage, 'review');
  handleMessage(s, 'ஆம்', db);
  assert.equal(s.stage, 'plan');
  assert.ok(s.plan.feasible);
  assert.equal(s.plan.pilotArea, false);
  handleMessage(s, 'ஆம், உறுதி செய்', db);
  assert.equal(s.stage, 'booked');
  simulateCancellation(s, db);
  assert.equal(s.stage, 'backup_pending');
  handleMessage(s, 'ஆம்', db);
  assert.ok(s.booking.items.some((i) => i.isBackup));
});

test('GPS location: snaps to a pilot village nearby, otherwise simulated local network', () => {
  const s = createSession('en');
  handleMessage(s, 'paddy, rain tomorrow, harvester and 5 labourers', db);
  setLocation(s, db, 23.431, 85.321); // Kanke
  assert.equal(s.request.village, 'kanke');
  const s2 = createSession('en');
  handleMessage(s2, 'paddy, rain tomorrow, harvester and 5 labourers', db);
  setLocation(s2, db, 18.52, 73.85); // Pune
  assert.match(s2.request.village, /^gps:/);
  assert.equal(s2.pendingField, 'farmSize');
});

test('simulated networks are deterministic and always usable', () => {
  const a = generateNetwork('custom:madurai');
  const b = generateNetwork('custom:madurai');
  assert.deepEqual(a, b);
  for (const type of ['harvester', 'tractor', 'transport', 'labour']) {
    assert.ok(a.some((p) => p.type === type && p.availableInHours != null), `has available ${type}`);
  }
});

test('every pilot village is recognised from its name in each language\'s own script', () => {
  for (const v of db.villages) {
    for (const l of ['en', 'hi', 'bn', 'mr', 'ta', 'te', 'kn', 'gu', 'pa', 'or']) {
      if (!v[l]) continue;
      assert.equal(x(`${v[l]}`, { lang: l }).village, v.id, `${v.id} in ${l}: ${v[l]}`);
    }
  }
});
