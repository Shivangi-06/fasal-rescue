// Front door for every farmer message: decides whether it is a harvest-rescue
// request (handled by the dialog state machine) or a question for the help desk / AI.
import { handleMessage, isCancelRequest, createSession, ABANDON_RE } from './dialog.js';
import { extract, tokenize, isResetRequest, isStatusRequest } from './nlu.js';
import { detectLanguage } from './lang/index.js';
import { T, readbackText } from './i18n.js';
import { smallTalk, smallTalkReply, SERVICES_CARD } from './welcome.js';
import { topicLabels, detectTopic, detectSymptom, staticAnswer, weatherAnswer, menuAnswer, aiErrorAnswer, growAnswer, symptomAnswer, photoOfflineAnswer, photoErrorAnswer } from './helpdesk.js';
import { askAI, translateAI } from './ai.js';
import { wisprLang, isSpeakOnly } from './lang/wispr-langs.js';
import { PACKS } from './lang/index.js';
import { detectSection, isExit, startSection, sectionStep, SECTION_INFO, scamCheck, priceCheck, seekhoOwns } from './sections.js';
import { asksScheme } from './yojana.js';
import { extraLanguage } from './lang/extra.js';

const HELP_STAGES = ['start', 'collecting', 'review', 'booked'];

/** Does the message ask for machinery / labour, i.e. a rescue? */
function rescueSignal(ext, topic) {
  const machines = (ext.machineryAdd || []).filter((m) => !(topic === 'price' && m === 'transport'));
  return machines.length > 0 || ext.labour > 0 || !!ext.labourMentioned || !!ext.removeAllMachines;
}

/** In the first message, a crop emergency (even without resources) starts the rescue flow. */
function startsRescue(ext, topic) {
  if (rescueSignal(ext, topic)) return true;
  if (topic) return false;
  return !!(ext.emergency || (ext.crop && ext.deadline));
}

const logAiError = (what, err) => console.warn(`[ai] ${what} failed: ${err?.name === 'AbortError' ? 'timed out' : err?.message}`);
const recent = (session) => session.transcript.slice(-6).map((m) => ({ role: m.role, text: m.text }));

function say(session, text) {
  session.transcript.push({ role: 'assistant', text, at: Date.now() });
  session.updatedAt = Date.now();
  return text;
}

/** After answering a side question mid-flow, remind the farmer where we were. */
function resumeLine(session, db) {
  if (session.stage === 'collecting' && session.pendingField) {
    // the open rescue question, but not again if it was just asked: tapping tile after tile
    // should not hear "which crop?" every time
    const ask = T.ask(session.pendingField, session.lang);
    const last = session.transcript.filter((m) => m.role === 'assistant').at(-1);
    return last?.side && last.text?.includes(ask) ? '' : ' ' + ask;
  }
  if (session.stage === 'review') return ' ' + readbackText(session.request, db.villages, session.lang);
  return '';
}

/**
 * @param {object} svc { fetch, ai } — fetch for weather/AI (omit to stay offline), ai = aiConfig()
 */
