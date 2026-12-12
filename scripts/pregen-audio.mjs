#!/usr/bin/env node
// Pre-generate the app's fixed spoken sentences (language previews, walk-in steps, role names,
// voice test, "this answer is in Hindi/English only") as mp3 files in client/public/audio/.
// The app then plays them with no key and no device voice. Dynamic replies (names, places,
// prices) still use the device voice or the optional server voice.
//
//   node scripts/pregen-audio.mjs --dry     # list sentences and estimated cost, no calls
//   node scripts/pregen-audio.mjs           # generate (needs SARVAM_API_KEY in server/.env)
//
// Only missing clips are generated, so a rerun costs nothing. Commit client/public/audio/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../server/src/env.js';
import { ttsConfig, synthesize, speakableText } from '../server/src/tts.js';
import { LANGS, W, stepLine, previewLine, STEPS } from '../client/src/screens/welcomeWords.js';
import { voiceWords } from '../client/src/shell/voiceWords.js';
import { clipKey } from '../client/src/clipKey.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'client', 'public', 'audio');
const dry = process.argv.includes('--dry');
const PRICE_PER_10K = 30; // ₹, Bulbul v3 (sarvam.ai/api-pricing, checked Dec 2026)

/** Every fixed sentence, per language: exactly the strings the screens pass to speak(). */
export function staticLines() {
  const out = [];
  for (const [code] of LANGS) {
    const w = W[code];
    const v = voiceWords(code);
    const add = (text) => { if (text && !out.some((x) => x.lang === code && x.text === text)) out.push({ lang: code, text }); };
    add(previewLine(code));
    for (let s = 1; s < STEPS; s += 1) add(stepLine(code, s));
    for (const r of w.roles || []) add(r[0]);
    add(v.preview);
    add(v.hindiOnly);
  }
  return out;
}

async function main() {
  loadEnv();
  const lines = staticLines();
  const chars = lines.reduce((n, l) => n + speakableText(l.text).length, 0);
  fs.mkdirSync(OUT, { recursive: true });
  const have = new Set(fs.readdirSync(OUT).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)));
  const todo = lines.filter((l) => !have.has(clipKey(l.lang, l.text)));
  const todoChars = todo.reduce((n, l) => n + speakableText(l.text).length, 0);
  console.log(`${lines.length} sentences in ${LANGS.length} languages, ${chars} characters; ${todo.length} missing (${todoChars} chars, about ₹${Math.ceil((todoChars / 10000) * PRICE_PER_10K)}).`);
  if (dry) { for (const l of lines) console.log(`${clipKey(l.lang, l.text)}  ${l.text}`); return; }
  const cfg = ttsConfig();
  if (!cfg) { console.error('SARVAM_API_KEY is not set (server/.env). Nothing generated.'); process.exitCode = 1; return; }
  let made = 0;
  for (const l of todo) {
    try {
      const { audio } = await synthesize(cfg, globalThis.fetch, { text: l.text, lang: l.lang, pace: 1 });
      fs.writeFileSync(path.join(OUT, `${clipKey(l.lang, l.text)}.mp3`), Buffer.from(audio, 'base64'));
      made += 1;
      process.stdout.write('.');
    } catch (e) {
      console.error(`\n${l.lang}: failed (${e.message}): ${l.text.slice(0, 40)}`);
    }
  }
  const all = fs.readdirSync(OUT).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4));
  const keep = new Set(lines.map((l) => clipKey(l.lang, l.text)));
  const clips = all.filter((k) => keep.has(k)).sort();
  fs.writeFileSync(path.join(OUT, 'manifest.json'), `${JSON.stringify({ provider: 'sarvam', generated: new Date().toISOString(), clips }, null, 1)}\n`);
  console.log(`\nMade ${made}. Manifest lists ${clips.length} of ${lines.length} sentences.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
