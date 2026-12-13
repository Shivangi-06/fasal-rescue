// Fasal Rescue — local, key-free language understanding for 10 Indian languages
// (Hindi, English, Bengali, Marathi, Tamil, Telugu, Kannada, Gujarati, Punjabi, Odia)
// plus Roman Hindi / Hinglish. Keywords from every language pack are merged, so a
// farmer can mix languages in one sentence. No external API is called.
import { PACKS, LANG_CODES } from './lang/index.js';
import { normalize, isIndic } from './text.js';

export { normalize };

export const CROP_IDS = ['paddy', 'wheat', 'maize', 'potato', 'vegetables', 'mustard', 'pulses', 'ragi', 'cotton', 'sugarcane', 'soybean', 'groundnut'];
export const THREAT_IDS = ['rain', 'storm', 'hail', 'flood', 'pest', 'ready'];
export const MACHINE_IDS = ['harvester', 'reaper', 'tractor', 'thresher', 'transport'];
export const UNIT_FACTORS = { acre: 1, bigha: 0.625, decimal: 0.01, hectare: 2.47, guntha: 0.025, kanal: 0.125, cent: 0.01 };
const THREAT_PRIORITY = ['hail', 'storm', 'flood', 'pest', 'rain']; // most specific first
const HARVESTER_CROPS = ['paddy', 'wheat', 'ragi', 'maize', 'soybean'];
const DEADLINE_HOURS = { tonight: 8, dayafter: 48, today: 12, tomorrow: 24 }; // check order matters

// ---------------------------------------------------------------- keyword compilation
// A keyword is { text, exact }. "word=" in a pack means exact-match only.
function kw(raw) {
  const exact = raw.endsWith('=');
  return { text: normalize(exact ? raw.slice(0, -1) : raw), exact };
}
const uniqKw = (list) => {
  const seen = new Map();
  for (const k of list) if (k.text && !seen.has(k.text)) seen.set(k.text, k);
  return [...seen.values()];
};
const allPacks = LANG_CODES.map((c) => PACKS[c]);
const gather = (fn) => uniqKw(allPacks.flatMap((p) => (fn(p) || []).map(kw)));
const gatherById = (ids, lexKey, labelKey) =>
  Object.fromEntries(ids.map((id) => [id, gather((p) => [...(p.lex[lexKey]?.[id] || []), ...(labelKey && p.labels[labelKey]?.[id] ? [p.labels[labelKey][id]] : [])])]));

const LEX = {
  crops: gatherById(CROP_IDS, 'crops', 'crops'),
  threats: gatherById(THREAT_IDS, 'threats', null),
  machines: gatherById(MACHINE_IDS, 'machines', 'machines'),
  units: gatherById(Object.keys(UNIT_FACTORS), 'units', 'units'),
  deadlines: Object.fromEntries(Object.keys(DEADLINE_HOURS).map((id) => [id, gather((p) => [...(p.lex.deadlines?.[id] || []), p.labels.deadline?.[id]].filter(Boolean))])),
  genericMachine: gather((p) => p.lex.genericMachine),
  labour: gather((p) => [...p.lex.labour, p.labels.labourWord]),
  days: gather((p) => p.lex.days),
  hours: gather((p) => p.lex.hours),
  neg: gather((p) => p.lex.neg),
  only: gather((p) => p.lex.only),
  notFound: gather((p) => p.lex.notFound),
  villageMarkers: gather((p) => p.lex.villageMarkers),
  both: gather((p) => p.lex.both),
};
const SETS = {
  neg: new Set(LEX.neg.map((k) => k.text)),
  notFound: new Set(LEX.notFound.map((k) => k.text)),
  stop: new Set(allPacks.flatMap((p) => p.lex.stop).map(normalize)),
  yes: new Set(allPacks.flatMap((p) => p.lex.yes).map(normalize)),
  no: new Set(allPacks.flatMap((p) => p.lex.no).map(normalize)),
  status: new Set(allPacks.flatMap((p) => p.lex.status).map(normalize)),
  reset: new Set(allPacks.flatMap((p) => p.lex.reset).map(normalize)),
};
const YES_LOCAL = Object.fromEntries(LANG_CODES.map((c) => [c, new Set((PACKS[c].lex.yesLocal || []).map(normalize))]));
const CORRECTION_GLUE = new Set(['balki', 'बल्कि', 'but', 'par', 'पर'].map(normalize));
// Words that are negations in some languages but softeners/fillers elsewhere: never a plain "no".
const WEAK_NEG = new Set(['ना'].map(normalize));