export async function respond(session, text, db, svc = {}, { inner = false, tile = false } = {}) {
  // one Unicode form (ड़ typed one way or the other) so every pattern below sees the same text
  text = String(text ?? '').normalize('NFC');
  const clean = text.trim();
  // someone in distress comes before any booking or lesson
  if (clean && DISTRESS_RE.test(clean)) return distressReply(session, clean);
  // a language beyond the app's 10 (chosen, or spotted by its script): the whole app works
  // through translation; the farmer speaks and hears only his own language
  if (clean && !inner) {
    const chosen = session.speak && isSpeakOnly(session.speak) ? wisprLang(session.speak) : null;
    const spotted = chosen ? null : extraLanguage(clean);
    const other = chosen ? { code: chosen.code, name: chosen.en, base: chosen.base } : spotted ? { ...spotted, base: wisprLang(spotted.code)?.base || 'en' } : null;
    if (other) return viaTranslation(session, clean, other, db, svc);
  }
  if (!clean || !HELP_STAGES.includes(session.stage)) return handleMessage(session, text, db);

  const tokens = tokenize(clean);
  if (isResetRequest(tokens)) session.mode = null;
  // a tapped tile is a fresh choice: leave any open section (a claim, a lesson) first
  if (tile) { session.mode = null; session.awaiting = null; }
  if (isResetRequest(tokens) || (session.stage === 'booked' && (isStatusRequest(tokens) || session.pendingCancel || isCancelRequest(clean)))) return handleMessage(session, text, db);

  const lang = detectLanguage(clean, session.lang, tokens);
  const ext = extract(clean, { villages: db.villages, pendingField: session.pendingField, currentCrop: session.request.crop, lang });
  // plain answers for things that are not a booking step: backing out, nothing booked yet, a machine we don't have
  if (!session.mode && session.stage !== 'booked') {
    const plain = plainCase(session, clean, ext, lang);
    if (plain) {
      session.lang = lang;
      session.transcript.push({ role: 'user', text: clean.slice(0, 500), at: Date.now() });
      const reply = say(session, plain.text + (plain.resume ? resumeLine(session, db) : ''));
      session.transcript.at(-1).side = true;
      return { session, reply, kind: plain.kind };
    }
  }
  let topic = detectTopic(tokens);
  // "मौसम" asked which village; a short answer like "कांके" is that place
  if (session.awaiting === 'weather') {
    session.awaiting = null;
    if (!topic && tokens.length <= 4) topic = 'weather';
  }
  const isRescue = session.stage === 'start' ? startsRescue(ext, topic) : rescueSignal(ext, topic);
  // two needs in one sentence: the rescue goes first, the other question is answered after booking
  let laterNote = '';
  if (isRescue && topic && LATER_TOPICS.includes(topic) && !session.later) {
    session.later = topic;
    const label = topicLabels()[topic]?.[lang] || topicLabels()[topic]?.en || topic;
    laterNote = lang === 'en' ? ` You also asked about ${label}; I will answer that right after the booking.` : ` आपने ${label} के बारे में भी पूछा है, बुकिंग के बाद उसका जवाब दूंगा।`;
  }

  // ---- the farmer's other needs: insurance claim, applications, accounts, health, learning
  if (session.stage === 'start' || session.stage === 'booked') {
    let sec = detectSection(clean);
    // an information tile ("फसल बीमा", "केसीसी लोन") gets the facts, not a form
    if (tile && topic && sec !== 'yojana' && tokens.length <= 3) sec = null;
    // "fasal bima kya hai?" is a question; "ओले से फसल बर्बाद हो गई, बीमा कैसे मिलेगा" is a loss to claim for
    if (sec && sec !== 'sehat' && sec !== 'yojana' && !session.mode && topic && QUESTION_RE.test(clean) && !(sec === 'claim' && LOSS_RE.test(clean))) sec = null;
    if (sec && sec !== 'sehat' && seekhoOwns(session, clean)) sec = null; // an answer in a lesson
    let out = null;
    if (session.mode && isExit(clean)) {
      session.mode = null;
      out = { reply: menuAnswer(lang) };
    } else if (sec === 'sehat' || (sec === 'yojana' && asksScheme(clean)) || (sec && !wantsRescue(ext, topic, clean))) {
      out = sec === session.mode ? sectionStep(session, clean, lang, db) : startSection(session, sec, lang, clean, db);
    } else if (session.mode && !wantsRescue(ext, topic, clean)) {
      out = sectionStep(session, clean, lang, db);
    } else if (session.mode) {
      session.mode = null; // asked for a harvester or labour: back to the rescue
    }
    if (out) return sectionReply(session, clean, lang, out);
  }

  let answer = null;
  let kind = null;
  let card = null;
  if (topic && !isRescue) {
    kind = topic;
    if (topic === 'weather') {
      const w = await weatherAnswer(tokens, session, db.villages, lang, svc.fetch);
      answer = w.text;
      if (w.needsPlace) session.awaiting = 'weather';
    }
    else if (topic === 'grow' || topic === 'disease') {
      // crop questions: the AI gives a fuller answer when a key is set; offline facts otherwise
      const symptom = topic === 'disease' ? detectSymptom(tokens) : null;
      const offline = topic === 'grow' ? growAnswer(ext.crop || session.request.crop, lang) : symptom ? symptomAnswer(symptom, lang) : staticAnswer('disease', lang);
      answer = offline;
      if (svc.ai) {
        try {
          answer = await askAI(clean, { lang, history: recent(session), cfg: svc.ai, fetchImpl: svc.fetch });
          kind = 'ai';
        } catch (err) {
          logAiError('question', err);
          answer = offline;
        }
      }
    } else if (topic === 'loan' && PERSONAL_LOAN.test(clean)) {
      // KCC money is for farming only: say so, and point to a safe loan for the family need
      answer = lang === 'en'
        ? 'A Kisan Credit Card loan is only for farming costs, not for a wedding, a house or treatment. For those, ask your bank about a personal or gold loan, or your self-help group. Avoid moneylenders: their interest can be 3 to 5% a month. For hospital costs, check Ayushman Bharat, which covers up to ₹5 lakh.'
        : 'किसान क्रेडिट कार्ड का लोन सिर्फ़ खेती के खर्च के लिए है, शादी, घर या इलाज के लिए नहीं। इनके लिए अपने बैंक में पर्सनल लोन या गोल्ड लोन, या अपने स्वयं सहायता समूह से पूछिए। साहूकार से बचिए, उनका ब्याज महीने का 3 से 5% तक होता है। अस्पताल के खर्च के लिए आयुष्मान भारत देखिए, जिसमें ₹5 लाख तक का इलाज मुफ़्त है।';
    } else answer = staticAnswer(topic, lang);
  } else if (!isRescue && (session.stage === 'start' || session.stage === 'booked') && smallTalk(clean)) {
    // "hi", "namaste", "what can you do?", "thanks": a warm reply and the services as taps
    kind = 'welcome';
    answer = smallTalkReply(smallTalk(clean), lang, session.profile?.name);
    card = SERVICES_CARD;
  } else if (!isRescue && (session.stage === 'start' || session.stage === 'booked')) {
    // anything else: optional AI, otherwise say plainly what we can do, with the services as taps
    kind = 'general';
    if (svc.ai) {
      try {
        answer = await askAI(clean, { lang, history: recent(session), cfg: svc.ai, fetchImpl: svc.fetch });
        kind = 'ai';
      } catch (err) {
        logAiError('question', err);
        answer = aiErrorAnswer(lang);
      }
    } else {
      answer = smallTalkReply(null, lang);
      card = SERVICES_CARD;
    }
  }

  if (answer == null) {
    const r = handleMessage(session, text, db);
    if (laterNote) { r.reply += laterNote; const last = session.transcript.at(-1); if (last?.role === 'assistant') last.text += laterNote; }
    return r;
  }

  session.lang = lang;
  session.transcript.push({ role: 'user', text: clean.slice(0, 500), at: Date.now() });
  const reply = say(session, answer + resumeLine(session, db));
  if (card) session.transcript.at(-1).card = card;
  session.transcript.at(-1).side = true; // a side answer (help topic, small talk), not a rescue step
  session.lastAnswer = { kind, at: Date.now() };
  return { session, reply, kind };
}

