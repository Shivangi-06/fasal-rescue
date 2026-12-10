// Front door for every farmer message: decides whether it is a harvest-rescue
// request (handled by the dialog state machine) or a question for the help desk / AI.
import { handleMessage } from './dialog.js';
import { extract, tokenize, isResetRequest, isStatusRequest } from './nlu.js';
import { detectLanguage } from './lang/index.js';
import { T, readbackText } from './i18n.js';
import { detectTopic, detectSymptom, staticAnswer, weatherAnswer, menuAnswer, aiErrorAnswer, growAnswer, symptomAnswer, photoOfflineAnswer, photoErrorAnswer } from './helpdesk.js';
import { askAI } from './ai.js';
import { detectSection, isExit, startSection, sectionStep, SECTION_INFO, scamCheck, priceCheck } from './sections.js';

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
  if (session.stage === 'collecting' && session.pendingField) return ' ' + T.ask(session.pendingField, session.lang);
  if (session.stage === 'review') return ' ' + readbackText(session.request, db.villages, session.lang);
  return '';
}

/**
 * @param {object} svc { fetch, ai } — fetch for weather/AI (omit to stay offline), ai = aiConfig()
 */
export async function respond(session, text, db, svc = {}) {
  const clean = String(text ?? '').trim();
  if (!clean || !HELP_STAGES.includes(session.stage)) return handleMessage(session, text, db);

  const tokens = tokenize(clean);
  if (isResetRequest(tokens)) session.mode = null;
  if (isResetRequest(tokens) || (session.stage === 'booked' && isStatusRequest(tokens))) return handleMessage(session, text, db);

  const lang = detectLanguage(clean, session.lang, tokens);
  const ext = extract(clean, { villages: db.villages, pendingField: session.pendingField, currentCrop: session.request.crop, lang });
  const topic = detectTopic(tokens);
  const isRescue = session.stage === 'start' ? startsRescue(ext, topic) : rescueSignal(ext, topic);

  // ---- the farmer's other needs: insurance claim, applications, accounts, health, learning
  if (session.stage === 'start' || session.stage === 'booked') {
    let sec = detectSection(clean);
    if (sec && sec !== 'sehat' && !session.mode && topic && QUESTION_RE.test(clean)) sec = null;
    let out = null;
    if (session.mode && isExit(clean)) {
      session.mode = null;
      out = { reply: menuAnswer(lang) };
    } else if (sec === 'sehat' || (sec && !wantsRescue(ext, topic, clean))) {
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
  if (topic && !isRescue) {
    kind = topic;
    if (topic === 'weather') answer = (await weatherAnswer(tokens, session, db.villages, lang, svc.fetch)).text;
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
    } else answer = staticAnswer(topic, lang);
  } else if (!isRescue && (session.stage === 'start' || session.stage === 'booked')) {
    // anything else: optional AI, otherwise explain what we can do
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
      answer = menuAnswer(lang);
    }
  }

  if (answer == null) return handleMessage(session, text, db);

  session.lang = lang;
  session.transcript.push({ role: 'user', text: clean.slice(0, 500), at: Date.now() });
  const reply = say(session, answer + resumeLine(session, db));
  session.lastAnswer = { kind, at: Date.now() };
  return { session, reply, kind };
}

// asking for help ("harvester chahiye"), not just mentioning labour ("mazdoori 800 di")
const NEED_RE = /(चाहिए|चाहिये|chahiye|chahie|need|bhejo|भेजो|bulao|बुलाओ|book|बुक|मंगवा|mangwa)/i;
const wantsRescue = (ext, topic, text) => rescueSignal(ext, topic) && NEED_RE.test(text);
// "fasal bima kya hai?" is a question for the help desk, not the start of a claim
const QUESTION_RE = /(\?|क्या है|कैसे|कब|कहां|कहाँ|kya hai|kaise|kab|kahan|what is|how|when|where)/i;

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