// ---------------------------------------------------------------- numbers
const NUMBER_MAP = {};
for (const p of allPacks) for (const [w, v] of Object.entries(p.lex.numbers || {})) NUMBER_MAP[normalize(w)] = v;
const INDIC_NUMBER_WORDS = Object.keys(NUMBER_MAP).filter((w) => isIndic(w) && w.length >= 3).sort((a, b) => b.length - a.length);

export function parseNumber(token) {
  if (token == null || token === '') return null;
  if (/^\d+(\.\d+)?$/.test(token)) return Number(token);
  if (Object.prototype.hasOwnProperty.call(NUMBER_MAP, token)) return NUMBER_MAP[token];
  // agglutinated forms: "ऐदुगुरु"-style "ఐదుగురు", "পাঁচজন", "पांचों"
  if (isIndic(token)) {
    const w = INDIC_NUMBER_WORDS.find((x) => token.startsWith(x));
    if (w) return NUMBER_MAP[w];
  }
  return null;
}

// ---------------------------------------------------------------- matching helpers
function kwMatchesToken(k, tok) {
  if (tok === k.text) return true;
  if (k.exact) return false;
  const min = isIndic(k.text) ? 3 : 5;
  return k.text.length >= min && tok.startsWith(k.text);
}

/** Every [start, end] token span where any keyword (single or multi-word) occurs. */
function findKeyword(tokens, keywords) {
  const hits = [];
  for (const k of keywords) {
    const parts = k.text.split(' ');
    for (let i = 0; i + parts.length <= tokens.length; i++) {
      let ok = true;
      for (let j = 0; j < parts.length; j++) {
        const last = j === parts.length - 1;
        const tk = { text: parts[j], exact: last ? k.exact : true };
        if (!kwMatchesToken(tk, tokens[i + j])) { ok = false; break; }
      }
      if (ok) hits.push([i, i + parts.length - 1]);
    }
  }
  return hits.sort((a, b) => a[0] - b[0]);
}

const isNeg = (tok) => SETS.neg.has(tok);
const lastNegationIndex = (tokens) => tokens.reduce((acc, t, i) => (isNeg(t) ? i : acc), -1);
const anyMachineKw = (tok) => MACHINE_IDS.some((id) => findKeyword([tok], LEX.machines[id]).length);

// spoken fractions: "साढ़े चार" 4.5, "सवा दो" 2.25, "पौने तीन" 2.75, "two and a half" 2.5, "साडे तीन" / "সাড়ে তিন"
const PLUS_HALF = new Set(['साढे', 'साडे', 'সাডে', 'sadhe', 'saadhe', 'sade', 'saade'].map(normalize));
const PLUS_QUARTER = new Set(['सवा', 'sawa', 'sava', 'সোয়া'].map(normalize));
const MINUS_QUARTER = new Set(['पौने', 'paune', 'pone', 'পৌনে'].map(normalize));
export function combineFractions(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const next = parseNumber(tokens[i + 1]);
    if (next != null && next >= 1 && (PLUS_HALF.has(t) || PLUS_QUARTER.has(t) || MINUS_QUARTER.has(t))) {
      out.push(String(next + (PLUS_HALF.has(t) ? 0.5 : PLUS_QUARTER.has(t) ? 0.25 : -0.25)));
      i++;
      continue;
    }
    // "two and a half", "2 and half", "one and a quarter"
    const n = parseNumber(t);
    if (n != null && tokens[i + 1] === 'and') {
      const k = tokens[i + 2] === 'a' ? i + 3 : i + 2;
      if (tokens[k] === 'half') { out.push(String(n + 0.5)); i = k; continue; }
      if (tokens[k] === 'quarter') { out.push(String(n + 0.25)); i = k; continue; }
    }
    out.push(t);
  }
  return out;
}