// thoughts of suicide or self-harm: a caring reply and the national helplines, at any step
const DISTRESS_RE = /(जीने का मन नहीं|जीना नहीं चाहत|मर जाना चाहत|मरना चाहत|मर जाऊं|मर जाऊँ|खुदकुशी|ख़ुदकुशी|आत्महत्या|जान दे दूं|जान दे दूँ|फांसी लगा|फाँसी लगा|ज़िंदगी खत्म कर|जिंदगी खत्म कर|jeene ka man nahi|jina nahi chaht|jeena nahi chaht|marna chaht|mar jana chaht|khudkushi|aatmahatya|atmahatya|suicid|kill myself|want to die|end my life|no reason to live)/i;
function distressReply(session, clean) {
  const en = session.lang === 'en';
  const text = en
    ? "I'm really sorry you're feeling this way. You are not alone, and it is okay to talk about it. Please talk to someone now: Tele-MANAS, 14416, is free, open day and night, in your language. If you might hurt yourself right now, call 112 and ask someone you trust to stay with you. I'm here if you want to tell me what's going on."
    : 'यह सुनकर मुझे आपकी बहुत चिंता है। आप अकेले नहीं हैं, और इस बारे में बात करना ठीक है। अभी किसी से बात कीजिए: Tele-MANAS 14416 पर, मुफ़्त, दिन-रात, अपनी भाषा में। अगर अभी खुद को नुकसान पहुंचाने का डर है, तो 112 पर फ़ोन कीजिए और किसी अपने को पास बुला लीजिए। आप चाहें तो मुझे बताइए क्या चल रहा है, मैं सुन रहा हूं।';
  session.transcript.push({ role: 'user', text: clean.slice(0, 500), at: Date.now() });
  const card = { type: 'sehat', level: 'red', kind: 'distress', title: en ? 'Talk to someone now: 14416' : 'अभी किसी से बात कीजिए: 14416', steps: en ? ['Tele-MANAS 14416: free, 24 hours, many languages.', 'In danger right now: call 112.', 'Ask someone you trust to be with you.'] : ['Tele-MANAS 14416: मुफ़्त, 24 घंटे, कई भाषाओं में।', 'अभी खतरा हो: 112 पर फ़ोन करें।', 'किसी अपने को पास बुला लीजिए।'], call: '14416', note: '' };
  const reply = say(session, text);
  Object.assign(session.transcript.at(-1), { card, side: true });
  session.lastAnswer = { kind: 'distress', at: Date.now() };
  return { session, reply, kind: 'distress' };
}

