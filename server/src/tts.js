// Optional server text-to-speech, for devices whose browser has no voice for the farmer's
// language (Chrome on Windows has none for Bengali, Tamil, Telugu, Kannada, Gujarati,
// Punjabi or Odia). Provider: Sarvam AI Bulbul (all 10 app languages). The key stays on the
// server; without it the app still works and shows the reply as text.
// Wispr Flow is speech-to-text only and is not used here.

export const TTS_URL = 'https://api.sarvam.ai/text-to-speech';
// app language -> provider language code (Sarvam writes Odia as od-IN)
export const TTS_LANG = { hi: 'hi-IN', en: 'en-IN', bn: 'bn-IN', mr: 'mr-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', gu: 'gu-IN', pa: 'pa-IN', or: 'od-IN', ml: 'ml-IN' };
const MAX_CHARS = 1500;
const CACHE_MAX = 300;

export function ttsConfig(env = process.env) {
  const key = (env.SARVAM_API_KEY || '').trim();
  if (!key) return null;
  return { provider: 'sarvam', key, url: env.SARVAM_TTS_URL || TTS_URL, model: env.SARVAM_TTS_MODEL || null, speaker: env.SARVAM_TTS_SPEAKER || null };
}

export function ttsStatus(cfg) {
  return cfg
    ? { enabled: true, provider: 'Sarvam AI (Bulbul)', languages: Object.keys(TTS_LANG) }
    : { enabled: false, provider: null, languages: [], message: 'SARVAM_API_KEY not set: replies are spoken only where the browser has a voice' };
}

/** Plain text a voice can read: no markup, no emoji, at most MAX_CHARS, cut at a sentence end. */
export function speakableText(text) {
  let t = String(text || '').replace(/<[^>]*>/g, ' ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (t.length > MAX_CHARS) {
    const cut = t.slice(0, MAX_CHARS);
    const end = Math.max(cut.lastIndexOf('।'), cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
    t = end > MAX_CHARS * 0.5 ? cut.slice(0, end + 1) : cut;
  }
  return t;
}

const cache = new Map();

/** @returns {Promise<{ audio: string, mime: string, cached: boolean }>} base64 audio */
export async function synthesize(cfg, fetchImpl, { text, lang, pace = 1 }) {
  const language = TTS_LANG[lang];
  if (!language) throw Object.assign(new Error('unsupported_language'), { status: 400 });
  const clean = speakableText(text);
  if (!clean) throw Object.assign(new Error('text_required'), { status: 400 });
  const p = Math.min(1.5, Math.max(0.6, Number(pace) || 1));
  const key = `${lang}|${p.toFixed(2)}|${clean}`;
  if (cache.has(key)) {
    const hit = cache.get(key);
    cache.delete(key);
    cache.set(key, hit); // most recently used last
    return { ...hit, cached: true };
  }
  const body = { text: clean, language_code: language, pace: p, output_audio_codec: 'mp3' };
  if (cfg.model) body.model = cfg.model;
  if (cfg.speaker) body.speaker = cfg.speaker;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  let res;
  try {
    res = await fetchImpl(cfg.url, { method: 'POST', headers: { 'content-type': 'application/json', 'api-subscription-key': cfg.key }, body: JSON.stringify(body), signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json())?.error?.message || ''; } catch { /* not json */ }
    throw Object.assign(new Error(`tts_provider_${res.status}${detail ? `: ${detail}` : ''}`), { status: 502 });
  }
  const data = await res.json();
  const audio = Array.isArray(data?.audios) ? data.audios.join('') : '';
  if (!audio) throw Object.assign(new Error('tts_empty'), { status: 502 });
  const out = { audio, mime: 'audio/mpeg' };
  cache.set(key, out);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return { ...out, cached: false };
}

export function clearTtsCache() { cache.clear(); }
