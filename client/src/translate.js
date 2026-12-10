// Translation and language detection that run inside Chrome (desktop, version 138+),
// on the device, free, with no key. Elsewhere these return null and the app keeps
// Hindi or English.
const translators = new Map();
const cache = new Map();

// languages Chrome's on-device translator handles that the app also speaks
export const TRANSLATABLE = ['hi', 'en', 'bn', 'mr', 'ta', 'te', 'kn'];
export const canTranslate = () => typeof self !== 'undefined' && 'Translator' in self;
export const LANG_NAMES = { hi: 'हिंदी', en: 'English', bn: 'বাংলা', mr: 'मराठी', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ', or: 'ଓଡ଼ିଆ' };

async function translatorFor(from, to) {
  const key = `${from}>${to}`;
  if (translators.has(key)) return translators.get(key);
  const p = (async () => {
    const av = await self.Translator.availability({ sourceLanguage: from, targetLanguage: to });
    if (av === 'unavailable') return null;
    return self.Translator.create({ sourceLanguage: from, targetLanguage: to });
  })().catch(() => null);
  translators.set(key, p);
  return p;
}

/** Translate text; resolves to null when this browser can't. Line breaks are kept. */
export async function translate(text, from, to) {
  if (!text || from === to) return text;
  if (!canTranslate() || !TRANSLATABLE.includes(from) || !TRANSLATABLE.includes(to)) return null;
  const key = `${from}>${to}|${text}`;
  if (cache.has(key)) return cache.get(key);
  const tr = await translatorFor(from, to);
  if (!tr) return null;
  try {
    const lines = text.split('\n');
    const out = (await Promise.all(lines.map((l) => (l.trim() ? tr.translate(l) : l)))).join('\n');
    cache.set(key, out);
    return out;
  } catch {
    return null;
  }
}

/** Best guess of the language a text is written in (Chrome), else by script. */
export async function detectLang(text) {
  const byScript = scriptLang(text);
  if (typeof self !== 'undefined' && 'LanguageDetector' in self) {
    try {
      const d = await self.LanguageDetector.create();
      const [top] = await d.detect(text);
      if (top?.detectedLanguage && top.confidence > 0.5) return top.detectedLanguage.split('-')[0];
    } catch { /* fall back to script */ }
  }
  return byScript;
}

export function scriptLang(text) {
  const s = String(text);
  const count = (re) => (s.match(re) || []).length;
  const scores = {
    hi: count(/[ऀ-ॿ]/g), bn: count(/[ঀ-৿]/g), pa: count(/[਀-੿]/g), gu: count(/[઀-૿]/g),
    or: count(/[଀-୿]/g), ta: count(/[஀-௿]/g), te: count(/[ఀ-౿]/g), kn: count(/[ಀ-೿]/g), en: count(/[A-Za-z]/g),
  };
  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][1] ? Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0] : 'hi';
}

// Tesseract language packs for reading photos
const OCR_LANGS = { hi: 'hin+eng', mr: 'mar+eng', bn: 'ben+eng', ta: 'tam+eng', te: 'tel+eng', kn: 'kan+eng', gu: 'guj+eng', pa: 'pan+eng', or: 'ori+eng', en: 'eng+hin' };

/** Read the text in a photo, in the browser. Downloads the reader the first time. */
export async function readPhoto(file, lang, onProgress, minConfidence = 0) {
  const { createWorker } = await import('tesseract.js');
  const langs = OCR_LANGS[lang] || 'hin+eng';
  // the reader and the Hindi + English packs ship with the app (works offline);
  // other language packs download the first time they are needed
  const local = langs.split('+').every((l) => ['hin', 'eng'].includes(l));
  const opts = { workerPath: '/tess/worker.min.js', corePath: '/tess/', logger: (m) => m.status === 'recognizing text' && onProgress?.(m.progress) };
  if (local) opts.langPath = '/tess/lang';
  const worker = await createWorker(langs, 1, opts);
  try {
    const { data } = await worker.recognize(file);
    if (minConfidence && data.confidence < minConfidence) return ''; // a leaf or a field, not writing
    return data.text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  } finally {
    worker.terminate();
  }
}