const LOSS_RE = /(बर्बाद|नुकसान|नुक़सान|तबाह|खराब हो ग|ख़राब हो ग|बह ग|गिर ग|barbad|barbaad|nuksan|nuksaan|tabah|damaged|destroyed|ruined|lost my crop)/i;
// "where is my harvester?" without a booking
const STATUS_ASK = /(पहुंचा|पहुँचा|पहुंची|पहुँची|पहुंचे|कहां तक|कहाँ तक|कब आएगा|कब आयेगा|कब आएंगे|pahuncha|pahunchi|kahan tak|kab aayega|kab ayega|where is my|has it arrived|status of my|स्थिति)/i;
// machines this network does not have: say so instead of booking something else
const NOT_IN_NETWORK = [
  { re: /(ड्रोन|drone|ড্রোন|ட்ரோன்|డ్రోన్)/i, hi: 'ड्रोन', en: 'a drone', spray: true },
  { re: /(स्प्रेयर|spray(er)? machine|sprayer|छिड़काव मशीन)/i, hi: 'स्प्रेयर मशीन', en: 'a sprayer', spray: true },
  { re: /(जेसीबी|\bjcb\b)/i, hi: 'जेसीबी', en: 'a JCB' },
  { re: /(रोटावेटर|rotavator|rotavetor)/i, hi: 'रोटावेटर', en: 'a rotavator' },
  { re: /(कोल्ड स्टोरेज|cold ?storage)/i, hi: 'कोल्ड स्टोरेज', en: 'cold storage' },
];
const OFFERED = /(हार्वेस्टर|harvester|ट्रैक्टर|tractor|रीपर|reaper|थ्रेशर|thresher|गाड़ी|ट्रक|truck|transport|मज़दूर|मजदूर|mazdoor|labou?r|workers)/i;

