// Optional AI for open-ended farmer questions. The app runs fully without it;
// set GEMINI_API_KEY (default) or ANTHROPIC_API_KEY in .env to switch it on.
import { PACKS } from './lang/index.js';

const TIMEOUT_MS = 30000;
const MAX_CHARS = 900;
const MAX_CHARS_PHOTO = 1400;

export function aiConfig(env = process.env) {
  if (env.GEMINI_API_KEY) return { provider: 'gemini', model: env.GEMINI_MODEL || 'gemini-3.6-flash', key: env.GEMINI_API_KEY };
  if (env.ANTHROPIC_API_KEY) return { provider: 'anthropic', model: env.ANTHROPIC_MODEL || 'claude-haiku-5-5', key: env.ANTHROPIC_API_KEY };
  return null;
}

export const aiStatus = (cfg) => (cfg ? { enabled: true, provider: cfg.provider, model: cfg.model } : { enabled: false, provider: null, message: 'AI key not set' });

function langRule(lang) {
  const name = PACKS[lang]?.english || 'Hindi';
  return `Always reply in ${name}${lang === 'en' ? '' : ' using its native script'}`;
}

const SAFETY = [
  'Never give pesticide, fertiliser or medicine doses; for those, tell the farmer to ask the nearest Krishi Vigyan Kendra or the Kisan Call Centre (1800-180-1551, free, 6 AM to 10 PM).',
  'Do not invent prices, scheme amounts, dates or phone numbers. If you are not sure, say so plainly and point to the right office or the Kisan Call Centre.',
  'For health emergencies tell them to call 108; for police 112.',
];

export function systemPrompt(lang, langName = null) {
  return [
    'You are Fasal Rescue, a friendly voice assistant for small and marginal farmers and rural families in India.',
    'Answer any question they ask: farming, crops, livestock, weather, government schemes, money, documents, or everyday problems. Guide them to the next practical step.',
    `${langName ? `Always reply in ${langName}, in its own script` : langRule(lang)}, in at most 5 short, simple sentences that sound natural when read aloud. No lists, no markdown.`,
    'If the farmer writes in any other language, reply in that same language and script.',
    ...SAFETY,
    'If the farmer urgently needs machinery, labour or transport, tell them to describe the need and this app will arrange it.',
  ].join(' ');
}

export function photoPrompt(lang) {
  return [
    'You are Fasal Rescue, a friendly voice assistant for small farmers in India. The farmer has sent a photo, maybe with a question.',
    'First decide what the photo shows.',
    'If it shows a crop, plant, fruit, soil or pest: name the crop or plant, say whether it looks healthy, name the most likely problem and its cause, say what to do today using safe practices, and say what the crop needs to grow well.',
    'If it shows a notice, letter, bill, form, certificate or SMS: say what kind of document it is and who sent it, explain what it says in simple words, mention any amount or deadline exactly as written, and say what to do next and where to go.',
    'For documents always warn: never share an OTP, PIN or bank details, and confirm with the office that sent it before paying anyone.',
    'If the photo is unclear, say what you can see and ask for a closer, well-lit photo.',
    'Be honest about uncertainty: this is a first opinion, not a lab test.',
    'If the farmer asked a question, answer that question first, directly.',
    `${langRule(lang)}, in at most 6 short, simple sentences that sound natural when read aloud. No lists, no markdown.`,
    'If the farmer wrote or spoke their question in any other language (for example Malayalam, Assamese, Urdu, Bhojpuri), reply in that same language and script instead.',
    ...SAFETY,
  ].join(' ');
}

async function post(fetchImpl, url, headers, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok) {
      // keep the provider's reason (e.g. wrong model name, key not allowed) for the server log
      let reason = '';
      try {
        const body = await res.json();
        reason = body?.error?.message || body?.error?.type || '';
      } catch { /* not JSON */ }
      throw new Error(`AI HTTP ${res.status}${reason ? `: ${String(reason).slice(0, 300)}` : ''}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ask the configured model. `history` is [{role:'user'|'assistant', text}] (last few turns).
 * Throws on failure — callers fall back to the Kisan Call Centre message.
 */
export async function askAI(question, { lang, history = [], cfg, fetchImpl, image = null, langName = null, system: systemOverride = null, maxTokens = null, raw = false }) {
  if (!cfg) throw new Error('AI key not set');
  const turns = [...history.slice(-6), { role: 'user', text: question, image }];
  const system = systemOverride || (image ? photoPrompt(lang) : systemPrompt(lang, langName));
  const maxChars = image ? MAX_CHARS_PHOTO : MAX_CHARS;
  let text = '';
  if (cfg.provider === 'gemini') {
    const data = await post(
      fetchImpl,
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`,
      { 'x-goog-api-key': cfg.key },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((t) => ({
          role: t.role === 'assistant' ? 'model' : 'user',
          parts: [...(t.image ? [{ inline_data: { mime_type: t.image.mime, data: t.image.data } }] : []), { text: t.text }],
        })),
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
        max_tokens: maxTokens || (image ? 700 : 400),
        system,
        messages: turns.map((t) => ({
          role: t.role === 'assistant' ? 'assistant' : 'user',
          content: t.image
            ? [{ type: 'image', source: { type: 'base64', media_type: t.image.mime, data: t.image.data } }, { type: 'text', text: t.text }]
            : t.text,
        })),
      },
    );
    text = (data?.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  }
  if (raw) { if (!text.trim()) throw new Error('empty AI answer'); return text.trim(); }
  text = text.replace(/[*_#`]/g, '').trim();
  if (!text) throw new Error('empty AI answer');
  return text.length > maxChars ? text.slice(0, maxChars).replace(/\s+\S*$/, '') + '…' : text;
}

/** Translate one message (a farmer's words or the app's reply). Keeps numbers, ₹ amounts and phone numbers. */
export function translateAI(text, toName, { cfg, fetchImpl }) {
  const system = `Translate the user's message into ${toName}, in its own script. Keep every number, ₹ amount, date, phone number and scheme name exactly. Keep it simple and natural, as a farmer would say it. Output only the translation, nothing else.`;
  return askAI(String(text).slice(0, 2000), { cfg, fetchImpl, system, maxTokens: 800, raw: true });
}

/** Translate many short app strings at once: { key: text } -> { key: translation }. */
export async function translateBatch(items, toName, { cfg, fetchImpl }) {
  const system = `Translate every value of the JSON object into ${toName}, in its own script, simply, for a farmer. Keep the keys. Keep numbers and ₹ amounts. Reply with only the JSON object.`;
  const out = await askAI(JSON.stringify(items), { cfg, fetchImpl, system, maxTokens: 4000, raw: true });
  const json = out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1);
  const parsed = JSON.parse(json);
  return Object.fromEntries(Object.keys(items).map((k) => [k, typeof parsed[k] === 'string' ? parsed[k] : items[k]]));
}
