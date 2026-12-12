import { SERVICES_CARD } from './welcome.js';
// Conversation manager: a small state machine that turns one spoken request
// into a confirmed (simulated) rescue booking.
//
// stages: start -> collecting -> review -> plan -> booked <-> backup_pending
import { randomUUID } from 'node:crypto';
import { extract, tokenize, isStatusRequest, isResetRequest } from './nlu.js';
import { T, readbackText, understoodText } from './i18n.js';
import { buildPlan, matchMachine, matchLabour, contextFor } from './matcher.js';
import { staticAnswer } from './helpdesk.js';
import { detectLanguage, isLang, DEFAULT_LANG } from './lang/index.js';
import { nearestPilotVillage } from './network.js';

export const DEMO_SECONDS_PER_MINUTE = 1; // tracker runs 60x faster than real time
const MAX_DEMO_TRAVEL_SECONDS = 90;
const FIELD_ORDER = ['crop', 'resources', 'labour', 'village', 'farmSize', 'deadline'];


export function emptyRequest() {
  return { crop: null, emergency: null, machinery: [], labour: null, labourMentioned: false, village: null, placeName: null, coords: null, farmSize: null, deadline: null };
}

export function createSession(lang = DEFAULT_LANG) {
  const now = Date.now();
  const l = isLang(lang) ? lang : DEFAULT_LANG;
  return {
    id: randomUUID(),
    lang: l,
    stage: 'start',
    request: emptyRequest(),
    pendingField: null,
    retries: 0,
    plan: null,
    booking: null,
    pendingBackup: null,
    transcript: [{ role: 'assistant', text: T.welcome(l), card: SERVICES_CARD, at: now }],
    createdAt: now,
    updatedAt: now,
  };
}

export function nextMissing(req) {
  for (const f of FIELD_ORDER) {
    if (f === 'crop' && !req.crop) return f;
    if (f === 'resources' && !req.machinery.length && !(req.labour > 0) && !req.labourMentioned) return f;
    if (f === 'labour' && req.labourMentioned && req.labour == null) return f;
    if (f === 'village' && !req.village) return f;
    if (f === 'farmSize' && !req.farmSize) return f;
    if (f === 'deadline' && !req.deadline) return f;
  }
  return null;
}

/** Merge an extraction into the request. Returns list of changed field names. */
export function applyExtraction(req, ext) {
  const changed = [];
  const set = (k, v) => {
    if (JSON.stringify(req[k]) !== JSON.stringify(v)) { req[k] = v; changed.push(k); }
  };
  if (ext.crop) set('crop', ext.crop);
  if (ext.emergency && !(ext.emergency === 'ready' && req.emergency && req.emergency !== 'ready')) set('emergency', ext.emergency);
  if (ext.village) set('village', ext.village);
  if (ext.farmSize) set('farmSize', ext.farmSize);
  if (ext.deadline) set('deadline', ext.deadline);

  let machinery = [...req.machinery];
  if (ext.removeAllMachines) machinery = [];
  if (ext.machineryRemove) machinery = machinery.filter((m) => !ext.machineryRemove.includes(m));
  if (ext.machineryAdd) for (const m of ext.machineryAdd) if (!machinery.includes(m)) machinery.push(m);
  set('machinery', machinery);

  if (ext.labour != null) {
    set('labour', ext.labour);
    if (ext.labour === 0) req.labourMentioned = false;
  } else if (ext.labourMentioned && req.labour == null) {
    if (!req.labourMentioned) { req.labourMentioned = true; changed.push('labourMentioned'); }
  }
  return changed;
}

// ---------------------------------------------------------------- bookings
function bookingId() {
  return 'FR-' + Math.floor(1000 + Math.random() * 9000);
}

/**
 * Providers busy on a booking in another session: from the request until their work there is done
 * (on the tracker's accelerated clock). A provider is never offered to two farmers at once.
 */
export function busyProviders(sessions, exceptId, now = Date.now()) {
  const busy = new Set();
  for (const s of sessions) {
    if (s.id === exceptId || !s.booking) continue;
    for (const i of s.booking.items) {
      if (['cancelled', 'dropped'].includes(i.status) || i.declinedAt) continue;
      const travel = Math.min(i.etaMinutes * DEMO_SECONDS_PER_MINUTE, MAX_DEMO_TRAVEL_SECONDS);
      const doneAt = i.startedAt + (6 + travel) * 1000 + (i.workHours || 0) * 60 * DEMO_SECONDS_PER_MINUTE * 1000;
      if (now < doneAt) busy.add(i.providerId);
    }
  }
  return busy;
}

