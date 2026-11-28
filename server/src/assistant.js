// Front door for every farmer message: decides whether it is a harvest-rescue
// request (handled by the dialog state machine) or a question for the help desk / AI.
import { handleMessage } from './dialog.js';
import { extract, tokenize, isResetRequest, isStatusRequest } from './nlu.js';
import { detectLanguage } from './lang/index.js';
import { T, readbackText } from './i18n.js';
import { detectTopic, staticAnswer, weatherAnswer, menuAnswer, aiErrorAnswer } from './helpdesk.js';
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
    else answer = staticAnswer(topic, lang);
  } else if (!isRescue && (session.stage === 'start' || session.stage === 'booked')) {
    // anything else: optional AI, otherwise explain what we can do
    kind = 'general';
    if (svc.ai) {
      const history = session.transcript.slice(-6).map((m) => ({ role: m.role, text: m.text }));
      try {
        answer = await askAI(clean, { lang, history, cfg: svc.ai, fetchImpl: svc.fetch });
        kind = 'ai';
      } catch {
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

