// Optional AI for open-ended farmer questions. The app runs fully without it;
// set GEMINI_API_KEY (default) or ANTHROPIC_API_KEY in .env to switch it on.
import { PACKS } from './lang/index.js';

const TIMEOUT_MS = 20000;
const MAX_CHARS = 900;

export function aiConfig(env = process.env) {
  if (env.GEMINI_API_KEY) return { provider: 'gemini', model: env.GEMINI_MODEL || 'gemini-3.6-flash', key: env.GEMINI_API_KEY };
  if (env.ANTHROPIC_API_KEY) return { provider: 'anthropic', model: env.ANTHROPIC_MODEL || 'claude-haiku-5-5', key: env.ANTHROPIC_API_KEY };
  return null;
}

export const aiStatus = (cfg) => (cfg ? { enabled: true, provider: cfg.provider, model: cfg.model } : { enabled: false, provider: null, message: 'AI key not set' });

export function systemPrompt(lang) {
  const name = PACKS[lang]?.english || 'Hindi';
  return [
    'You are Fasal Rescue, a friendly voice assistant for small and marginal farmers in India.',
    `Always reply in ${name}${lang === 'en' ? '' : ` using its native script`}, in at most 4 short, simple sentences that sound natural when read aloud.`,
    'Give practical, safe, locally relevant advice. Never give pesticide, fertiliser or medicine doses; for those, tell the farmer to ask the nearest Krishi Vigyan Kendra or the Kisan Call Centre (1800-180-1551, free, 6 AM to 10 PM).',
    'Do not invent prices, scheme amounts, dates or phone numbers. If you are not sure, say so and point to the Kisan Call Centre.',
    'If the farmer urgently needs machinery, labour or transport, tell them to describe the need and this app will arrange it.',
  ].join(' ');
}

async function post(fetchImpl, url, headers, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok) throw new Error(`AI HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ask the configured model. `history` is [{role:'user'|'assistant', text}] (last few turns).
 * Throws on failure — callers fall back to the Kisan Call Centre message.
 */
export async function askAI(question, { lang, history = [], cfg, fetchImpl }) {
  if (!cfg) throw new Error('AI key not set');
  const turns = [...history.slice(-6), { role: 'user', text: question }];
  let text = '';
  if (cfg.provider === 'gemini') {
    const data = await post(
      fetchImpl,
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`,
      { 'x-goog-api-key': cfg.key },
      {
        systemInstruction: { parts: [{ text: systemPrompt(lang) }] },
        contents: turns.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text }] })),
      },
    );
    text = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  } else if (cfg.provider === 'anthropic') {
    const data = await post(
      fetchImpl,
      'https://api.anthropic.com/v1/messages',
      { 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01' },
      {
        model: cfg.model,
        max_tokens: 400,
        system: systemPrompt(lang),
        messages: turns.map((t) => ({ role: t.role === 'assistant' ? 'assistant' : 'user', content: t.text })),
      },
    );
    text = (data?.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  }
  text = text.replace(/[*_#`]/g, '').trim();
  if (!text) throw new Error('empty AI answer');
  return text.length > MAX_CHARS ? text.slice(0, MAX_CHARS).replace(/\s+\S*$/, '') + '…' : text;
}
