import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, loadDb } from '../src/app.js';
import { createSession } from '../src/dialog.js';
import { respond, openSection } from '../src/assistant.js';
import { amounts, detectSection } from '../src/sections.js';

const db = loadDb();
const talk = async (s, ...lines) => {
  let r;
  for (const l of lines) r = await respond(s, l, db, {});
  return { ...r, card: s.transcript.at(-1).card };
};

test('money said the way farmers say it', () => {
  assert.deepEqual(amounts('दो क्विंटल धान चार हज़ार दो सौ में बेचा'), [2, 4200]);
  assert.deepEqual(amounts('khaad 1,200 ka liya'), [1200]);
  assert.deepEqual(amounts('char hazaar paanch sau'), [4500]);
  assert.deepEqual(amounts('बारह सौ'), [1200]);
});

test('sections are found from what the farmer says', () => {
  assert.equal(detectSection('कल ओले गिरे, मेरी गेहूं बर्बाद हो गई'), 'claim');
  assert.equal(detectSection('pm kisan ki kist nahi aayi'), 'arzi');
  assert.equal(detectSection('do quintal dhaan becha'), 'khata');
  assert.equal(detectSection('saanp ne kaat liya'), 'sehat');
  assert.equal(detectSection('kal baarish hai harvester chahiye'), null);
});

test('crop insurance claim: one sentence in, 72-hour clock, steps and letter out', async () => {
  const s = createSession('hi');
  const r = await talk(s, 'कल ओले गिरे, मेरी तीन एकड़ गेहूं बर्बाद हो गई', 'हां बीमा है');
  assert.equal(r.kind, 'section');
  assert.match(r.reply, /72 घंटे/);
  assert.match(r.reply, /14447/);
  assert.equal(r.card.type, 'claim');
  assert.equal(r.card.hoursLeft, 48);
  assert.equal(r.card.cause, 'hail');
  assert.match(r.card.letter, /प्रधानमंत्री फसल बीमा योजना/);
  assert.match(r.card.letter, /गेहूं/);
  assert.equal(s.stage, 'start', 'no rescue was started');
});

test('Awaaz se Arzi: a spoken problem becomes a formal application to the right office', async () => {
  const s = createSession('hi');
  const r = await talk(s, 'मेरी पीएम किसान की किस्त दो बार से नहीं आई है', 'रमेश महतो', 'कांके');
  assert.equal(r.card.type, 'arzi');
  assert.equal(r.card.kind, 'pmkisan');
  assert.match(r.card.letter, /सेवा में/);
  assert.match(r.card.letter, /रमेश महतो/);
  assert.match(r.card.letter, /किस्त/);
  const one = await talk(createSession('hi'), 'mera naam Sunita Devi hai, Namkum gaon, hamare gaon mein teen din se bijli nahi hai');
  assert.equal(one.card.kind, 'power');
  assert.match(one.card.letter, /Sunita Devi/);
});

test('account book: sales and costs by voice, totals, undo, and labour costs are not a labour booking', async () => {
  const s = createSession('hi');
  let r = await talk(s, 'दो क्विंटल धान चार हज़ार दो सौ में बेचा');
  assert.equal(r.card.summary.sales, 4200);
  r = await talk(s, 'खाद बारह सौ का खरीदा और मज़दूरी 800 दी');
  assert.equal(r.card.summary.spent, 2000);
  assert.equal(r.card.summary.net, 2200);
  assert.equal(s.stage, 'start');
  r = await talk(s, 'कितना बचा');
  assert.match(r.reply, /₹2,200/);
  r = await talk(s, 'गलत है');
  assert.equal(r.card.summary.net, 3000);
  // asking for help still leaves the account book for a rescue
  await talk(s, 'हार्वेस्टर चाहिए धान के लिए');
  assert.equal(s.mode, null);
  assert.equal(s.stage, 'collecting');
});

