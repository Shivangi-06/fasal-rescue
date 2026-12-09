// Wispr Flow speech-to-text, built into the app's mic.
//
// The browser records 16 kHz mono WAV and sends it here; we forward it to the
// Wispr Flow Voice Interface API with our key (the key never reaches the phone).
// API access is by approval from the Wispr team: https://api-docs.wisprflow.ai
// Without WISPR_API_KEY the app falls back to the browser's own speech recognition.

export const WISPR_URL = 'https://platform-api.wisprflow.ai/api/v1/dash/api';
const TIMEOUT_MS = 30000;

export function wisprConfig(env = process.env) {
  if (!env.WISPR_API_KEY) return null;
  return { key: env.WISPR_API_KEY, url: env.WISPR_API_URL || WISPR_URL };
}

export const wisprStatus = (cfg) => (cfg ? { enabled: true, provider: 'wispr-flow' } : { enabled: false, provider: null, message: 'WISPR_API_KEY not set' });

// Every language the app speaks. Wispr Flow detects which one the farmer used
// (and Hinglish mixing), so a Tamil farmer on a Hindi screen is still understood;
// the farmer's current language goes first as the hint.
export const APP_LANGS = ['hi', 'en', 'bn', 'mr', 'ta', 'te', 'kn', 'gu', 'pa', 'or'];
export const languagesFor = (lang) => (APP_LANGS.includes(lang) ? [lang, ...APP_LANGS.filter((l) => l !== lang)] : APP_LANGS);

/** Uncommon words Wispr should expect: village and provider names, farm words. */
export function dictionaryFor(db) {
  const words = new Set(['Fasal Rescue', 'Kisan Mitra', 'harvester', 'thresher', 'mazdoor', 'bigha', 'kharif', 'rabi', 'dhaan', 'gehun', 'makka', 'sarson', 'quintal',
    'मज़दूर', 'हार्वेस्टर', 'बीघा', 'क्विंटल', 'धान', 'गेहूं', 'मक्का', 'सरसों', 'खरीफ', 'रबी',
    'PM-Kisan', 'पीएम-किसान', 'PMFBY', 'फसल बीमा', 'eKYC', 'KCC', 'किसान क्रेडिट कार्ड', 'e-NAM', 'MSP', 'एमएसपी', 'CSC', 'खतौनी', 'खसरा', 'पटवारी', 'तहसीलदार', 'Krishi Vigyan Kendra', 'FPO']);
  for (const v of db?.villages || []) {
    if (v.en) words.add(v.en);
    if (v.hi) words.add(v.hi);
  }
  for (const p of db?.providers || []) if (p.name) words.add(p.name);
  return [...words].slice(0, 200);
}

/** Send base64 WAV to Wispr Flow. Returns { text, language, ms }. */
export async function transcribe(cfg, fetchImpl, { audio, lang, dictionary = [], appName = 'Fasal Rescue' }) {
  if (!cfg) throw Object.assign(new Error('wispr_not_configured'), { status: 503 });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(cfg.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({
        audio,
        language: languagesFor(lang),
        context: { app: { name: appName, type: 'other' }, dictionary_context: dictionary },
      }),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = typeof data?.detail === 'string' ? data.detail : JSON.stringify(data?.detail ?? '').slice(0, 200);
      throw Object.assign(new Error(`Wispr HTTP ${res.status}${detail ? ': ' + detail : ''}`), { status: res.status });
    }
    return { text: String(data.text ?? '').trim(), language: data.detected_language ?? null, ms: data.total_time ?? null };
  } finally {
    clearTimeout(timer);
  }
}

/** Light check that the client sent a base64 WAV file (RIFF header) of sane size. */
export function checkAudio(audio, maxChars) {
  if (typeof audio !== 'string' || !audio) return 'audio_required';
  if (!/^[A-Za-z0-9+/=]+$/.test(audio)) return 'audio_not_base64';
  if (!audio.startsWith('UklGR')) return 'audio_not_wav';
  if (audio.length > maxChars) return 'audio_too_long';
  return null;
}
