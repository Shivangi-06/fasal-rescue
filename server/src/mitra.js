// Kisan Mitra desk: one helper dictates many farmers' requests in one go
// (with Wispr Flow), and we split the dictation into one rescue per farmer.
//
//   "Sab Kanke ke hain, kal baarish hai. Ramesh ji, teen acre dhaan, harvester.
//    Sunita devi, do acre gehun, chaar mazdoor. Mohan ji, paanch acre, trolley."
//
// Shared details said before the first farmer (village, deadline, weather) apply
// to everyone; a farmer with no village of their own takes the previous farmer's.
import { extract } from './nlu.js';
import { createSession, handleMessage, seedRequest, nextMissing, bookingView } from './dialog.js';

export const MAX_FARMERS = 12;
const HONORIFIC = '(?:ji|jee|जी|bhai|bhaiya|भाई|भैया|didi|दीदी|devi|देवी|kaka|काका|chacha|चाचा|sahab|saheb|साहब|बाबू|babu)';
const NAME_RE = new RegExp(`([\\p{L}\\p{M}]{2,})\\s+${HONORIFIC}(?=[\\s,.:;!?।\\-–)]|$)`, 'giu');
const NEXT_RE = /(?:next|agla|agle|अगला|अगले|dusra|doosra|दूसरा|दूसरे|teesra|tisra|तीसरा|तीसरे|chautha|चौथा|चौथे)\s+(?:farmer|kisan|किसान)/giu;
const LIST_RE = /(?:^|\n)\s*(?:\d{1,2}[.)]|[-•*])\s+/g;
// words that come before "ji" but are not names: "haan ji", "theek hai ji", "aap ji"
const NOT_NAMES = new Set(['haan', 'han', 'ha', 'haa', 'हां', 'हाँ', 'हा', 'ji', 'जी', 'aap', 'आप', 'nahi', 'nahin', 'नहीं', 'theek', 'thik', 'ठीक', 'hai', 'है', 'accha', 'acha', 'अच्छा', 'namaste', 'नमस्ते', 'sir', 'guru', 'pita', 'mata', 'bade', 'बड़े', 'chhote', 'छोटे', 'mere', 'मेरे', 'unke', 'उनके', 'kisan', 'किसान', 'farmer']);

const pretty = (w) => (/^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w);
const cleanPiece = (s) => s
  .replace(/\n\s*(?:\d{1,2}[.)]|[-•*])\s*$/, '') // the next list marker
  .replace(/^\s*\d{1,2}[.)]\s*/, '')
  .replace(/^[\s,.:;!?।\-–•*)]+|[\s,;\-–]+$/g, '')
  .trim();
// "Ramesh, 3 acre paddy" -> Ramesh (a leading word that is not a crop, number or place)
function leadingName(text, ctx) {
  const m = /^([\p{L}\p{M}]{2,})\s*[,:–-]/u.exec(text);
  if (!m || NOT_NAMES.has(m[1].toLowerCase())) return null;
  const ext = extract(m[1], ctx);
  return hasCore(ext) || ext.village || ext.villageUnknown || ext.deadline || ext.emergency || ext.yes || ext.no ? null : pretty(m[1]);
}
const hasCore = (ext) => !!(ext.crop || ext.farmSize || ext.machineryAdd?.length || ext.labour > 0 || ext.labourMentioned);

/** Split a dictation into { preamble, farmers: [{ name, text }] }. */
export function splitDictation(text, ctx = {}) {
  const src = String(text ?? '').slice(0, 4000);
  const cuts = new Map(); // index in src -> farmer name (or null)
  for (const m of src.matchAll(NAME_RE)) {
    if (NOT_NAMES.has(m[1].toLowerCase())) continue;
    cuts.set(m.index, pretty(m[1]));
  }
  for (const m of src.matchAll(NEXT_RE)) {
    // "agla kisan, Mohan ji" -> one cut at "agla kisan", keeping Mohan's name
    const end = m.index + m[0].length + 25;
    const named = [...cuts.keys()].find((i) => i > m.index && i <= end);
    if (named != null) {
      cuts.set(m.index, cuts.get(named));
      cuts.delete(named);
    } else cuts.set(m.index, null);
  }
  for (const m of src.matchAll(LIST_RE)) {
    const i = m.index + m[0].length;
    if (![...cuts.keys()].some((c) => Math.abs(c - i) <= 25)) cuts.set(i, null);
  }

  if (!cuts.size) return { preamble: '', farmers: groupBySentence(src, ctx) };

  const at = [...cuts.keys()].sort((a, b) => a - b);
  const farmers = at.map((start, k) => {
    const text = cleanPiece(src.slice(start, at[k + 1] ?? src.length));
    return { name: cuts.get(start) || leadingName(text, ctx), text };
  }).filter((f) => f.text && (f.name || hasCore(extract(f.text, ctx))));
  return { preamble: cleanPiece(src.slice(0, at[0])), farmers: farmers.slice(0, MAX_FARMERS) };
}

