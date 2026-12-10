// Languages Wispr Flow hears that the app does not parse natively (no keyword packs):
// Malayalam, Urdu, Sindhi, Assamese. We spot them by script, then answer through the AI
// in the same language. Sanskrit shares Devanagari with Hindi, so it stays with Hindi.
const EXTRA = [
  { code: 'ml', name: 'Malayalam', re: /[ഀ-ൿ]/g },
  // Urdu and Sindhi share the Arabic script; Sindhi has letters Urdu lacks
  { code: 'sd', name: 'Sindhi', re: /[؀-ۿ]/g, test: (s) => /[ڄڃڇڏڍڊڌڙڻ]/.test(s) },
  { code: 'ur', name: 'Urdu', re: /[؀-ۿ]/g },
  // Assamese uses the Bengali script with ৰ and ৱ
  { code: 'as', name: 'Assamese', re: /[ঀ-৿]/g, test: (s) => /[ৰৱ]/.test(s) },
];

/** { code, name } when the message is in one of these languages, else null. */
export function extraLanguage(text) {
  const s = String(text || '');
  for (const x of EXTRA) {
    const n = (s.match(x.re) || []).length;
    if (n >= 3 && (!x.test || x.test(s))) return { code: x.code, name: x.name };
  }
  return null;
}
