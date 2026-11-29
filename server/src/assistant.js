// Front door for every farmer message: decides whether it is a harvest-rescue
// request (handled by the dialog state machine) or a question for the help desk / AI.
import { handleMessage } from './dialog.js';
import { extract, tokenize, isResetRequest, isStatusRequest } from './nlu.js';
import { detectLanguage } from './lang/index.js';
import { T, readbackText } from './i18n.js';
import { detectTopic, detectSymptom, staticAnswer, weatherAnswer, menuAnswer, aiErrorAnswer, growAnswer, symptomAnswer, photoOfflineAnswer, photoErrorAnswer } from './helpdesk.js';
import { askAI } from './ai.js';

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
  if (isResetRequest(tokens) || (session.stage === 'booked' && isStatusRequest(tokens))) return handleMessage(session, text, db);

  const lang = detectLanguage(clean, session.lang, tokens);
  const ext = extract(clean, { villages: db.villages, pendingField: session.pendingField, currentCrop: session.request.crop, lang });
  const topic = detectTopic(tokens);
  const isRescue = session.stage === 'start' ? startsRescue(ext, topic) : rescueSignal(ext, topic);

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

const DEFAULT_PHOTO_QUESTION = 'What does this photo show, what is the problem, and what should I do?';

/**
 * A photo from the farmer: a crop, pest, soil, or a notice/letter. With an AI key the
 * model reads it; without one the farmer gets honest offline guidance on what to do next.
 * @param {{ mime: string, data: string }} image  base64 JPEG/PNG/WebP (already validated)
 * @param {string} text   optional spoken/typed question
 * @param {string} thumb  optional small data-URL preview kept in the transcript
 */
export async function respondPhoto(session, { image, text = '', thumb = null }, db, svc = {}) {
  const question = String(text || '').trim().slice(0, 500);
  const lang = question ? detectLanguage(question, session.lang, tokenize(question)) : session.lang;
  let answer;
  let kind;
  if (svc.ai) {
    try {
      answer = await askAI(question || DEFAULT_PHOTO_QUESTION, { lang, cfg: svc.ai, fetchImpl: svc.fetch, image });
      kind = 'photo_ai';
    } catch (err) {
      logAiError('photo', err);
      answer = photoErrorAnswer(lang);
      kind = 'photo_error';
    }
  } else {
    answer = photoOfflineAnswer(lang);
    kind = 'photo_offline';
  }
  session.lang = lang;
  session.transcript.push({ role: 'user', text: question ? `📷 ${question}` : '📷', photo: thumb || undefined, at: Date.now() });
  // keep only the latest few thumbnails so the session file stays small
  const withPhoto = session.transcript.filter((m) => m.photo);
  for (const m of withPhoto.slice(0, -4)) delete m.photo;
  const reply = say(session, answer + resumeLine(session, db));
  session.lastAnswer = { kind, at: Date.now() };
  return { session, reply, kind };
}