function plainCase(session, clean, ext, lang) {
  const en = lang === 'en';
  const open = ['collecting', 'review', 'plan'].includes(session.stage);
  const cancelled = session.booking?.cancelledAt ? session.booking.id : null;
  if (ABANDON_RE.test(clean) || (isCancelRequest(clean) && !rescueSignal(ext, null))) {
    if (open) {
      session.stage = 'start';
      session.plan = null;
      session.pendingField = null;
      session.later = null;
      session.request = createSession(lang).request;
      return { kind: 'abandon', text: en ? 'All right, I have stopped this request. Nothing was booked. Just speak when you need help.' : 'ठीक है, यह अनुरोध रोक दिया। कोई बुकिंग नहीं हुई। जब ज़रूरत हो, बस बोलिए।' };
    }
    if (isCancelRequest(clean)) {
      if (cancelled) return { kind: 'nobooking', text: en ? `Booking ${cancelled} is already cancelled. There is nothing else to cancel.` : `बुकिंग ${cancelled} पहले ही रद्द हो चुकी है। और कोई बुकिंग नहीं है।` };
      return { kind: 'nobooking', text: en ? 'You have no booking right now, so there is nothing to cancel.' : 'अभी आपकी कोई बुकिंग नहीं है, इसलिए रद्द करने को कुछ नहीं है।' };
    }
    return { kind: 'abandon', text: en ? 'All right. Just speak when you need help.' : 'ठीक है। जब भी मदद चाहिए, बस बोलिए।' };
  }
  if (session.stage === 'start' && STATUS_ASK.test(clean) && !NEED_RE.test(clean)) {
    if (cancelled) return { kind: 'nobooking', text: en ? `Your booking ${cancelled} was cancelled, so no one is on the way. Tell me if you need help again.` : `आपकी बुकिंग ${cancelled} रद्द हो चुकी है, इसलिए कोई नहीं आ रहा। फिर से ज़रूरत हो तो बताइए।` };
    return { kind: 'nobooking', text: en ? 'You have no booking yet, so no one is on the way. Tell me your crop, village and what you need, and I will arrange it.' : 'अभी आपकी कोई बुकिंग नहीं है, इसलिए कोई रास्ते में नहीं है। फसल, गांव और क्या चाहिए बताइए, मैं इंतज़ाम करता हूं।' };
  }
  const missing = NOT_IN_NETWORK.find((m) => m.re.test(clean));
  if (missing && !OFFERED.test(clean)) {
    const spray = missing.spray
      ? (en ? ' For spraying I can book labourers. Ask your Krishi Vigyan Kendra or the free Kisan Call Centre, 1800-180-1551, which medicine to use.' : ' छिड़काव के लिए मैं मज़दूर बुला सकता हूं। कौन सी दवा डालनी है, यह कृषि विज्ञान केंद्र या मुफ़्त किसान कॉल सेंटर 1800-180-1551 से पूछिए।')
      : '';
    return { kind: 'unavailable', resume: true, text: (en
      ? `${missing.en[0].toUpperCase() + missing.en.slice(1)} is not in this network yet, so I can't book one. Here I can book a harvester, reaper, tractor, thresher, transport to the mandi, and labourers.`
      : `${missing.hi} अभी इस नेटवर्क में नहीं है, इसलिए उसकी बुकिंग नहीं कर सकता। यहां ये मिलते हैं: हार्वेस्टर, रीपर, ट्रैक्टर, थ्रेशर, मंडी तक गाड़ी और मज़दूर।`) + spray };
  }
  return null;
}

const LATER_TOPICS = ['pmkisan', 'insurance', 'loan', 'price', 'disease', 'helpline'];
const PERSONAL_LOAN = /(शादी|ब्याह|विवाह|shaadi|shadi|byah|wedding|marriage|घर बनान|मकान|ghar banana|makaan|house|इलाज|ilaaj|ilaj|treatment|hospital|अस्पताल|पढ़ाई|padhai|education|fees|फीस)/i;
// asking for help ("harvester chahiye"), not just mentioning labour ("mazdoori 800 di")
const NEED_RE = /(चाहिए|चाहिये|chahiye|chahie|need|bhejo|भेजो|bulao|बुलाओ|book|बुक|मंगवा|mangwa)/i;
const wantsRescue = (ext, topic, text) => rescueSignal(ext, topic) && NEED_RE.test(text);
// "fasal bima kya hai?" is a question for the help desk, not the start of a claim
const QUESTION_RE = /(\?|क्या है|कैसे|कब|कहां|कहाँ|कितना|कितने|कितनी|kya hai|kaise|kab|kahan|kitna|kitne|kitni|what is|how|when|where)/i;

