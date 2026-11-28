// Language registry + automatic language detection.
import hi from './hi.js';
import en from './en.js';
import bn from './bn.js';
import mr from './mr.js';
import ta from './ta.js';
import te from './te.js';
import kn from './kn.js';
import gu from './gu.js';
import pa from './pa.js';
import or from './or.js';
import { normalize } from '../text.js';

export const PACKS = { hi, en, bn, mr, ta, te, kn, gu, pa, or };
export const LANG_CODES = Object.keys(PACKS);
export const DEFAULT_LANG = 'hi';

const MARKERS = { hi: new Set(hi.lex.markers.map(normalize)), mr: new Set(mr.lex.markers.map(normalize)) };

export const pack = (lang) => PACKS[lang] || PACKS.en;
export const isLang = (code) => LANG_CODES.includes(code);

/** Fill "{name}" placeholders. */
export function fill(tpl, vars = {}) {
  return String(tpl).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

/** Look up a reply string, falling back to English. */
export function str(lang, key, vars) {
  const s = pack(lang).strings[key] ?? PACKS.en.strings[key] ?? key;
  return fill(s, vars);
}

/** Look up a display label, falling back to English. */
export function label(lang, group, id) {
  return pack(lang).labels[group]?.[id] ?? PACKS.en.labels[group]?.[id] ?? id;
}

// Unicode blocks → language. Devanagari is shared by Hindi and Marathi.
const SCRIPTS = [
  { re: /[ऀ-ॿ]/g, lang: 'deva' },
  { re: /[ঀ-৿]/g, lang: 'bn' },
  { re: /[਀-੿]/g, lang: 'pa' },
  { re: /[઀-૿]/g, lang: 'gu' },
  { re: /[଀-୿]/g, lang: 'or' },
  { re: /[஀-௿]/g, lang: 'ta' },
  { re: /[ఀ-౿]/g, lang: 'te' },
  { re: /[ಀ-೿]/g, lang: 'kn' },
];

/**
 * Detect the language of an utterance from its script (and, for Devanagari,
 * from Hindi vs Marathi marker words). Latin text never switches the language,
 * because Hinglish, English and village names are all typed in Latin script.
 */
export function detectLanguage(text, current = DEFAULT_LANG, tokens = null) {
  const s = String(text || '');
  let best = null;
  let bestCount = 0;
  for (const { re, lang } of SCRIPTS) {
    const n = (s.match(re) || []).length;
    if (n > bestCount) { best = lang; bestCount = n; }
  }
  if (!best || bestCount < 2) return current;
  if (best !== 'deva') return best;
  const toks = tokens || normalize(s).split(' ');
  const score = (lang) => toks.filter((t) => MARKERS[lang].has(t)).length;
  const mrScore = score('mr');
  const hiScore = score('hi');
  if (mrScore > hiScore) return 'mr';
  if (hiScore > mrScore) return 'hi';
  return current === 'mr' ? 'mr' : 'hi';
}

export function languageList() {
  return LANG_CODES.map((code) => ({ code, name: PACKS[code].name, english: PACKS[code].english, speech: PACKS[code].speech }));
}