/**
 * "paanch nahi saat mazdoor" -> "saat mazdoor"; "5 nahi balki 7" -> "7"; "ఐదు కాదు ఏడుగురు" -> "ఏడుగురు".
 */
export function resolveNumberCorrections(tokens) {
  const out = [...tokens];
  for (let i = 0; i < out.length; i++) {
    if (!isNeg(out[i])) continue;
    let j = i + 1;
    if (CORRECTION_GLUE.has(out[j])) j++;
    const before = parseNumber(out[i - 1]);
    const after = parseNumber(out[j]);
    if (before != null && after != null) {
      out.splice(i - 1, j - (i - 1));
      i = Math.max(-1, i - 2);
    } else if (out[i] === 'not' && parseNumber(out[i + 1]) != null && parseNumber(out[i + 2]) != null) {
      out.splice(i, 2);
      i--;
    }
  }
  return out;
}

function numberNear(tokens, idx, before = 3, after = 2) {
  for (let k = idx - 1; k >= Math.max(0, idx - before); k--) {
    const n = parseNumber(tokens[k]);
    if (n != null) return n;
    if (isNeg(tokens[k])) break;
  }
  for (let k = idx + 1; k <= Math.min(tokens.length - 1, idx + after); k++) {
    const n = parseNumber(tokens[k]);
    if (n != null) return n;
  }
  return null;
}

/** Is the keyword at [s,e] negated as a requirement ("tractor nahi chahiye", "no tractor", "டிராக்டர் வேண்டாம்")? */
function isNegatedRequirement(tokens, [s, e]) {
  const prev = tokens[s - 1];
  if (prev && isNeg(prev) && !WEAK_NEG.has(prev) && ['no', 'bina', 'बिना', 'without'].map(normalize).includes(prev)) return true;
  for (let k = e + 1; k <= Math.min(tokens.length - 1, e + 3); k++) {
    const t = tokens[k];
    if (SETS.notFound.has(t)) return false; // "machine nahi mil rahi", "యంత్రం దొరకడం లేదు"
    if (parseNumber(t) != null) return false; // "mazdoor 5 nahi 7"
    if (isNeg(t)) {
      const nxt = tokens[k + 1];
      if (nxt && (SETS.notFound.has(nxt) || parseNumber(nxt) != null)) return false;
      return true;
    }
    if (anyMachineKw(t) || findKeyword([t], LEX.labour).length) return false; // next item started
  }
  return false;
}

function pickById(tokens, dict, { preferLast = false } = {}) {
  const neg = lastNegationIndex(tokens);
  const found = [];
  for (const [id, kws] of Object.entries(dict)) for (const hit of findKeyword(tokens, kws)) found.push({ id, at: hit[0] });
  if (!found.length) return null;
  found.sort((a, b) => a.at - b.at);
  const afterNeg = found.filter((f) => f.at > neg);
  const pool = neg >= 0 && afterNeg.length && afterNeg.length < found.length ? afterNeg : found;
  return (preferLast ? pool[pool.length - 1] : pool[0]).id;
}

// ---------------------------------------------------------------- villages / places
const DOMAIN = () => [...Object.values(LEX.crops), ...Object.values(LEX.machines), ...Object.values(LEX.units), ...Object.values(LEX.threats), ...Object.values(LEX.deadlines), LEX.labour, LEX.genericMachine].flat();
// a village answers to its aliases and to its name in every language's own script
const NAME_LANGS = ['en', 'hi', 'bn', 'mr', 'ta', 'te', 'kn', 'gu', 'pa', 'or'];
const namesCache = new WeakMap();
function villageNames(v) {
  if (!namesCache.has(v)) namesCache.set(v, [...new Set([...(v.aliases || []), ...NAME_LANGS.map((l) => v[l]).filter(Boolean).map((x) => x.normalize('NFC').toLowerCase())])]);
  return namesCache.get(v);
}

