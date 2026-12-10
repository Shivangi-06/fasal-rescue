// Devanagari to the learner's own script, so "पोटैटो" (how to say "potato") reads as
// পোটৈটো, ਪੋਟੈਟੋ, પોટૈટો, ପୋଟୈଟୋ, పోటైటో, ಪೋಟೈಟೋ or போடைடோ.
// Indian scripts share one Unicode layout, so most letters are a fixed offset away;
// letters a script does not have fall back to the nearest one it does.
const OFFSET = { bn: 0x80, pa: 0x100, gu: 0x180, or: 0x200, ta: 0x280, te: 0x300, kn: 0x380 };

// Devanagari-only marks: candra vowels (ऑ, ॉ, ॅ) become the plain ones
const PLAIN = { 'ऑ': 'ओ', 'ॉ': 'ो', 'ॅ': 'े', 'ऍ': 'ए' };
// Tamil has no aspirated or voiced stops: each group falls to its one letter
const TAMIL = { 'ख': 'க', 'ग': 'க', 'घ': 'க', 'छ': 'ச', 'झ': 'ஜ', 'ठ': 'ட', 'ड': 'ட', 'ढ': 'ட', 'थ': 'த', 'द': 'த', 'ध': 'த', 'फ': 'ப', 'ब': 'ப', 'भ': 'ப', 'श': 'ஷ', 'ं': 'ம்', 'ँ': 'ம்', 'ः': '', 'ृ': 'ிரு' };
// Bengali writes व as ব; Gurmukhi has no ष or ृ
const FIX = { bn: { 'व': 'ব' }, pa: { 'ष': 'ਸ਼', 'ृ': 'ਿਰ', 'ऋ': 'ਰਿ' } };

const SILENT_END = new Set(['ta', 'te', 'kn', 'or']);
const UNASSIGNED = /\p{Cn}/u;
// Gujarati keeps ઑ / ૉ / ૅ, the others do not
const KEEPS_CANDRA = new Set(['gu']);

export function translit(text, lang) {
  const off = OFFSET[lang];
  if (!off || !text) return text;
  // decompose so क़ / फ़ / ज़ become letter + dot, then drop the dot
  let s = text.normalize('NFD').replace(/\u093C/g, '').normalize('NFC');
  if (!KEEPS_CANDRA.has(lang)) s = s.replace(/[ऑॉॅऍ]/g, (c) => PLAIN[c]);
  // Hindi readers drop a word's last "a" (हेल्प = help); these scripts would say it, so mark it silent
  if (SILENT_END.has(lang)) s = s.replace(/([\u0915-\u0939])(?=[\s?!.,]|$)/g, '$1्');
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (cp < 0x0900 || cp > 0x097f) { out += ch; continue; }
    if (FIX[lang]?.[ch] != null) { out += FIX[lang][ch]; continue; }
    if (lang === 'ta' && TAMIL[ch] != null) { out += TAMIL[ch]; continue; }
    const mapped = String.fromCodePoint(cp + off);
    out += UNASSIGNED.test(mapped) ? (lang === 'ta' ? '' : ch) : mapped;
  }
  return out;
}