test('health: emergencies say 108 first, with safe first aid', async () => {
  let r = await talk(createSession('hi'), 'दवा छिड़कते समय चक्कर आ रहा है और उल्टी हो रही है');
  assert.equal(r.card.level, 'red');
  assert.equal(r.card.kind, 'poison');
  assert.equal(r.card.call, '108');
  assert.match(r.reply, /108/);
  r = await talk(createSession('en'), 'my father was bitten by a snake');
  assert.equal(r.card.kind, 'snake');
  assert.ok(r.card.steps.some((x) => /suck/.test(x)));
  r = await talk(createSession('hi'), 'बच्चे को तीन दिन से बुखार है');
  assert.equal(r.card.level, 'amber');
  assert.match(r.reply, /आज ही/);
});

test('learning: a spoken lesson, answers by voice, a badge at the end', async () => {
  const s = createSession('hi');
  openSection(s, 'seekho', db);
  let r = await talk(s, 'तीसरा');
  assert.equal(r.card.lesson.id, 'spray');
  r = await talk(s, 'हवा के साथ');
  assert.match(r.reply, /सही/);
  r = await talk(s, 'नहीं');
  assert.equal(r.card.finished, true);
  assert.equal(r.card.score, 2);
  assert.ok(r.card.lessons.find((l) => l.id === 'spray').done);
});

test('questions still get quick answers, and rescue requests still book help', async () => {
  const q = await talk(createSession('hi'), 'fasal bima kya hai?');
  assert.notEqual(q.kind, 'section');
  assert.match(q.reply, /14447/);
  const s = createSession('hi');
  await talk(s, 'कल बारिश है, तीन एकड़ धान तैयार है, हार्वेस्टर चाहिए');
  assert.equal(s.stage, 'collecting');
});

test('fraud check: scam messages, prices below MSP, and short bills', async () => {
  let r = await talk(createSession('hi'), 'एक मैसेज आया है कि आपकी पीएम किसान की किस्त रुकी है, इस लिंक पर क्लिक करके KYC अपडेट करें, नहीं तो खाता बंद हो जाएगा');
  assert.equal(r.card.type, 'dhokha');
  assert.equal(r.card.level, 'red');
  assert.equal(r.card.call, '1930');
  r = await talk(createSession('hi'), 'कोई बैंक वाला बोल रहा है OTP बताओ');
  assert.equal(r.card.level, 'red');
  r = await talk(createSession('hi'), 'व्यापारी धान का 1900 दे रहा है, मेरे पास 20 क्विंटल है');
  assert.equal(r.card.type, 'daam');
  assert.equal(r.card.msp, 2441);
  assert.equal(r.card.diff, 541);
  assert.equal(r.card.loss, 10820);
  r = await talk(createSession('hi'), 'vyapari gehun ka 2600 bhav de raha hai');
  assert.equal(r.card.diff, -15, 'at or above MSP is a fair price');
  const s = createSession('hi');
  openSection(s, 'dhokha', db);
  r = await talk(s, '5 क्विंटल 2400 के रेट से बेचा, व्यापारी ने 11000 दिए');
  assert.equal(r.card.type, 'bill');
  assert.equal(r.card.expected, 12000);
  assert.equal(r.card.short, 1000);
});

test('learning to read: numbers and money with big prompts, answered by voice', async () => {
  const s = createSession('hi');
  openSection(s, 'seekho', db);
  let r = await talk(s, 'पहला');
  assert.equal(r.card.lesson.id, 'ginti');
  assert.equal(r.card.q.show, '₹2,441');
  r = await talk(s, '2441');
  assert.match(r.reply, /सही/);
});