let domainCache = null;
function isDomainWord(t) {
  domainCache ||= DOMAIN();
  return findKeyword([t], domainCache).length > 0;
}
// districts and towns outside the 5 pilot villages, so "गुमला में" is understood as a place
const OTHER_PLACES = new Map([
  ['gumla', 'गुमला'], ['गुमला', 'गुमला'], ['lohardaga', 'लोहरदगा'], ['लोहरदगा', 'लोहरदगा'], ['khunti', 'खूंटी'], ['खूंटी', 'खूंटी'], ['खुंटी', 'खूंटी'],
  ['hazaribagh', 'हजारीबाग'], ['हजारीबाग', 'हजारीबाग'], ['ramgarh', 'रामगढ़'], ['रामगढ', 'रामगढ़'], ['bokaro', 'बोकारो'], ['बोकारो', 'बोकारो'],
  ['dhanbad', 'धनबाद'], ['धनबाद', 'धनबाद'], ['palamu', 'पलामू'], ['पलामू', 'पलामू'], ['simdega', 'सिमडेगा'], ['सिमडेगा', 'सिमडेगा'],
  ['latehar', 'लातेहार'], ['लातेहार', 'लातेहार'], ['chatra', 'चतरा'], ['चतरा', 'चतरा'], ['giridih', 'गिरिडीह'], ['गिरिडीह', 'गिरिडीह'],
  ['dumka', 'दुमका'], ['दुमका', 'दुमका'], ['deoghar', 'देवघर'], ['देवघर', 'देवघर'], ['jamshedpur', 'जमशेदपुर'], ['जमशेदपुर', 'जमशेदपुर'],
  ['chaibasa', 'चाईबासा'], ['चाईबासा', 'चाईबासा'], ['koderma', 'कोडरमा'], ['कोडरमा', 'कोडरमा'], ['garhwa', 'गढ़वा'], ['गढवा', 'गढ़वा'],
  ['pakur', 'पाकुड़'], ['sahibganj', 'साहिबगंज'], ['godda', 'गोड्डा'], ['jamtara', 'जामताड़ा'], ['saraikela', 'सरायकेला'],
].map(([k, v]) => [normalize(k), v]));
const PLACE_POST = new Set(['में', 'मे', 'mein', 'mei', 'mai'].map(normalize));
const NOT_PLACE = new Set(['खेत', 'खेतों', 'khet', 'घर', 'ghar', 'मंडी', 'mandi', 'बाजार', 'बाज़ार', 'bazar', 'bazaar', 'रात', 'raat', 'दिन', 'दिनों', 'din', 'हफ्ते', 'हफ़्ते', 'hafte',
  'महीने', 'mahine', 'साल', 'saal', 'घंटे', 'घंटों', 'ghante', 'मिनट', 'minute', 'समय', 'samay', 'time', 'सुबह', 'subah', 'शाम', 'shaam', 'दोपहर', 'बारिश', 'barish', 'baarish',
  'पानी', 'pani', 'फसल', 'fasal', 'मेरे', 'mere', 'मेरा', 'हमारे', 'hamare', 'हमारा', 'यहां', 'yahan', 'वहां', 'wahan', 'इलाके', 'इलाका', 'ilake', 'एकड़', 'acre', 'बीघा', 'bigha',
  'खाते', 'खाता', 'khate', 'khata', 'बैंक', 'bank', 'फोन', 'फ़ोन', 'phone', 'ऐप', 'app', 'धूप', 'गर्मी', 'ठंड', 'साथ', 'बीच', 'beech', 'अंदर', 'andar', 'जल्दी', 'jaldi', 'मौसम', 'mausam',
  'गोदाम', 'godam', 'स्कूल', 'school', 'अस्पताल', 'hospital', 'दुकान', 'dukan', 'कुछ', 'kuch', 'सब', 'पूरे', 'आधे', 'लाइन', 'मैसेज', 'message', 'फॉर्म', 'फ़ॉर्म', 'form', 'आवेदन',
  'योजना', 'yojana', 'बीमा', 'bima', 'लोन', 'loan', 'कर्ज', 'कर्ज़', 'पैसे', 'paise', 'रुपये', 'rupaye', 'किस्त', 'kist', 'हिंदी', 'hindi', 'अंग्रेजी', 'अंग्रेज़ी', 'english', 'भाषा',
  'पेट', 'सिर', 'आंख', 'हाथ', 'पैर', 'शरीर', 'जमीन', 'ज़मीन', 'zameen', 'मिट्टी', 'mitti', 'पत्तों', 'पत्ते', 'जड़', 'बोरी', 'ट्रॉली', 'गाड़ी', 'gaadi', 'ऑनलाइन', 'online',
].map(normalize));
export function detectVillage(tokens, villages, { pendingField } = {}) {
  const found = [];
  for (const v of villages) for (const hit of findKeyword(tokens, villageNames(v).map(kw))) found.push({ id: v.id, at: hit[0] });
  if (found.length) {
    const neg = lastNegationIndex(tokens);
    found.sort((a, b) => a.at - b.at);
    const after = found.filter((f) => f.at > neg);
    return { village: (neg >= 0 && after.length ? after : found).at(-1).id };
  }
  const usable = (t) => t && !SETS.stop.has(t) && parseNumber(t) == null && !isNeg(t) && !SETS.yes.has(t) && !SETS.no.has(t)
    && !findKeyword([t], LEX.villageMarkers).length && !isDomainWord(t);
  // a known place outside the pilot area ("गुमला में"): keep its name, it gets the simulated local network
  for (const t of tokens) { const p = OTHER_PLACES.get(t); if (p) return { villageUnknown: p }; }
  for (const [s, e] of findKeyword(tokens, LEX.villageMarkers)) {
    const cands = [tokens[e + 1], tokens[s - 1]].filter(usable);
    if (cands.length) return { villageUnknown: cands[0] };
  }
  // any place in India said as "<place> में / mein" ("2 एकड़ गेहूं रामपुर में", "Nashik mein"); common
  // non-places ("खेत में", "दो दिन में", "बैंक में") are skipped. The read-back lets the farmer correct it.
  for (let i = 1; i < tokens.length; i += 1) {
    if (!PLACE_POST.has(tokens[i])) continue;
    const c = tokens[i - 1];
    if (usable(c) && c.length >= 3 && !NOT_PLACE.has(c) && !/\d/.test(c)) return { villageUnknown: c };
  }
  if (pendingField === 'village') {
    const words = tokens.filter(usable);
    if (words.length >= 1 && words.length <= 3 && words.length === tokens.filter((t) => !SETS.stop.has(t) && !findKeyword([t], LEX.villageMarkers).length).length) {
      return { villageUnknown: words.join(' ') };
    }
  }
  return {};
}

