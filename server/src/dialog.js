// Conversation manager: a small state machine that turns one spoken request
// into a confirmed (simulated) rescue booking.
//
// stages: start -> collecting -> review -> plan -> booked <-> backup_pending
import { randomUUID } from 'node:crypto';
import { extract, normalize } from './nlu.js';
import { T, readbackText, understoodText } from './i18n.js';
import { buildPlan, matchMachine, matchLabour } from './matcher.js';

export const DEMO_SECONDS_PER_MINUTE = 1; // tracker runs 60x faster than real time
const MAX_DEMO_TRAVEL_SECONDS = 90;
const FIELD_ORDER = ['crop', 'resources', 'labour', 'village', 'farmSize', 'deadline'];

const RESET_WORDS = ['naya', 'new', 'reset', 'restart', 'shuru', 'नया', 'फिर से शुरू'].map(normalize);
const STATUS_WORDS = ['status', 'sthiti', 'kahan', 'kab', 'update', 'स्थिति', 'कहां', 'कब'].map(normalize);

export function emptyRequest() {
  return { crop: null, emergency: null, machinery: [], labour: null, labourMentioned: false, village: null, farmSize: null, deadline: null };
}

export function createSession(lang = 'hi') {
  const now = Date.now();
  return {
    id: randomUUID(),
    lang: lang === 'en' ? 'en' : 'hi',
    stage: 'start',
    request: emptyRequest(),
    pendingField: null,
    retries: 0,
    plan: null,
    booking: null,
    pendingBackup: null,
    transcript: [{ role: 'assistant', text: T.welcome(lang === 'en' ? 'en' : 'hi'), at: now }],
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
  const req = session.request;
  const ctx = { providers: db.providers, villages: db.villages, village: req.village, acres: req.farmSize?.acres ?? 1, deadlineHours: req.deadline?.hours ?? 24 };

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
  const lang = session.lang;
  const clean = String(text ?? '').trim().slice(0, 500);
  if (!clean) return { session, reply: say(session, T.empty(lang), now) };
  session.transcript.push({ role: 'user', text: clean, at: now });

  const n = normalize(clean);
  const tokens = n.split(' ');
  if (tokens.length <= 3 && RESET_WORDS.some((w) => n.includes(w))) {
    const fresh = createSession(lang);
    Object.assign(session, { ...fresh, id: session.id, transcript: [...session.transcript] });
    return { session, reply: say(session, T.welcome(lang), now) };
  }

  const ext = extract(clean, { villages: db.villages, pendingField: session.pendingField, currentCrop: session.request.crop });

  switch (session.stage) {
    case 'start':
    case 'collecting':
    case 'review': {
      const wasStart = session.stage === 'start';
      const wasReview = session.stage === 'review';
      const changed = applyExtraction(session.request, ext);

      if (!ext.village && ext.villageUnknown) {
        session.stage = 'collecting';
        session.pendingField = 'village';
        session.request.village = null;
        return { session, reply: say(session, T.unknownVillage(ext.villageUnknown, lang), now) };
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
      if (wasStart) prefix = understoodText(session.request, db.villages, lang);
      else if (wasReview) prefix = T.updated(lang);
      return { session, reply: say(session, proceedOrAsk(session, db, prefix), now) };
    }

    case 'plan': {
      const changed = applyExtraction(session.request, ext);
      if (changed.length) {
        const missing = nextMissing(session.request);
        if (missing) return { session, reply: say(session, proceedOrAsk(session, db, T.updated(lang)), now) };
        return { session, reply: say(session, T.updated(lang) + goToPlan(session, db), now) };
      }
      if (ext.yes && !ext.no && session.plan?.feasible) {
        session.booking = createBooking(session.plan, now);
        session.stage = 'booked';
        return { session, reply: say(session, T.booked(session.booking, lang), now) };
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
      if (STATUS_WORDS.some((w) => tokens.includes(w))) {
        return { session, reply: say(session, T.status(bookingView(session.booking, now), lang), now) };
      }
      return { session, reply: say(session, T.bookedHelp(lang), now) };
    }

    default:
      return { session, reply: say(session, T.welcome(lang), now) };
  }
}

function goToPlan(session, db) {
  session.plan = buildPlan(session.request, db);
  session.stage = 'plan';
  session.pendingField = null;
  return T.plan(session.plan, session.lang);
}
