// Text normalisation shared by language detection and understanding.

// Zero digit of every Indic script we support (Devanagari … Kannada).
const DIGIT_ZEROS = [0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6];
const NUKTAS = /[़়਼઼଼఼಼]/g;

/** Lower-case, unify script variants and digits, strip punctuation. */
export function normalize(text) {
  let t = String(text ?? '').normalize('NFD');
  t = t.replace(NUKTAS, ''); // ड़ -> ड, ज़ -> ज, ঢ় -> ঢ …
  t = t.replace(/ँ/g, 'ं'); // Devanagari chandrabindu -> anusvara: पाँच -> पांच
  t = t.replace(/[​-‍﻿]/g, ''); // zero-width joiners
  t = t.normalize('NFC').toLowerCase();
  t = t.replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯]/g, (d) => {
    const cp = d.codePointAt(0);
    const zero = DIGIT_ZEROS.find((z) => cp >= z && cp <= z + 9);
    return String(cp - zero);
  });
  t = t.replace(/(\d)\s*-\s*(\d)/g, '$1 $2'); // "5-6" -> "5 6"
  t = t.replace(/(?<!\d)\.|\.(?!\d)/g, ' '); // keep decimals like 2.5
  t = t.replace(/[।॥,!?;:"'“”‘’()[\]{}…/\\\-–—]/g, ' ');
  t = t.replace(/(\d)([a-zऀ-෿])/g, '$1 $2'); // "5mazdoor" -> "5 mazdoor"
  return t.replace(/\s+/g, ' ').trim();
}

export const isIndic = (s) => /[ऀ-෿]/.test(s);