// ---------------------------------------------------------------- public API
export function tokenize(text) {
  const n = normalize(text);
  return n ? n.split(' ') : [];
}

export const isStatusRequest = (tokens) => tokens.some((t) => SETS.status.has(t));
export const isResetRequest = (tokens) => tokens.length <= 3 && tokens.some((t) => SETS.reset.has(t));

/**
 * Extract structured emergency details from one utterance.
 * @param {string} text raw text (any supported script)
 * @param {{villages:Array, pendingField?:string, currentCrop?:string, lang?:string}} ctx
 */
export function extract(text, ctx = {}) {
  const villages = ctx.villages || [];
  const pendingField = ctx.pendingField || null;
  const tokens = resolveNumberCorrections(combineFractions(tokenize(text)));
  const result = {};

  const crop = pickById(tokens, LEX.crops);
  if (crop) result.crop = crop;

  const threats = THREAT_IDS.filter((id) => findKeyword(tokens, LEX.threats[id]).length);
  const threat = THREAT_PRIORITY.find((t) => threats.includes(t));
  if (threat) result.emergency = threat;
  else if (threats.includes('ready')) result.emergency = 'ready';

  // machinery: additions and removals
  const add = new Set();
  const remove = new Set();
  for (const id of MACHINE_IDS) {
    for (const hit of findKeyword(tokens, LEX.machines[id])) (isNegatedRequirement(tokens, hit) ? remove : add).add(id);
  }
  const generic = findKeyword(tokens, LEX.genericMachine);
  if (generic.length && !add.size && !remove.size) {
    const cropCtx = result.crop || ctx.currentCrop;
    const target = !cropCtx || HARVESTER_CROPS.includes(cropCtx) ? 'harvester' : 'tractor';
    if (generic.some((h) => isNegatedRequirement(tokens, h))) result.removeAllMachines = true;
    else add.add(target);
  }
  for (const r of remove) add.delete(r);
  if (add.size) result.machineryAdd = [...add];
  if (remove.size) result.machineryRemove = [...remove];

  // labour
  const labourHits = findKeyword(tokens, LEX.labour);
  if (labourHits.length) {
    if (labourHits.some((h) => isNegatedRequirement(tokens, h))) result.labour = 0;
    else {
      let n = null;
      for (const h of labourHits) { n = numberNear(tokens, h[0]); if (n != null) break; }
      if (n != null && n >= 1 && n <= 200) result.labour = Math.round(n);
      else result.labourMentioned = true;
    }
  }

  // "sirf mazdoor" / "only machine" / "கூலி மட்டும்" (postpositional languages put "only" after)
  tokens.forEach((t, i) => {
    if (!findKeyword([t], LEX.only).length) return;
    const near = [...tokens.slice(Math.max(0, i - 3), i), ...tokens.slice(i + 1, i + 4)];
    const machineNear = findKeyword(near, LEX.genericMachine).length || near.some(anyMachineKw);
    if (findKeyword(near, LEX.labour).length && !machineNear) result.removeAllMachines = true;
    else if (machineNear && !findKeyword(near, LEX.labour).length) result.labour = 0;
  });

  // farm size
  outer: for (const [unit, kws] of Object.entries(LEX.units)) {
    for (const h of findKeyword(tokens, kws)) {
      const n = numberNear(tokens, h[0], 3, 0);
      if (n != null && n > 0) {
        result.farmSize = { value: n, unit, acres: round2(n * UNIT_FACTORS[unit]) };
        break outer;
      }
    }
  }

  // deadline
  let dl = null;
  for (const [id, hours] of Object.entries(DEADLINE_HOURS)) {
    if (findKeyword(tokens, LEX.deadlines[id]).length) { dl = { id, hours }; break; }
  }
  for (const h of findKeyword(tokens, LEX.days)) {
    const n = numberNear(tokens, h[0], 2, 0);
    if (n) { dl = { id: 'days', hours: n * 24, value: n }; break; }
  }
  for (const h of findKeyword(tokens, LEX.hours)) {
    const n = numberNear(tokens, h[0], 2, 0);
    if (n) { dl = { id: 'hours', hours: n, value: n }; break; }
  }
  if (dl) result.deadline = dl;

  Object.assign(result, detectVillage(tokens, villages, { pendingField }));

  // bare answers to the question just asked
  const bareNumber = tokens.length <= 3 ? tokens.map(parseNumber).find((x) => x != null) : null;
  if (bareNumber != null) {
    if (pendingField === 'farmSize' && !result.farmSize) result.farmSize = { value: bareNumber, unit: 'acre', acres: round2(bareNumber), assumedUnit: true };
    if (pendingField === 'labour' && result.labour == null && Number.isInteger(bareNumber)) result.labour = bareNumber;
  }
  if (pendingField === 'resources' && result.labour == null && !result.machineryAdd && findKeyword(tokens, LEX.both).length) {
    result.machineryAdd = ['harvester'];
    result.labourMentioned = true;
  }

  const local = YES_LOCAL[ctx.lang] || new Set();
  result.yes = tokens.some((t) => SETS.yes.has(t) || local.has(t));
  result.no = tokens.some((t) => SETS.no.has(t));
  return result;
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------- shared helpers for other modules
/** Compile raw keywords (any script, "word=" = exact) for hasKeyword(). */
export const compileKeywords = (list) => uniqKw(list.map(kw));
/** Index of the first token span matching any compiled keyword, or -1. */
export function keywordIndex(tokens, compiled) {
  const hits = findKeyword(tokens, compiled);
  return hits.length ? hits[0][0] : -1;
}
/** Threat keywords for pests (re-used by the help desk's crop-disease topic). */
export const PEST_KEYWORDS = LEX.threats.pest;
export const DEADLINE_KEYWORDS = Object.values(LEX.deadlines).flat();
export const isStopWord = (t) => SETS.stop.has(t);
export const RAIN_KEYWORDS = [...LEX.threats.rain, ...LEX.threats.storm, ...LEX.threats.hail];