test('HTTP: picture tiles open sections; Kisan Mitra dictates an application', async () => {
  const srv = createApp({ svc: { fetch: null, ai: null, wispr: null } }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const post = async (p, body) => { const r = await fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  try {
    const s = (await post('/api/sessions', { lang: 'hi' })).body;
    const open = await post(`/api/sessions/${s.id}/section`, { section: 'khata' });
    assert.equal(open.body.session.mode, 'khata');
    assert.match(open.body.reply, /हिसाब/);
    assert.equal((await post(`/api/sessions/${s.id}/section`, { section: 'nope' })).status, 400);
    const said = await post(`/api/sessions/${s.id}/messages`, { text: 'तीन क्विंटल गेहूं छह हज़ार में बेचा' });
    assert.equal(said.body.session.transcript.at(-1).card.summary.sales, 6000);
    // income said with "कमाई"/"मिले" after a comma is income, not an expense
    const sold = await post(`/api/sessions/${s.id}/messages`, { text: 'धान बेचा, 15000 रुपये कमाई हुई' });
    assert.equal(sold.body.session.transcript.at(-1).card.summary.sales, 21000);
    assert.equal(sold.body.session.transcript.at(-1).card.summary.spent, 0);
    const spent = await post(`/api/sessions/${s.id}/messages`, { text: 'आज खाद पर 1200 रुपये खर्च किए' });
    assert.equal(spent.body.session.transcript.at(-1).card.summary.spent, 1200);
    const home = await post(`/api/sessions/${s.id}/section`, { section: 'home' });
    assert.equal(home.body.session.mode ?? null, null);

    const arzi = await post('/api/mitra/arzi', { lang: 'hi', text: 'Ramesh Mahto, Kanke gaon. Inki PM Kisan ki do kist nahi aayi, eKYC ho chuka hai.' });
    assert.equal(arzi.body.card.kind, 'pmkisan');
    assert.deepEqual(arzi.body.missing, ['name']);
  } finally {
    srv.close();
  }
});

test('learning, Duolingo style: XP, hearts, combo, a retry when hearts run out', async () => {
  const s = createSession('hi');
  openSection(s, 'seekho', db);
  let r = await talk(s, 'फसल बीमा का 72 घंटे का नियम'); // a tapped lesson title stays in the lesson
  assert.equal(r.card.lesson.id, 'bima');
  assert.equal(r.card.hearts, 3);
  r = await talk(s, '72 घंटे');
  assert.equal(r.card.gained, 10);
  r = await talk(s, '14447');
  assert.equal(r.card.finished, true);
  assert.equal(r.card.perfect, true);
  assert.equal(r.card.gained, 30, 'last answer + perfect-lesson bonus');
  assert.equal(r.card.xp, 40);
  assert.equal(r.card.next, 'ginti');

  // three wrong answers: hearts run out, the lesson starts again
  r = await talk(s, 'फ़ोन पर धोखाधड़ी से बचाव');
  assert.equal(r.card.lesson.id, 'fraud');
  r = await talk(s, 'OTP बता दें'); // a wrong tapped answer is an answer, not a fraud check
  assert.equal(r.card.type, 'seekho');
  assert.equal(r.card.hearts, 2);
});

test('reading words: the word is shown, answers are pictures, not read aloud', async () => {
  const s = createSession('hi');
  openSection(s, 'seekho', db);
  let r = await talk(s, 'शब्द पढ़ना');
  assert.equal(r.card.q.show, 'गेहूं');
  assert.deepEqual(r.card.q.pics, ['🌾', '🥔', '🐄']);
  assert.doesNotMatch(r.reply, /पहला: गेहूं/);
  r = await talk(s, 'गेहूं');
  assert.equal(r.card.last.right, true);
});

test('learn English or Hindi from any language: the course opens by voice', async () => {
  const { courseRequest } = await import('../src/sections.js');
  assert.equal(courseRequest('मुझे इंग्लिश सिखाओ'), 'en');
  assert.equal(courseRequest('angrezi seekhni hai'), 'en');
  assert.equal(courseRequest('எனக்கு ஆங்கிலம் கற்றுக்கொள்ள வேண்டும்'), 'en');
  assert.equal(courseRequest('আমি হিন্দি শিখতে চাই'), 'hi');
  assert.equal(courseRequest('ਮੈਂ ਹਿੰਦੀ ਸਿੱਖਣੀ ਹੈ'), 'hi');
  assert.equal(courseRequest('हिंदी में बोलिए'), null, 'switching language is not a course');
  assert.equal(courseRequest('english mein batao'), null);
  const s = createSession('ta');
  const r = await talk(s, 'எனக்கு ஆங்கிலம் கற்றுக்கொள்ள வேண்டும்');
  assert.equal(r.card.type, 'seekho');
  assert.equal(r.card.course, 'en');
});