function sectionReply(session, userText, lang, out) {
  session.lang = lang;
  if (userText) session.transcript.push({ role: 'user', text: userText.slice(0, 500), at: Date.now() });
  session.transcript.push({ role: 'assistant', text: out.reply, card: out.card || undefined, mode: session.mode || undefined, at: Date.now() });
  session.updatedAt = Date.now();
  session.lastAnswer = { kind: `section:${session.mode}`, at: Date.now() };
  return { session, reply: out.reply, kind: 'section' };
}

const RESCUE_INTRO = {
  hi: 'फसल बचाओ। बोलिए: कौन सी फसल तैयार है, कितनी ज़मीन, कब बारिश है, और क्या मदद चाहिए, जैसे हार्वेस्टर या मज़दूर।',
  en: 'Save my harvest. Say which crop is ready, how much land, when the rain is due, and what help you need, like a harvester or labourers.',
};

/** A picture tile was tapped: open that section and say what to do. */
export function openSection(session, id, db) {
  const lang = session.lang;
  if (id === 'home' || id === 'rescue') {
    session.mode = null;
    const reply = id === 'rescue' ? (RESCUE_INTRO[lang] ?? RESCUE_INTRO.hi) : menuAnswer(lang);
    return sectionReply(session, '', lang, { reply });
  }
  if (!SECTION_INFO[id]) return null;
  return sectionReply(session, '', lang, startSection(session, id, lang, '', db));
}

const EXTRA_NO_AI = {
  en: (name) => `I heard you in ${name}. To answer in ${name}, this app needs its AI key, which is not set yet. Please ask in Hindi, English or another of the app's languages, or call the Kisan Call Centre at 1800-180-1551, free, where experts answer in 22 languages.`,
  hi: (name) => `आपकी बात ${name} में सुनी। ${name} में जवाब देने के लिए इस ऐप में AI key चाहिए, जो अभी सेट नहीं है। हिंदी, अंग्रेज़ी या ऐप की किसी और भाषा में पूछिए, या किसान कॉल सेंटर 1800-180-1551 पर मुफ़्त फ़ोन कीजिए, वहां 22 भाषाओं में जवाब मिलता है।`,
};
async function answerExtra(session, clean, extra, svc) {
  const history = recent(session);
  session.transcript.push({ role: 'user', text: clean, at: Date.now() });
  let text;
  let kind = 'ai';
  if (svc.ai) {
    try {
      text = await askAI(clean, { lang: session.lang, langName: extra.name, history, cfg: svc.ai, fetchImpl: svc.fetch });
    } catch (err) {
      logAiError('question', err);
      text = `${EXTRA_NO_AI.en(extra.name)} ${EXTRA_NO_AI.hi(extra.name)}`;
      kind = 'ai_error';
    }
  } else {
    text = `${EXTRA_NO_AI.en(extra.name)} ${EXTRA_NO_AI.hi(extra.name)}`;
    kind = 'extra_offline';
  }
  const reply = say(session, text);
  session.lastAnswer = { kind, at: Date.now(), lang: extra.code };
  return { session, reply, kind, speechLang: extra.code };
}

/**
 * Any Wispr Flow language: translate the farmer's words into the base language, let the app
 * do its normal work (rescue, schemes, fraud check, sections), then translate the reply back.
 * Without an AI key there is no translation: an honest answer and a 22-language helpline.
 */
async function viaTranslation(session, clean, other, db, svc) {
  if (!svc.ai) return answerExtra(session, clean, other, svc);
  const baseLang = PACKS[other.base] ? other.base : 'en';
  const before = session.transcript.length;
  try {
    const inBase = await translateAI(clean, PACKS[baseLang].english, { cfg: svc.ai, fetchImpl: svc.fetch });
    session.lang = baseLang;
    const out = await respond(session, inBase, db, svc, { inner: true });
    session.lang = baseLang;
    const back = await translateAI(out.reply, other.name, { cfg: svc.ai, fetchImpl: svc.fetch });
    // the transcript shows what the farmer said and heard; the base-language text is kept beside it
    const added = session.transcript.slice(before);
    for (const m of added) if (m.role === 'user') Object.assign(m, { base: m.text, text: clean, lang: other.code });
    const lastA = [...added].reverse().find((m) => m.role === 'assistant');
    if (lastA) Object.assign(lastA, { base: lastA.text, text: back, lang: other.code });
    return { ...out, session, reply: back, speechLang: other.code };
  } catch (err) {
    logAiError('translate', err);
    session.transcript.length = before;
    return answerExtra(session, clean, other, svc);
  }
}