/** No names or markers: start a new farmer whenever a sentence brings a second crop or field size. */
function groupBySentence(src, ctx) {
  const sentences = src.replace(/(\d)\.(\d)/g, '$1\u0000$2').split(/[\n.!?।;]+/).map((s) => cleanPiece(s.replace(/\u0000/g, '.'))).filter(Boolean);
  const groups = [];
  let cur = null;
  for (const s of sentences) {
    const ext = extract(s, ctx);
    const core = !!(ext.crop || ext.farmSize);
    if (!cur || (core && cur.core)) {
      cur = { name: null, parts: [], core: false };
      groups.push(cur);
    }
    cur.parts.push(s);
    cur.core = cur.core || core;
  }
  const keep = groups.length <= 1 ? groups : groups.filter((g) => g.core);
  return keep.map((g) => {
    const text = g.parts.join('. ');
    return { name: leadingName(text, ctx), text };
  }).slice(0, MAX_FARMERS);
}

const INHERITED = ['village', 'placeName', 'coords', 'deadline', 'emergency'];
const pickShared = (req) => (req ? Object.fromEntries(INHERITED.map((k) => [k, req[k]])) : {});

/** Turn one dictation into rescue sessions, one per farmer. */
export function createMitraSessions(text, lang, db) {
  const ctx = { villages: db.villages, lang };
  const { preamble, farmers } = splitDictation(text, ctx);
  let shared = {};
  if (preamble) {
    const tmp = createSession(lang);
    handleMessage(tmp, preamble, db);
    shared = pickShared(tmp.request);
  }
  const sessions = [];
  let prev = null;
  farmers.forEach((f, i) => {
    const s = createSession(lang);
    s.source = 'mitra';
    s.farmerName = f.name || null;
    s.farmerNo = i + 1;
    handleMessage(s, f.text, db);
    const fallback = { ...pickShared(prev), ...Object.fromEntries(Object.entries(shared).filter(([, v]) => v != null)) };
    s.inherited = seedRequest(s, db, fallback);
    sessions.push(s);
    prev = s.request;
  });
  return { preamble, sessions };
}

/** Compact view of one farmer's rescue for the desk. */
export function mitraCard(s) {
  const last = [...s.transcript].reverse().find((m) => m.role === 'assistant');
  const booking = bookingView(s.booking);
  return {
    id: s.id,
    name: s.farmerName,
    no: s.farmerNo,
    lang: s.lang,
    said: s.transcript.find((m) => m.role === 'user')?.text ?? '',
    stage: s.stage,
    request: s.request,
    missing: ['start', 'collecting'].includes(s.stage) ? nextMissing(s.request) : null,
    inherited: s.inherited || [],
    reply: last?.text ?? '',
    plan: s.plan ? { feasible: s.plan.feasible, totalCost: s.plan.totalCost, allArrivedMinutes: s.plan.allArrivedMinutes, items: s.plan.items.map((i) => ({ name: i.name, type: i.type, cost: i.cost, etaMinutes: i.etaMinutes })) } : null,
    booking: booking ? { id: booking.id, items: booking.items.map((i) => ({ name: i.name, type: i.type, status: i.status, live: !!i.live, progress: i.progress })) } : null,
  };
}

/** Confirm one farmer's rescue: review -> plan -> booked, as the farmer would by saying "haan". */
export function confirmMitra(s, db) {
  for (let step = 0; step < 2 && ['review', 'plan'].includes(s.stage); step++) {
    if (s.stage === 'plan' && !s.plan?.feasible) break;
    handleMessage(s, s.lang === 'en' ? 'yes' : 'हां', db);
  }
  return s;
}
