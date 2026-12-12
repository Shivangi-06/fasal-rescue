import { SERVICES_CARD } from './welcome.js';
// Conversation manager: a small state machine that turns one spoken request
// into a confirmed (simulated) rescue booking.
//
// stages: start -> collecting -> review -> plan -> booked <-> backup_pending
import { randomUUID } from 'node:crypto';
import { extract, tokenize, isStatusRequest, isResetRequest } from './nlu.js';
import { T, readbackText, understoodText } from './i18n.js';
import { buildPlan, matchMachine, matchLabour, contextFor } from './matcher.js';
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
  const ctx = contextFor(session.request, db);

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
  const clean = String(text ?? '').trim().slice(0, 500);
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
  session.plan = buildPlan(session.request, db);
  session.stage = 'plan';
  session.pendingField = null;
  return T.plan(session.plan, session.lang);
}