const DEFAULT_PHOTO_QUESTION = 'What does this photo show, what is the problem, and what should I do?';

/**
 * A photo from the farmer: a crop, pest, soil, or a notice/letter. With an AI key the
 * model reads it; without one the farmer gets honest offline guidance on what to do next.
 * @param {{ mime: string, data: string }} image  base64 JPEG/PNG/WebP (already validated)
 * @param {string} text   optional spoken/typed question
 * @param {string} thumb  optional small data-URL preview kept in the transcript
 */
// Without an AI key the camera still helps: the phone reads the words in the photo (OCR),
// and we check them for fraud and unfair prices, or answer a spoken crop question offline.
const PHOTO_SAYS = {
  hi: (t) => `फ़ोटो में लिखा है: “${t}”।`,
  en: (t) => `The photo says: "${t}".`,
};
function offlinePhoto(question, ocr, lang, db) {
  const words = (ocr.match(/[\p{L}\p{N}]+/gu) || []);
  if (words.length >= 4) {
    const short = ocr.replace(/\s+/g, ' ').trim();
    const read = short.length > 240 ? `${short.slice(0, 240)}…` : short;
    const scam = scamCheck(ocr, lang);
    const price = scam.card.level === 'green' ? priceCheck(ocr, lang, db) : null;
    const pick = price || scam;
    const says = (PHOTO_SAYS[lang] || PHOTO_SAYS.hi)(read);
    return { answer: `${says} ${pick.reply}`, card: pick.card, mode: 'dhokha', kind: 'photo_read' };
  }
  const symptom = question ? detectSymptom(tokenize(question)) : null;
  if (symptom) return { answer: symptomAnswer(symptom, lang), kind: 'photo_symptom' };
  return { answer: photoOfflineAnswer(lang), kind: 'photo_offline' };
}

export async function respondPhoto(session, { image, text = '', thumb = null, ocr = '' }, db, svc = {}) {
  const question = String(text || '').trim().slice(0, 500);
  const lang = question ? detectLanguage(question, session.lang, tokenize(question)) : session.lang;
  const read = String(ocr || '').slice(0, 2000);
  let answer;
  let kind;
  let extra = null;
  if (svc.ai) {
    try {
      answer = await askAI(question || DEFAULT_PHOTO_QUESTION, { lang, cfg: svc.ai, fetchImpl: svc.fetch, image });
      kind = 'photo_ai';
    } catch (err) {
      logAiError('photo', err);
      const off = offlinePhoto(question, read, lang, db);
      answer = off.kind === 'photo_offline' ? photoErrorAnswer(lang) : off.answer;
      extra = off;
      kind = off.kind === 'photo_offline' ? 'photo_error' : off.kind;
    }
  } else {
    extra = offlinePhoto(question, read, lang, db);
    answer = extra.answer;
    kind = extra.kind;
  }
  session.lang = lang;
  session.transcript.push({ role: 'user', text: question ? `📷 ${question}` : '📷', photo: thumb || undefined, at: Date.now() });
  // keep only the latest few thumbnails so the session file stays small
  const withPhoto = session.transcript.filter((m) => m.photo);
  for (const m of withPhoto.slice(0, -4)) delete m.photo;
  const reply = say(session, answer + resumeLine(session, db));
  if (extra?.card) Object.assign(session.transcript.at(-1), { card: extra.card, mode: extra.mode });
  session.lastAnswer = { kind, at: Date.now() };
  return { session, reply, kind };
}
