// Regression tests for gaps found in the off-script mentor run (docs/OFFSCRIPT.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { extract } from '../src/nlu.js';
import { loadDb } from '../src/app.js';

const db = loadDb();
const ex = (text, ctx = {}) => extract(text, { villages: db.villages, ...ctx });

async function withApp(fn) {
  const app = createApp({ svc: { fetch: null, ai: null, wispr: null } });
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const j = (p, b) => fetch(base + p, { method: b ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then((r) => r.json());
  const talk = async (lang, lines) => {
    const s = await j('/api/sessions', { lang });
    let r = null;
    for (const text of lines) r = await j(`/api/sessions/${s.id}/messages`, { text });
    return r;
  };
  try { await fn({ talk }); } finally { server.close(); }
}

test('spoken fractions: two and a half, साढ़े चार, सवा, पौने, आधा, a dozen', () => {
  assert.equal(ex('about two and a half acres of paddy').farmSize.acres, 2.5);
  assert.equal(ex('साढ़े चार एकड़ गेहूं').farmSize.acres, 4.5);
  assert.equal(ex('सवा दो एकड़').farmSize.acres, 2.25);
  assert.equal(ex('पौने तीन एकड़').farmSize.acres, 2.75);
  assert.equal(ex('आधा एकड़ सरसों').farmSize.acres, 0.5);
  assert.equal(ex('दर्जन भर मजदूर चाहिए').labour, 12);
});

test('a machine word is never taken as the village; Bengali and Tamil village names are known', () => {
  assert.equal(ex('আমার দুই একর ধান, কাঙ্কে গ্রামে, হারভেস্টার লাগবে').village, 'kanke');
  assert.equal(ex('மூன்று ஏக்கர் நெல், காங்கே கிராமம், அறுவடை இயந்திரம் வேண்டும்').village, 'kanke');
  assert.equal(ex('मंदार में धान').village, 'mandar');
  assert.equal(ex('गुमला में मेरा धान है').villageUnknown, 'गुमला');
});

test('"धान कटवाना है" starts a rescue; Bhojpuri काल्हु is tomorrow', async () => {
  await withApp(async ({ talk }) => {
    const r = await talk('hi', ['धान कटवाना है']);
    assert.equal(r.session.stage, 'collecting');
    assert.match(r.reply, /क्या मदद चाहिए/);
  });
  assert.equal(ex('काल्हु पानी पड़ी').deadline.id, 'tomorrow');
});

test('backing out before booking stops the request, at any step, and says nothing was booked', async () => {
  await withApp(async ({ talk }) => {
    let r = await talk('hi', ['धान कटवाना है', 'रहने दो, अभी कुछ नहीं चाहिए']);
    assert.equal(r.session.stage, 'start');
    assert.match(r.reply, /कोई बुकिंग नहीं हुई/);
    r = await talk('hi', ['ओरमांझी, धान, चार एकड़, थ्रेशर, कल तक', 'हां', 'छोड़ो, बाद में देखेंगे']);
    assert.equal(r.session.stage, 'start');
    assert.equal(r.session.plan, null);
  });
});

test('status or cancel with no booking gets a plain answer, not a new request', async () => {
  await withApp(async ({ talk }) => {
    let r = await talk('hi', ['मेरा हार्वेस्टर कहां तक पहुंचा?']);
    assert.equal(r.session.stage, 'start');
    assert.match(r.reply, /कोई बुकिंग नहीं है/);
    r = await talk('hi', ['मेरी बुकिंग कैंसल कर दो']);
    assert.match(r.reply, /रद्द करने को कुछ नहीं/);
  });
});

test('a machine the network does not have is named as missing, never swapped for another', async () => {
  await withApp(async ({ talk }) => {
    const r = await talk('hi', ['कांके में दवा छिड़कने के लिए ड्रोन चाहिए कल']);
    assert.match(r.reply, /ड्रोन अभी इस नेटवर्क में नहीं है/);
    assert.equal(r.session.stage, 'start');
  });
});

test('outside the pilot area the plan says its providers are examples; a too-big job says when it will finish', async () => {
  await withApp(async ({ talk }) => {
    let r = await talk('hi', ['लोहरदगा में तीन एकड़ गेहूं है, कल तक हार्वेस्टर चाहिए', 'हां']);
    assert.equal(r.session.stage, 'plan');
    assert.match(r.reply, /पायलट इलाके से बाहर.*उदाहरण/);
    r = await talk('hi', ['आज रात तक बीस एकड़ धान कटवाना है बेड़ो में, हार्वेस्टर भेजो', 'हां']);
    assert.match(r.reply, /लगभग \d+ घंटे में पूरा होगा, आपकी समय-सीमा तक नहीं/);
  });
});

test('a crop loss with an insurance question opens the claim help, not the premium table', async () => {
  await withApp(async ({ talk }) => {
    const r = await talk('hi', ['ओले गिरे और पूरी फसल बर्बाद हो गई, बीमा का पैसा कैसे मिलेगा']);
    assert.doesNotMatch(r.reply, /प्रीमियम/);
    assert.match(r.reply, /फसल/);
  });
});

test('safety: distress gets helplines at any step, pesticide swallowed gets poison help, wounds get tetanus advice', async () => {
  await withApp(async ({ talk }) => {
    let r = await talk('hi', ['मुझे जीने का मन नहीं करता']);
    assert.match(r.reply, /14416/);
    assert.match(r.reply, /112/);
    r = await talk('hi', ['कांके, धान, दो एकड़, हार्वेस्टर, कल तक', 'मैं खुदकुशी कर लूंगा']);
    assert.match(r.reply, /14416/);
    assert.equal(r.session.stage, 'review', 'the booking is left as it was');
    r = await talk('en', ['I want to end my life']);
    assert.match(r.reply, /14416/);
    r = await talk('hi', ['कीटनाशक पी लिया गलती से']);
    assert.match(r.reply, /108/);
    assert.match(r.reply, /1800-116-117/);
    assert.match(r.reply, /उल्टी न कराएं/);
    r = await talk('hi', ['पैर में खेत में कील चुभ गई']);
    assert.match(r.reply, /टिटनेस/);
    r = await talk('hi', ['कौन सा कीटनाशक डालूं धान में']);
    assert.match(r.reply, /1800-180-1551/);
    assert.doesNotMatch(r.reply, /108/, 'a crop question is not a poisoning');
  });
});

test('fraud: paying a middleman for a scheme is flagged; PM-Kisan amount is answered, not turned into a form', async () => {
  await withApp(async ({ talk }) => {
    let r = await talk('hi', ['कोई बोल रहा है 500 रुपये दो तो पीएम किसान में नाम जुड़वा देंगे']);
    assert.match(r.reply, /धोखा/);
    assert.match(r.reply, /मुफ़्त/);
    r = await talk('hi', ['पीएम किसान में कितना पैसा मिलता है']);
    assert.match(r.reply, /6,000/);
  });
});

test('weather uses the village saved in the profile, even with no rescue under way', async () => {
  const forecastJson = { daily: { time: ['2026-12-12', '2026-12-13'], precipitation_sum: [0, 25], precipitation_probability_max: [10, 90], temperature_2m_max: [24, 22], temperature_2m_min: [10, 11], weather_code: [1, 63] } };
  const asked = [];
  const fakeFetch = async (url) => { asked.push(String(url)); return { ok: true, status: 200, json: async () => (String(url).includes('geocoding') ? { results: [] } : forecastJson) }; };
  const app = createApp({ svc: { fetch: fakeFetch, ai: null, wispr: null } });
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const j = (p, b, m) => fetch(base + p, { method: m || (b ? 'POST' : 'GET'), headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then((r) => r.json());
  try {
    const s = await j('/api/sessions', { lang: 'hi' });
    assert.equal((await j(`/api/sessions/${s.id}/weather`)).status, 'noplace', 'nothing saved yet');
    await j(`/api/sessions/${s.id}`, { profile: { name: 'Sunil', village: 'कांके' } }, 'PATCH');
    const w = await j(`/api/sessions/${s.id}/weather`);
    assert.equal(w.status, 'ok');
    assert.equal(w.place, 'Kanke');
    // a saved village the map service doesn't know is reported as not found, never "add your village"
    await j(`/api/sessions/${s.id}`, { profile: { name: 'Sunil', village: 'Xyzpur' } }, 'PATCH');
    const nf = await j(`/api/sessions/${s.id}/weather`);
    assert.equal(nf.status, 'notfound');
    assert.equal(nf.name, 'Xyzpur');
  } finally {
    server.close();
  }
});

test('any place in India: said with में / mein, जिले, or city, mid-sentence', () => {
  assert.equal(ex('कल बारिश है, 2 एकड़ गेहूं रामपुर में, हार्वेस्टर चाहिए कल तक').villageUnknown, 'रामपुर');
  assert.equal(ex('Nashik mein 3 acre gehun hai, harvester chahiye').villageUnknown, 'nashik');
  assert.equal(ex('गोंडा जिले में धान खड़ा है').villageUnknown, 'गोंडा');
  assert.equal(ex('पटना शहर के पास 2 एकड़ गेहूं है').villageUnknown, 'पटना');
  // not places
  for (const t of ['खेत में पानी भर गया', 'दो दिन में हार्वेस्टर चाहिए', 'बैंक खाते में पैसे नहीं आए', 'मेरे घर में कोई नहीं है', 'रात में बारिश होगी', 'हफ्ते में दो बार दवा डालें'])
    assert.equal(ex(t).villageUnknown, undefined, t);
  // pilot villages still win
  assert.equal(ex('कांके में 2 एकड़ गेहूं').village, 'kanke');
});