const TAKEN = {
  hi: (names) => `माफ़ कीजिए, ${names} अभी किसी और किसान के काम पर बुक हो गए। मैंने नई योजना बनाई है। `,
  en: (names) => `Sorry, ${names} has just been booked by another farmer. I have made a new plan. `,
};
const CANCEL_ASK = {
  hi: (id) => `क्या पूरी बुकिंग ${id} रद्द कर दूं? "हां, रद्द करो" या "नहीं" बोलिए।`,
  en: (id) => `Cancel the whole booking ${id}? Say "yes, cancel" or "no".`,
};
const CANCEL_DONE = {
  hi: (id) => `बुकिंग ${id} रद्द कर दी गई। प्रदाताओं को बता दिया गया है। नई मदद चाहिए तो बोलिए।`,
  en: (id) => `Booking ${id} is cancelled and the providers have been told. Say what you need if you want help again.`,
};
const CANCEL_KEEP = { hi: 'ठीक है, बुकिंग चालू है।', en: 'All right, the booking stays.' };
const LATER = { hi: 'अब आपके दूसरे सवाल पर: ', en: 'Now your other question: ' };
const pick = (m, lang) => m[lang] || m[lang === 'en' ? 'en' : 'hi'];
export const CANCEL_RE = /(रद्द|कैंसल|कैन्सल|cancel|radd|बुकिंग\s*(हटा|बंद|नहीं\s*चाहिए)|বাতিল|ரத்து|రద్దు|રદ|ರದ್ದು|ਰੱਦ|ବାତିଲ)/i;
export const isCancelRequest = (text) => CANCEL_RE.test(String(text || ''));
// backing out of a request that is not booked yet
export const ABANDON_RE = /(रहने दो|रहन दो|छो(?:ड़|ड़)ो|छो(?:ड़|ड़) दो|छोडो|कुछ नहीं चाहिए|अभी नहीं चाहिए|ज़रूरत नहीं|जरूरत नहीं|rehne do|rahne do|chhodo|chodo|kuch nahi chahiye|nahi chahiye ab|never ?mind|forget it|no need|don'?t need (it|anything))/i;


export function createBooking(plan, now = Date.now()) {
  return {
    id: bookingId(),
    createdAt: now,
    simulated: true,
    items: plan.items.map((i) => ({ ...i, startedAt: now, status: 'requested' })),
    events: [{ at: now, code: 'booked' }],
  };
}

/** Item status for the tracker, derived from (accelerated) elapsed time. */
export function itemStatus(item, now = Date.now()) {
  if (['cancelled', 'dropped'].includes(item.status)) return item.status;
  if (item.live && !item.acceptedAt) return 'requested'; // waiting for a real provider to answer
  const s = (now - item.startedAt) / 1000;
  const travel = Math.min(item.etaMinutes * DEMO_SECONDS_PER_MINUTE, MAX_DEMO_TRAVEL_SECONDS);
  if (s < 3) return 'requested';
  if (s < 6) return 'accepted';
  if (s < 6 + travel) return 'en_route';
  return 'arrived';
}

export function bookingView(booking, now = Date.now()) {
  if (!booking) return null;
  return {
    ...booking,
    items: booking.items.map((i) => {
      const status = itemStatus(i, now);
      const travel = Math.min(i.etaMinutes * DEMO_SECONDS_PER_MINUTE, MAX_DEMO_TRAVEL_SECONDS);
      const progress = status === 'arrived' ? 1 : status === 'en_route' ? Math.min(0.99, ((now - i.startedAt) / 1000 - 6) / travel) : 0;
      return { ...i, status, progress: Math.max(0, progress) };
    }),
  };
}

/** Simulate a provider cancelling and find a backup (excluding everyone already involved). */
export function simulateCancellation(session, db, itemIndex = null, now = Date.now()) {
  const b = session.booking;
  if (!b) throw new Error('No active booking');
  if (session.stage === 'backup_pending') throw new Error('A backup decision is already pending');
  const idx = itemIndex ?? b.items.findIndex((i) => i.type !== 'labour' && !['cancelled', 'dropped'].includes(i.status));
  const fallback = idx >= 0 ? idx : b.items.findIndex((i) => !['cancelled', 'dropped'].includes(i.status));
  const item = b.items[fallback];
  if (!item) throw new Error('Nothing left to cancel');

  item.status = 'cancelled';
  b.events.push({ at: now, code: 'provider_cancelled', providerId: item.providerId });
  const exclude = b.items.map((i) => i.providerId).concat(session.excludedProviders || []);
  const ctx = contextFor(session.request, db, session.id);

  let backup = null;
  if (item.type === 'labour') {
    const lab = matchLabour(ctx, item.workers, b.items.some((i) => i.type === 'harvester'), exclude);
    backup = lab.items[0] ? { ...lab.items[0], workers: Math.min(item.workers, lab.items[0].workers) } : null;
  } else {
    backup = matchMachine(ctx, item.type, exclude).item;
  }
  const reply = T.cancelled(item, backup, session.lang);
  if (backup) {
    session.pendingBackup = { itemIndex: fallback, backup };
    session.stage = 'backup_pending';
  }
  say(session, reply, now);
  return reply;
}

// ---------------------------------------------------------------- main turn handler
function say(session, text, now = Date.now()) {
  session.transcript.push({ role: 'assistant', text, at: now });
  session.updatedAt = now;
  return text;
}

function proceedOrAsk(session, db, prefix = '') {
  const missing = nextMissing(session.request);
  if (missing) {
    session.stage = 'collecting';
    session.pendingField = missing;
    return prefix + T.ask(missing, session.lang);
  }
  session.stage = 'review';
  session.pendingField = null;
  return prefix + readbackText(session.request, db.villages, session.lang);
}

/**
 * Handle one farmer utterance (already transcribed by Wispr Flow, the browser,
 * or typed). Mutates and returns the session plus the reply to speak.
 */
export function handleMessage(session, text, db, now = Date.now()) {
  const clean = String(text ?? '').normalize('NFC').trim().slice(0, 500);
  if (!clean) return { session, reply: say(session, T.empty(session.lang), now) };
  session.transcript.push({ role: 'user', text: clean, at: now });

  const tokens = tokenize(clean);
  // Reply in whatever language the farmer just used (Wispr Flow / typing / mic).
  const detected = detectLanguage(clean, session.lang, tokens);
  if (detected !== session.lang) {
    session.lang = detected;
    session.langAutoSwitched = detected;
  }
  const lang = session.lang;

  if (isResetRequest(tokens)) {
    const fresh = createSession(lang);
    Object.assign(session, { ...fresh, id: session.id, transcript: [...session.transcript] });
    return { session, reply: say(session, T.welcome(lang), now) };
  }

  const ext = extract(clean, { villages: db.villages, pendingField: session.pendingField, currentCrop: session.request.crop, lang });

  switch (session.stage) {
    case 'start':
    case 'collecting':
    case 'review': {
      const wasStart = session.stage === 'start';
      const wasReview = session.stage === 'review';
      const changed = applyExtraction(session.request, ext);

      if (!ext.village && ext.villageUnknown) {
        // Any village works: outside the pilot area we use a simulated local network.
        const name = prettyPlace(ext.villageUnknown);
        const key = 'custom:' + ext.villageUnknown;
        if (session.request.village !== key) {
          session.request.village = key;
          session.request.placeName = name;
          changed.push('village');
        }
      }
      if (wasReview && !changed.length) {
        if (ext.yes && !ext.no) return { session, reply: say(session, goToPlan(session, db), now) };
        if (ext.no) return { session, reply: say(session, T.whatToChange(lang), now) };
        return { session, reply: say(session, T.reviewUnclear(lang), now) };
      }
      if (!changed.length && session.pendingField) {
        session.retries += 1;
        return { session, reply: say(session, T.retry(session.pendingField, lang), now) };
      }
      session.retries = 0;
      let prefix = '';
      if (wasStart) prefix = understoodText(session.request, lang);
      else if (wasReview) prefix = T.updated(lang);
      // a need added mid-way ("ट्रैक्टर भी"): say it was noted before the next question
      else if (changed.some((k) => ['machinery', 'labour', 'labourMentioned'].includes(k)) && !['resources', 'labour'].includes(session.pendingField)) prefix = understoodText(session.request, lang);
      return { session, reply: say(session, proceedOrAsk(session, db, prefix), now) };
    }

    case 'plan': {
      // "छोड़ो, बाद में देखेंगे": stop before anything is booked
      if (ABANDON_RE.test(clean) || (isCancelRequest(clean) && !ext.machineryAdd && !ext.labour)) {
        session.stage = 'start';
        session.plan = null;
        session.later = null;
        session.request = createSession(lang).request;
        return { session, reply: say(session, lang === 'en' ? 'All right, I have stopped this request. Nothing was booked. Just speak when you need help.' : 'ठीक है, यह अनुरोध रोक दिया। कोई बुकिंग नहीं हुई। जब ज़रूरत हो, बस बोलिए।', now) };
      }
      const changed = applyExtraction(session.request, ext);
      if (changed.length) {
        const missing = nextMissing(session.request);
        if (missing) return { session, reply: say(session, proceedOrAsk(session, db, T.updated(lang)), now) };
        return { session, reply: say(session, T.updated(lang) + goToPlan(session, db), now) };
      }
      if (ext.yes && !ext.no && session.plan?.feasible) {
        // check again just before booking: someone else may have taken a provider meanwhile
        const busy = db.busyFor ? db.busyFor(session.id) : new Set();
        const taken = session.plan.items.filter((i) => busy.has(i.providerId));
        if (taken.length) {
          session.plan = buildPlan(session.request, db, { sessionId: session.id });
          const names = [...new Set(taken.map((i) => i.name))].join(', ');
          return { session, reply: say(session, pick(TAKEN, lang)(names) + T.plan(session.plan, lang), now) };
        }
        session.booking = createBooking(session.plan, now);
        session.stage = 'booked';
        let text = T.booked(session.booking, lang);
        // the second need from the first sentence ("…और पीएम किसान की किस्त भी नहीं आई")
        if (session.later) {
          const extra = staticAnswer(session.later, lang);
          if (extra) text += ' ' + pick(LATER, lang) + extra;
          session.later = null;
        }
        return { session, reply: say(session, text, now) };
      }
      if (ext.no) {
        session.stage = 'review';
        return { session, reply: say(session, T.whatToChange(lang), now) };
      }
      return { session, reply: say(session, T.planUnclear(lang), now) };
    }

    case 'backup_pending': {
      const { itemIndex, backup } = session.pendingBackup;
      session.stage = 'booked';
      session.pendingBackup = null;
      if (ext.yes && !ext.no) {
        session.booking.items.splice(itemIndex + 1, 0, { ...backup, startedAt: now, status: 'requested', isBackup: true });
        session.booking.events.push({ at: now, code: 'backup_booked', providerId: backup.providerId });
        return { session, reply: say(session, T.backupAccepted(backup, lang), now) };
      }
      if (ext.no) {
        session.booking.items[itemIndex].status = 'dropped';
        session.excludedProviders = [...(session.excludedProviders || []), backup.providerId];
        return { session, reply: say(session, T.backupDeclined(lang), now) };
      }
      session.stage = 'backup_pending';
      session.pendingBackup = { itemIndex, backup };
      return { session, reply: say(session, T.backupUnclear(lang), now) };
    }

    case 'booked': {
      // cancel by voice, always with a confirmation first
      if (session.pendingCancel) {
        session.pendingCancel = false;
        // "हां, रद्द करो" is a yes (रद्द alone reads as a refusal elsewhere); a plain "नहीं" keeps it
        const keep = /(^|\s)(नहीं|नही|ना|no|nahi|nahin|mat|मत|रहने दो)(\s|$|[,.!।])/i.test(clean) && !ext.yes;
        if (!keep && (ext.yes || isCancelRequest(clean))) {
          const id = session.booking.id;
          for (const i of session.booking.items) {
            if (!['cancelled', 'dropped'].includes(i.status)) { i.status = 'cancelled'; i.cancelledBy = 'farmer'; }
          }
          session.booking.events.push({ at: now, code: 'farmer_cancelled' });
          session.booking.cancelledAt = now;
          session.stage = 'start';
          session.plan = null;
          session.request = createSession(lang).request;
          return { session, reply: say(session, pick(CANCEL_DONE, lang)(id), now) };
        }
        if (keep || ext.no) return { session, reply: say(session, pick(CANCEL_KEEP, lang), now) };
      }
      if (isCancelRequest(clean)) {
        session.pendingCancel = true;
        return { session, reply: say(session, pick(CANCEL_ASK, lang)(session.booking.id), now) };
      }
      if (isStatusRequest(tokens)) {
        return { session, reply: say(session, T.status(bookingView(session.booking, now), lang), now) };
      }
      return { session, reply: say(session, T.bookedHelp(lang), now) };
    }

    default:
      return { session, reply: say(session, T.welcome(lang), now) };
  }
}

/**
 * Fill details the farmer did not say from shared context (Kisan Mitra desk:
 * "everyone here is from Kanke, rain tomorrow"). Re-asks or reads back if anything
 * changed. Returns the list of fields filled.
 */
export function seedRequest(session, db, shared = {}, now = Date.now()) {
  if (!['start', 'collecting', 'review'].includes(session.stage)) return [];
  const req = session.request;
  const used = [];
  if (!req.village && shared.village) {
    Object.assign(req, { village: shared.village, placeName: shared.placeName ?? null, coords: shared.coords ?? null });
    used.push('village');
  }
  if (!req.deadline && shared.deadline) { req.deadline = shared.deadline; used.push('deadline'); }
  if (!req.emergency && shared.emergency) { req.emergency = shared.emergency; used.push('emergency'); }
  if (!used.length) return used;
  // replace the question just asked with one that knows the filled-in details
  if (session.transcript.at(-1)?.role === 'assistant') session.transcript.pop();
  say(session, proceedOrAsk(session, db, understoodText(req, session.lang)), now);
  return used;
}

function prettyPlace(raw) {
  return raw.split(' ').map((w) => (/^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}

/** Farmer shared GPS: snap to a pilot village if close, else use a simulated local network. */
export function setLocation(session, db, lat, lng, now = Date.now()) {
  const pilot = nearestPilotVillage(db.villages, lat, lng);
  session.request.village = pilot || `gps:${lat.toFixed(2)},${lng.toFixed(2)}`;
  session.request.coords = { lat: Number(lat.toFixed(4)), lng: Number(lng.toFixed(4)) };
  session.request.placeName = null;
  session.transcript.push({ role: 'user', text: '📍 GPS', at: now });
  if (['start', 'collecting', 'review'].includes(session.stage)) {
    const reply = proceedOrAsk(session, db, T.updated(session.lang));
    return { session, reply: say(session, reply, now) };
  }
  if (session.stage === 'plan') return { session, reply: say(session, T.updated(session.lang) + goToPlan(session, db), now) };
  return { session, reply: say(session, T.bookedHelp(session.lang), now) };
}

function goToPlan(session, db) {
  session.plan = buildPlan(session.request, db, { sessionId: session.id });
  session.stage = 'plan';
  session.pendingField = null;
  return whyLine(session.plan, session.lang) + T.plan(session.plan, session.lang);
}

/** One spoken sentence on why the main provider was chosen (Hindi and English; the cards show it in every case). */
export function whyLine(plan, lang) {
  const top = plan?.items?.find((i) => i.type !== 'labour') || plan?.items?.[0];
  if (!top?.why || !['hi', 'en'].includes(lang)) return '';
  const w = top.why;
  const en = lang === 'en';
  const r = [];
  if (w.onTime) r.push(en ? 'arrives in time' : 'समय पर पहुंचेंगे');
  if (w.nearest) r.push(en ? `nearest (${top.distanceKm} km)` : `सबसे नज़दीक (${top.distanceKm} km)`);
  if (w.cheapest && w.considered > 1) r.push(en ? `cheapest of ${w.considered}` : `${w.considered} में सबसे सस्ते`);
  if (w.online) r.push(en ? 'has the app open now' : 'अभी ऐप पर उपलब्ध');
  if (!r.length) return '';
  let s = en ? `I picked ${top.name}: ${r.join(', ')}. ` : `${top.name} को चुना: ${r.join(', ')}। `;
  if (w.busy) s += en ? `${w.busy} other ${w.busy === 1 ? 'is' : 'are'} busy on another farmer's job. ` : `${w.busy} और अभी दूसरे किसान के काम पर हैं। `;
  return s;
}
