// Key of a pre-generated audio clip: the same sentence in the same language always gets the
// same file name, in the browser and in scripts/pregen-audio.mjs (FNV-1a, 32-bit).
export function clipKey(lang, text) {
  const s = `${lang}|${String(text || '').normalize('NFC').replace(/\s+/g, ' ').trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `${lang}-${h.toString(16).padStart(8, '0')}`;
}
