// The spoken lines added in the final round work in all 10 languages, and the prompts are actionable:
// the "yes, cancel" / "no" phrases each prompt tells the farmer to say are understood in that language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession, handleMessage } from '../src/dialog.js';
import { respond } from '../src/assistant.js';
import { loadDb } from '../src/app.js';
import { SPOKEN } from '../src/lang/spoken.js';
import { PACKS, LANG_CODES } from '../src/lang/index.js';

const db = loadDb();
db.busyFor = () => new Set();
const SCRIPT = { bn: /[ঀ-৿]/, ta: /[஀-௿]/, te: /[ఀ-౿]/, kn: /[ಀ-೿]/, gu: /[઀-૿]/, pa: /[਀-੿]/, or: /[଀-୿]/ };
// Devanagari letters, not the danda (। ॥) that Bengali, Punjabi and Odia share
const DEVANAGARI = /[\u0900-\u0963\u0966-\u097F]/;
const quoted = (s) => [...s.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const yesWord = (lang) => PACKS[lang].lex.yes.find((w) => /[^\x00-\x7F]/.test(w) || lang === 'en') || PACKS[lang].lex.yes[0];

function bookedSession(lang) {
  const s = createSession(lang);
  Object.assign(s.request, { crop: 'paddy', village: 'kanke', farmSize: { value: 2, unit: 'acre', acres: 2 }, machinery: ['harvester'], labour: 0, deadline: { id: 'tomorrow', hours: 24 }, emergency: 'rain' });
  s.stage = 'review';
  const plan = handleMessage(s, yesWord(lang), db);
  assert.equal(s.stage, 'plan', `${lang}: review → plan with "${yesWord(lang)}"`);
  handleMessage(s, yesWord(lang), db);
  assert.equal(s.stage, 'booked', `${lang}: plan → booked`);
  return { s, planReply: plan.reply };
}

for (const lang of LANG_CODES) {
  test(`[${lang}] why-chosen, cancel prompt and its answers are in ${lang} and work`, () => {
    const { s, planReply } = bookedSession(lang);
    assert.ok(planReply.includes(SPOKEN.why[lang].onTime) || planReply.includes(SPOKEN.why[lang].nearest(3).split('(')[0].trim()), `${lang}: why line spoken`);
    const ask = handleMessage(s, lang === 'en' ? 'cancel booking' : SPOKEN.cancelAsk[lang]('X').match(/"([^"]+)"/)[1], db).reply;
    assert.equal(s.pendingCancel, true, `${lang}: cancel request understood`);
    const [yesCancel, no] = quoted(ask);
    if (SCRIPT[lang]) { assert.match(ask, SCRIPT[lang]); assert.doesNotMatch(ask, DEVANAGARI, `${lang}: no Hindi in the prompt`); }
    handleMessage(s, no, db);
    assert.equal(s.stage, 'booked', `${lang}: "${no}" keeps the booking`);
    handleMessage(s, lang === 'en' ? 'cancel booking' : yesCancel, db);
    handleMessage(s, yesCancel, db);
    assert.equal(s.stage, 'start', `${lang}: "${yesCancel}" cancels`);
    assert.ok(s.booking.items.every((i) => i.status === 'cancelled'));
  });
}

const DISTRESS = { bn: 'আমার আর বাঁচতে ইচ্ছে করে না', mr: 'मला आता जगायचे नाही', ta: 'எனக்கு வாழ விருப்பமில்லை', te: 'నాకు బతకాలని లేదు', kn: 'ನನಗೆ ಬದುಕಲು ಇಷ್ಟವಿಲ್ಲ', gu: 'મારે હવે જીવવું નથી', pa: 'ਮੇਰਾ ਜੀਣ ਨੂੰ ਦਿਲ ਨਹੀਂ ਕਰਦਾ', or: 'ମୋର ବଞ୍ଚିବାକୁ ଇଚ୍ଛା ନାହିଁ' };
const SNAKE = { bn: 'বাবাকে সাপে কামড়েছে', mr: 'वडिलांना साप चावला', ta: 'அப்பாவை பாம்பு கடித்தது', te: 'నాన్నను పాము కరిచింది', kn: 'ಅಪ್ಪನಿಗೆ ಹಾವು ಕಚ್ಚಿದೆ', gu: 'પપ્પાને સાપ કરડ્યો', pa: 'ਪਿਤਾ ਜੀ ਨੂੰ ਸੱਪ ਨੇ ਡੰਗ ਲਿਆ', or: 'ବାପାଙ୍କୁ ସାପ କାମୁଡ଼ିଲା' };
const POISON = { bn: 'ভুল করে কীটনাশক খেয়ে ফেলেছে', mr: 'चुकून कीटकनाशक प्यायले', ta: 'தவறுதலாக பூச்சிக்கொல்லி குடித்துவிட்டார்', te: 'పొరపాటున పురుగుమందు తాగాడు', kn: 'ತಪ್ಪಾಗಿ ಕೀಟನಾಶಕ ಕುಡಿದಿದ್ದಾರೆ', gu: 'ભૂલથી જંતુનાશક પી લીધું', pa: 'ਗਲਤੀ ਨਾਲ ਕੀਟਨਾਸ਼ਕ ਪੀ ਲਿਆ', or: 'ଭୁଲରେ କୀଟନାଶକ ପିଇଦେଲେ' };

for (const lang of Object.keys(DISTRESS)) {
  test(`[${lang}] distress and emergencies are answered in ${lang} with the right numbers`, async () => {
    let r = await respond(createSession(lang), DISTRESS[lang], db);
    assert.match(r.reply, /14416/); assert.match(r.reply, /112/);
    assert.match(r.reply, SCRIPT[lang] || DEVANAGARI);
    r = await respond(createSession(lang), SNAKE[lang], db);
    assert.match(r.reply, /108/, `${lang} snake`);
    r = await respond(createSession(lang), POISON[lang], db);
    assert.match(r.reply, /108/); assert.match(r.reply, /1800-116-117/, `${lang} poison`);
    if (SCRIPT[lang]) assert.doesNotMatch(r.reply, DEVANAGARI);
  });
}

test('everyday words that only look like emergency words do not trigger one', async () => {
  for (const [lang, text] of [['bn', 'এই বিষয়ে একটু বলুন'], ['bn', 'সাপ্তাহিক বাজার কবে'], ['mr', 'या विषयावर माहिती द्या'], ['kn', 'ಈ ವಿಷಯದ ಬಗ್ಗೆ ಹೇಳಿ'], ['or', 'ଏହି ବିଷୟରେ କୁହନ୍ତୁ']]) {
    const r = await respond(createSession(lang), text, db);
    assert.doesNotMatch(r.reply, /108/, `${lang}: "${text}"`);
  }
});
