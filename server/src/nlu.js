// Fasal Rescue — local, key-free language understanding for Hindi (Devanagari),
// Roman Hindi / Hinglish and English farmer requests.
// No external API is called: everything here is rule-based and deterministic,
// so the core flow works offline and without secret keys.

const DEV_DIGITS = '०१२३४५६७८९';

/** Lower-case, unify Devanagari variants, strip punctuation. */
export function normalize(text) {
  let t = String(text ?? '').normalize('NFD');
  t = t.replace(/़/g, ''); // nukta: ड़ -> ड, ज़ -> ज
  t = t.replace(/ँ/g, 'ं'); // chandrabindu -> anusvara: पाँच -> पांच
  t = t.normalize('NFC').toLowerCase();
  t = t.replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d)));
  t = t.replace(/(\d)\s*-\s*(\d)/g, '$1 $2'); // "5-6" -> "5 6"
  t = t.replace(/(?<!\d)\.|\.(?!\d)/g, ' '); // keep decimals like 2.5
  t = t.replace(/[।॥,!?;:"'“”‘’()[\]{}…/\\-]/g, ' ');
  t = t.replace(/(\d)([a-zऀ-ॿ])/g, '$1 $2'); // "5mazdoor" -> "5 mazdoor"
  return t.replace(/\s+/g, ' ').trim();
}

const norm = (list) => list.map(normalize);

// ---------------------------------------------------------------- numbers
const NUMBER_WORDS = {
  ek: 1, ik: 1, one: 1, एक: 1,
  do: 2, two: 2, दो: 2,
  teen: 3, tin: 3, three: 3, तीन: 3,
  char: 4, chaar: 4, chār: 4, four: 4, चार: 4,
  paanch: 5, panch: 5, paach: 5, pach: 5, panj: 5, five: 5, पांच: 5, पाच: 5,
  chhe: 6, chhah: 6, chah: 6, chhai: 6, che: 6, chha: 6, six: 6, छह: 6, छः: 6, छे: 6, छ: 6,
  saat: 7, sat: 7, seven: 7, सात: 7,
  aath: 8, ath: 8, aat: 8, eight: 8, आठ: 8,
  nau: 9, nao: 9, nine: 9, नौ: 9,
  das: 10, dus: 10, ten: 10, दस: 10,
  gyarah: 11, eleven: 11, ग्यारह: 11,
  barah: 12, baarah: 12, twelve: 12, बारह: 12,
  terah: 13, तेरह: 13, chaudah: 14, चौदह: 14,
  pandrah: 15, fifteen: 15, पंद्रह: 15, पन्द्रह: 15,
  solah: 16, सोलह: 16, bees: 20, bis: 20, twenty: 20, बीस: 20,
  pachees: 25, pachis: 25, पच्चीस: 25, tees: 30, thirty: 30, तीस: 30,
  aadha: 0.5, adha: 0.5, half: 0.5, आधा: 0.5,
  dedh: 1.5, derh: 1.5, डेढ: 1.5,
  dhai: 2.5, dhaai: 2.5, ढाई: 2.5,
};
const NUMBER_MAP = Object.fromEntries(Object.entries(NUMBER_WORDS).map(([k, v]) => [normalize(k), v]));

export function parseNumber(token) {
  if (token == null) return null;
  if (/^\d+(\.\d+)?$/.test(token)) return Number(token);
  return Object.prototype.hasOwnProperty.call(NUMBER_MAP, token) ? NUMBER_MAP[token] : null;
}

// ---------------------------------------------------------------- lexicon
const NEGATIONS = norm(['nahi', 'nahin', 'nai', 'nhi', 'not', 'no', 'नहीं', 'नही', 'ना', 'mat', 'मत', 'bina', 'बिना']);
const NOT_FOUND_WORDS = norm(['mil', 'mila', 'mili', 'milta', 'milti', 'milega', 'available', 'aa', 'aaya', 'aayi', 'मिल', 'मिला', 'मिली', 'मिलती', 'मिलता', 'आ', 'hai', 'है', 'ho', 'हो']);
const ONLY_WORDS = norm(['sirf', 'only', 'keval', 'kewal', 'bas', 'सिर्फ', 'केवल', 'बस']);

export const CROPS = {
  paddy: { en: 'Paddy', hi: 'धान', kw: ['dhan', 'dhaan', 'paddy', 'rice', 'chawal', 'chaawal', 'धान', 'चावल'] },
  wheat: { en: 'Wheat', hi: 'गेहूं', kw: ['gehun', 'gehu', 'gehoon', 'gehoo', 'wheat', 'गेहूं', 'गेहू', 'गेंहू'] },
  maize: { en: 'Maize', hi: 'मक्का', kw: ['makka', 'makai', 'maize', 'corn', 'मक्का', 'मकई'] },
  potato: { en: 'Potato', hi: 'आलू', kw: ['aloo', 'alu', 'potato', 'potatoes', 'आलू'] },
  vegetables: { en: 'Vegetables', hi: 'सब्जी', kw: ['sabzi', 'sabji', 'sabziyan', 'vegetable', 'vegetables', 'tamatar', 'tomato', 'tomatoes', 'सब्जी', 'सब्जियां', 'टमाटर'] },
  mustard: { en: 'Mustard', hi: 'सरसों', kw: ['sarson', 'sarso', 'mustard', 'सरसों', 'सरसो'] },
  pulses: { en: 'Pulses', hi: 'दाल', kw: ['dal', 'daal', 'arhar', 'pulses', 'दाल', 'अरहर'] },
  ragi: { en: 'Ragi (Marua)', hi: 'मड़ुआ', kw: ['marua', 'madua', 'ragi', 'मडुआ', 'मरुआ'] },
};

export const EMERGENCIES = {
  rain: { en: 'Heavy rain expected', hi: 'भारी बारिश का खतरा', kw: ['baarish', 'barish', 'barsaat', 'barsat', 'baarsh', 'rain', 'raining', 'rainfall', 'rains', 'बारिश', 'बरसात', 'वर्षा', 'बारीश'] },
  storm: { en: 'Storm expected', hi: 'तूफान/आंधी का खतरा', kw: ['toofan', 'tufan', 'toofaan', 'aandhi', 'andhi', 'storm', 'cyclone', 'तूफान', 'तुफान', 'आंधी', 'चक्रवात'] },
  hail: { en: 'Hailstorm expected', hi: 'ओले गिरने का खतरा', kw: ['ole', 'ola', 'hail', 'hailstorm', 'ओले', 'ओला'] },
  flood: { en: 'Flooding risk', hi: 'बाढ़ का खतरा', kw: ['baadh', 'badh', 'flood', 'flooding', 'बाढ'] },
  pest: { en: 'Pest attack', hi: 'कीट का हमला', kw: ['keeda', 'kida', 'keede', 'kide', 'pest', 'pests', 'insects', 'कीडे', 'कीडा', 'कीट'] },
  ready: { en: 'Crop ready, harvest is urgent', hi: 'फसल तैयार, कटाई ज़रूरी', kw: ['taiyaar', 'taiyar', 'tayyar', 'tayar', 'ready', 'pak', 'paki', 'पकी', 'पक', 'तैयार'] },
};

export const MACHINES = {
  harvester: { en: 'Combine harvester', hi: 'हार्वेस्टर', kw: ['harvester', 'harvesting', 'harvestor', 'combine', 'हार्वेस्टर', 'हार्वेस्टिंग', 'कंबाइन', 'कम्बाइन', 'katai machine', 'कटाई मशीन'] },
  reaper: { en: 'Reaper', hi: 'रीपर', kw: ['reaper', 'reeper', 'रीपर'] },
  tractor: { en: 'Tractor', hi: 'ट्रैक्टर', kw: ['tractor', 'tractors', 'tactor', 'tektar', 'ट्रैक्टर', 'ट्रेक्टर', 'टैक्टर'] },
  thresher: { en: 'Thresher', hi: 'थ्रेशर', kw: ['thresher', 'threshing', 'dauni', 'dawni', 'थ्रेशर', 'थ्रेसर', 'दौनी'] },
  transport: { en: 'Transport to mandi', hi: 'मंडी तक ढुलाई', kw: ['trolley', 'trolly', 'trali', 'truck', 'tempo', 'pickup', 'gaadi', 'gadi', 'transport', 'mandi', 'ट्रॉली', 'ट्राली', 'ट्रक', 'गाडी', 'टेम्पो', 'मंडी'] },
};
const GENERIC_MACHINE = norm(['machine', 'machines', 'mashin', 'masheen', 'मशीन', 'मशीनें']);

const LABOUR_KW = norm(['mazdoor', 'mazdur', 'majdoor', 'majdur', 'mazdooron', 'labour', 'labor', 'labours', 'labourers', 'laborers', 'labourer', 'worker', 'workers', 'aadmi', 'admi', 'log', 'logon', 'shramik', 'मजदूर', 'मजदुर', 'मजदूरों', 'लेबर', 'आदमी', 'लोग', 'श्रमिक', 'कामगार']);

export const AREA_UNITS = {
  acre: { factor: 1, en: 'acre', hi: 'एकड़', kw: ['acre', 'acres', 'akad', 'ekad', 'ekar', 'ekkad', 'एकड', 'एकर', 'एक्कड'] },
  bigha: { factor: 0.625, en: 'bigha', hi: 'बीघा', kw: ['bigha', 'bighas', 'बीघा', 'बिघा'] },
  decimal: { factor: 0.01, en: 'decimal', hi: 'डिसमिल', kw: ['decimal', 'decimals', 'dismil', 'disMil', 'डिसमिल', 'डिसमील'] },
  hectare: { factor: 2.47, en: 'hectare', hi: 'हेक्टेयर', kw: ['hectare', 'hectares', 'hektar', 'हेक्टेयर'] },
};

const DEADLINES = [
  { id: 'tonight', hours: 8, en: 'tonight', hi: 'आज रात', kw: ['aaj raat', 'aj raat', 'tonight', 'आज रात'] },
  { id: 'dayafter', hours: 48, en: 'day after tomorrow', hi: 'परसों', kw: ['parso', 'parson', 'parsoon', 'day after tomorrow', 'परसों', 'परसो'] },
  { id: 'today', hours: 12, en: 'today', hi: 'आज', kw: ['aaj', 'aj', 'today', 'आज'] },
  { id: 'tomorrow', hours: 24, en: 'tomorrow', hi: 'कल', kw: ['kal', 'kall', 'tomorrow', 'कल'] },
];
const DAY_WORDS = norm(['din', 'dino', 'days', 'day', 'दिन', 'दिनों']);
const HOUR_WORDS = norm(['ghanta', 'ghante', 'ghanton', 'hour', 'hours', 'hrs', 'घंटा', 'घंटे', 'घंटों']);

const YES = norm(['haan', 'han', 'haa', 'ha', 'haanji', 'hanji', 'ji', 'yes', 'yeah', 'yep', 'yup', 'ok', 'okay', 'confirm', 'confirmed', 'theek', 'thik', 'thick', 'sahi', 'bilkul', 'pakka', 'book', 'accept', 'हां', 'हा', 'जी', 'ठीक', 'सही', 'बिल्कुल', 'बिलकुल', 'पक्का', 'कन्फर्म', 'ओके', 'बुक', 'हाँ']);
// note: "na"/"ना" is deliberately absent — in Hindi it is often a softener ("kar do na").
const NO = norm(['nahi', 'nahin', 'nai', 'nhi', 'no', 'nope', 'cancel', 'galat', 'mat', 'reject', 'decline', 'नहीं', 'नही', 'गलत', 'कैंसिल', 'रद्द', 'मत']);

const VILLAGE_MARKERS = norm(['gaon', 'gaanv', 'gav', 'gaav', 'gram', 'village', 'गांव', 'गाव', 'ग्राम']);
const STOP = new Set(norm(['mera', 'meri', 'mere', 'hamara', 'hamari', 'my', 'our', 'the', 'is', 'hai', 'ka', 'ki', 'ke', 'se', 'me', 'mein', 'name', 'naam', 'मेरा', 'मेरी', 'हमारा', 'है', 'का', 'की', 'के', 'से', 'में', 'नाम', 'in', 'from', 'at', 'hoon', 'hun', 'हूं']));

// ---------------------------------------------------------------- helpers
function kwMatchesToken(kw, tok) {
  if (tok === kw) return true;
  return kw.length >= 5 && tok.startsWith(kw);
}

/** Return every [startIndex, endIndex] where any keyword (single or multi-word) occurs. */
function findKeyword(tokens, keywords) {
  const hits = [];
  for (const kwRaw of keywords) {
    const kwTokens = normalize(kwRaw).split(' ');
    for (let i = 0; i + kwTokens.length <= tokens.length; i++) {
      let ok = true;
      for (let j = 0; j < kwTokens.length; j++) {
        const last = j === kwTokens.length - 1;
        if (!(last ? kwMatchesToken(kwTokens[j], tokens[i + j]) : tokens[i + j] === kwTokens[j])) { ok = false; break; }
      }
      if (ok) hits.push([i, i + kwTokens.length - 1]);
    }
  }
  return hits.sort((a, b) => a[0] - b[0]);
}

const isNeg = (tok) => NEGATIONS.includes(tok);
const lastNegationIndex = (tokens) => tokens.reduce((acc, t, i) => (isNeg(t) ? i : acc), -1);

/**
 * "paanch nahi saat mazdoor" -> "saat mazdoor"; "5 nahi balki 7" -> "7".
 * A number that is immediately negated and followed by another number is dropped.
 */
export function resolveNumberCorrections(tokens) {
  const out = [...tokens];
  for (let i = 0; i < out.length; i++) {
    if (!isNeg(out[i])) continue;
    let j = i + 1;
    if (['balki', 'बल्कि', 'but', 'par', 'पर'].includes(out[j])) j++;
    const before = parseNumber(out[i - 1]);
    const after = parseNumber(out[j]);
    if (before != null && after != null) {
      out.splice(i - 1, j - (i - 1)); // remove "<old> nahi [balki]"
      i = Math.max(-1, i - 2);
    } else if (out[i] === 'not' && parseNumber(out[i + 1]) != null && parseNumber(out[i + 2]) != null) {
      out.splice(i, 2); // "not 5 7 workers" -> "7 workers"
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

/** Is the keyword at [s,e] negated as a *requirement* ("tractor nahi chahiye", "no tractor")? */
function isNegatedRequirement(tokens, [s, e]) {
  const prev = tokens[s - 1];
  if (prev && (isNeg(prev) && prev !== 'nahi' && prev !== 'nahin' && prev !== 'नहीं')) return true; // "no tractor", "bina tractor"
  for (let k = e + 1; k <= Math.min(tokens.length - 1, e + 3); k++) {
    if (isNeg(tokens[k])) {
      const nxt = tokens[k + 1];
      if (nxt && (NOT_FOUND_WORDS.includes(nxt) || parseNumber(nxt) != null)) return false; // "machine nahi mil rahi", "mazdoor 5 nahi 7"
      if (nxt && Object.values(MACHINES).some((m) => findKeyword([nxt], m.kw).length)) return true; // "tractor nahi harvester"
      return true;
    }
    if (parseNumber(tokens[k]) != null) return false;
  }
  return false;
}

function pickCategory(tokens, dict, { preferLast = false } = {}) {
  const neg = lastNegationIndex(tokens);
  const found = [];
  for (const [id, entry] of Object.entries(dict)) {
    for (const hit of findKeyword(tokens, entry.kw)) found.push({ id, at: hit[0] });
  }
  if (!found.length) return null;
  found.sort((a, b) => a.at - b.at);
  const afterNeg = found.filter((f) => f.at > neg);
  const pool = neg >= 0 && afterNeg.length && afterNeg.length < found.length ? afterNeg : found;
  return (preferLast ? pool[pool.length - 1] : pool[0]).id;
}

// ---------------------------------------------------------------- public API
export function detectVillage(tokens, villages, { pendingField } = {}) {
  const found = [];
  for (const v of villages) {
    for (const hit of findKeyword(tokens, v.aliases)) found.push({ id: v.id, at: hit[0] });
  }
  if (found.length) {
    const neg = lastNegationIndex(tokens);
    found.sort((a, b) => a.at - b.at);
    const after = found.filter((f) => f.at > neg);
    return { village: (neg >= 0 && after.length ? after : found).at(-1).id };
  }
  // unknown village name mentioned next to a marker word
  for (const [s, e] of findKeyword(tokens, VILLAGE_MARKERS)) {
    const cands = [tokens[e + 1], tokens[s - 1]].filter((t) => t && !STOP.has(t) && parseNumber(t) == null && !isNeg(t));
    if (cands.length) return { villageUnknown: cands[0] };
  }
  if (pendingField === 'village') {
    const words = tokens.filter((t) => !STOP.has(t) && !VILLAGE_MARKERS.includes(t));
    if (words.length >= 1 && words.length <= 3) return { villageUnknown: words.join(' ') };
  }
  return {};
}

/**
 * Extract structured emergency details from one utterance.
 * @param {string} text raw text (any script)
 * @param {{villages:Array, pendingField?:string}} ctx
 */
export function extract(text, ctx = {}) {
  const villages = ctx.villages || [];
  const pendingField = ctx.pendingField || null;
  const raw = normalize(text);
  const tokens = resolveNumberCorrections(raw ? raw.split(' ') : []);
  const result = {};

  const crop = pickCategory(tokens, CROPS);
  if (crop) result.crop = crop;

  const emergencies = Object.entries(EMERGENCIES).filter(([, e]) => findKeyword(tokens, e.kw).length).map(([id]) => id);
  const threat = emergencies.find((e) => e !== 'ready');
  if (threat) result.emergency = threat;
  else if (emergencies.includes('ready')) result.emergency = 'ready';

  // machinery: additions and removals
  const add = new Set();
  const remove = new Set();
  for (const [id, m] of Object.entries(MACHINES)) {
    for (const hit of findKeyword(tokens, m.kw)) {
      (isNegatedRequirement(tokens, hit) ? remove : add).add(id);
    }
  }
  const generic = findKeyword(tokens, GENERIC_MACHINE);
  if (generic.length && !add.size && !remove.size) {
    const cropCtx = result.crop || ctx.currentCrop;
    const target = !cropCtx || ['paddy', 'wheat', 'ragi'].includes(cropCtx) ? 'harvester' : 'tractor';
    if (generic.some((h) => isNegatedRequirement(tokens, h))) result.removeAllMachines = true;
    else add.add(target);
  }
  for (const r of remove) add.delete(r);
  if (add.size) result.machineryAdd = [...add];
  if (remove.size) result.machineryRemove = [...remove];

  // labour
  const labourHits = findKeyword(tokens, LABOUR_KW);
  if (labourHits.length) {
    const negated = labourHits.some((h) => isNegatedRequirement(tokens, h));
    if (negated) result.labour = 0;
    else {
      let n = null;
      for (const h of labourHits) { n = numberNear(tokens, h[0]) ?? n; if (n != null) break; }
      if (n != null && n >= 1 && n <= 200) result.labour = Math.round(n);
      else result.labourMentioned = true;
    }
  }

  // "sirf mazdoor" / "only machine"
  const onlyIdx = tokens.findIndex((t) => ONLY_WORDS.includes(t));
  if (onlyIdx >= 0) {
    const rest = tokens.slice(onlyIdx + 1, onlyIdx + 4);
    if (findKeyword(rest, LABOUR_KW).length) result.removeAllMachines = true;
    else if (findKeyword(rest, GENERIC_MACHINE).length || Object.values(MACHINES).some((m) => findKeyword(rest, m.kw).length)) result.labour = 0;
  }

  // farm size
  let areaFound = false;
  for (const [unit, u] of Object.entries(AREA_UNITS)) {
    const hits = findKeyword(tokens, u.kw);
    for (const h of hits) {
      const n = numberNear(tokens, h[0], 3, 0);
      if (n != null && n > 0) {
        result.farmSize = { value: n, unit, acres: round2(n * u.factor) };
        areaFound = true;
        break;
      }
    }
    if (areaFound) break;
  }

  // deadline
  let dl = null;
  for (const d of DEADLINES) {
    if (findKeyword(tokens, d.kw).length) { dl = { id: d.id, hours: d.hours }; break; }
  }
  for (const h of findKeyword(tokens, DAY_WORDS)) {
    const n = numberNear(tokens, h[0], 2, 0);
    if (n) { dl = { id: 'days', hours: n * 24, value: n }; break; }
  }
  for (const h of findKeyword(tokens, HOUR_WORDS)) {
    const n = numberNear(tokens, h[0], 2, 0);
    if (n) { dl = { id: 'hours', hours: n, value: n }; break; }
  }
  if (dl) result.deadline = dl;

  // village
  Object.assign(result, detectVillage(tokens, villages, { pendingField }));

  // bare answers to the question we just asked
  const bareNumber = tokens.length <= 3 ? tokens.map(parseNumber).find((n) => n != null) : null;
  if (bareNumber != null) {
    if (pendingField === 'farmSize' && !result.farmSize) result.farmSize = { value: bareNumber, unit: 'acre', acres: round2(bareNumber), assumedUnit: true };
    if (pendingField === 'labour' && result.labour == null && Number.isInteger(bareNumber)) result.labour = bareNumber;
  }
  if (pendingField === 'resources' && result.labour == null && !result.machineryAdd) {
    if (findKeyword(tokens, norm(['dono', 'both', 'दोनों'])).length) { result.machineryAdd = ['harvester']; result.labourMentioned = true; }
  }

  result.yes = tokens.some((t) => YES.includes(t));
  result.no = tokens.some((t) => NO.includes(t));
  return result;
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}
