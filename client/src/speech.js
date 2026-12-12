// One speech service for the whole app (text-to-speech only; Wispr Flow and the browser
// recogniser handle speech-to-text).
//
// For each sentence it uses, in order:
//   0. a pre-generated clip bundled with the app (/audio/<key>.mp3) for fixed sentences such as
//      the language previews and the walk-in, made once by scripts/pregen-audio.mjs: works with
//      no key and no device voice,
//   1. a device voice for that exact language (browser / OS voices, loaded asynchronously),
//   2. the optional server voice (/api/tts, Sarvam; the key stays on the server),
//   3. for Marathi only, a Hindi voice (same script; marked "approximate"),
//   4. nothing: the caller is told (onFail) so it can show a message in the farmer's language.
// It never speaks while the microphone is listening.
// It never reads one language with another language's voice (no Hindi for Bengali).
import { useEffect, useState } from 'react';
import { clipKey } from './clipKey.js';

export const LOCALES = { hi: 'hi-IN', en: 'en-IN', bn: 'bn-IN', ta: 'ta-IN', te: 'te-IN', mr: 'mr-IN', gu: 'gu-IN', kn: 'kn-IN', pa: 'pa-IN', or: 'or-IN', ml: 'ml-IN', ur: 'ur-IN' };
const APPROX = { mr: 'hi' }; // Marathi text in Devanagari, read by a Hindi voice when nothing better exists

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } } };
const log = (e) => { try { (window.__bkSpeech ||= []).push(e); } catch { /* none */ } };

// ---------------------------------------------------------------- settings
let rate = Number(store.get('fr:voice-rate', '1')) || 1;
let voiceOn = store.get('fr:voice-on', '1') !== '0';
export const getRate = () => rate;
export function setRate(r) { rate = Math.min(1.3, Math.max(0.7, Number(r) || 1)); store.set('fr:voice-rate', String(rate)); }
export const isVoiceOn = () => voiceOn;
export function setVoiceOn(on) { voiceOn = !!on; store.set('fr:voice-on', on ? '1' : '0'); if (!on) stopSpeaking(); }

// ---------------------------------------------------------------- speaking state
const subs = new Set();
let speakingNow = false;
function setSpeaking(v) { if (speakingNow !== v) { speakingNow = v; subs.forEach((fn) => fn(v)); } }
export const isSpeaking = () => speakingNow;
export function useSpeaking() {
  const [v, setV] = useState(speakingNow);
  useEffect(() => { subs.add(setV); return () => subs.delete(setV); }, []);
  return v;
}

// ---------------------------------------------------------------- device voices
let voices = [];
let voicesReady = null;
function readVoices() { voices = synth?.getVoices?.() || []; return voices; }
/** Voices arrive asynchronously in Chrome and Edge; wait for them (at most ~1.5 s). */
export function loadVoices() {
  if (!synth) return Promise.resolve([]);
  if (readVoices().length) return Promise.resolve(voices);
  voicesReady ||= new Promise((resolve) => {
    const done = () => { clearTimeout(t); synth.removeEventListener?.('voiceschanged', done); resolve(readVoices()); };
    const t = setTimeout(done, 1500);
    synth.addEventListener?.('voiceschanged', done);
  }).then((v) => { voicesReady = null; return v; });
  return voicesReady;
}
if (synth) synth.addEventListener?.('voiceschanged', readVoices);

const norm = (l) => String(l || '').toLowerCase().replace('_', '-');
// Edge sometimes lists broken online voices ("Microsoft undefined Online (Natural) - undefined")
const usable = (v) => v && v.lang && !/undefined/i.test(v.name) && !/undefined/i.test(v.lang);
const QUALITY = /natural|online|google|neural|enhanced|premium/i;

/** The best device voice for exactly this language, or null. */
export function deviceVoice(lang) {
  const loc = norm(LOCALES[lang] || lang);
  const base = loc.split('-')[0];
  const list = voices.filter(usable);
  const exact = list.filter((v) => norm(v.lang) === loc);
  const same = list.filter((v) => norm(v.lang) === base || norm(v.lang).startsWith(`${base}-`));
  const pick = (arr) => arr.find((v) => QUALITY.test(v.name)) || arr[0] || null;
  return pick(exact) || pick(same) || null;
}

// ---------------------------------------------------------------- bundled clips
let clips = null;
let clipsLoad = null;
export function loadClips() {
  if (clips) return Promise.resolve(clips);
  clipsLoad ||= fetch('/audio/manifest.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
    .then((m) => { clips = new Set(Array.isArray(m.clips) ? m.clips : []); return clips; });
  return clipsLoad;
}
/** Is there a bundled recording of exactly this sentence in this language? */
export async function hasClip(lang, text) { return (await loadClips()).has(clipKey(lang, text)); }

// ---------------------------------------------------------------- microphone gate
let listening = false;
/** Called by the recognisers: while the mic is open nothing is spoken. */
let held = null; // a reply that arrived while the mic was still closing: spoken as soon as it closes
export function setListening(v) {
  listening = !!v;
  if (listening) { stopSpeaking(); return; }
  const h = held; held = null;
  if (h && Date.now() - h.at < 4000) speak(h.text, h.lang, null, h.opts);
}
export const isListening = () => listening;

// ---------------------------------------------------------------- server voice (optional)
let server = null;
let serverLoad = null;
export function serverVoice() {
  if (server) return Promise.resolve(server);
  serverLoad ||= fetch('/api/tts').then((r) => (r.ok ? r.json() : { enabled: false })).catch(() => ({ enabled: false }))
    .then((s) => { server = { enabled: !!s.enabled, languages: s.languages || [], provider: s.provider || null }; return server; });
  return serverLoad;
}

/**
 * How this device can speak a language.
 * @returns {Promise<{ via: 'device'|'server'|'approx'|'none', voice?: string, provider?: string }>}
 */
export async function voiceSupport(lang, text) {
  if (text && await hasClip(lang, text)) return { via: 'clip' };
  await loadVoices();
  const v = deviceVoice(lang);
  if (v) return { via: 'device', voice: v.name };
  const s = await serverVoice();
  if (s.enabled && s.languages.includes(lang)) return { via: 'server', provider: s.provider };
  const near = APPROX[lang] && deviceVoice(APPROX[lang]);
  if (near) return { via: 'approx', voice: near.name };
  return { via: 'none' };
}

// ---------------------------------------------------------------- speak / stop
let token = 0;
let audio = null;
let last = null;
export const lastSpoken = () => last;

export function stopSpeaking() {
  token += 1;
  if (!listening) held = null;
  try { synth?.cancel(); } catch { /* none */ }
  if (audio) { try { audio.pause(); } catch { /* none */ } audio = null; }
  setSpeaking(false);
}

const clean = (t) => String(t || '').replace(/[()"“”*_#]/g, '').replace(/₹\s?/g, '₹ ').replace(/\s+/g, ' ').trim();

function speakDevice(text, voice, lang, my, { onEnd, onError }) {
  const u = new SpeechSynthesisUtterance(clean(text));
  u.voice = voice; // always an explicit voice: a bare lang can fall back to a voice that can't read the script
  u.lang = voice.lang;
  u.rate = (lang === 'en' ? 1 : 0.95) * rate;
  let ended = false;
  const finish = (err) => {
    if (ended) return;
    ended = true;
    clearInterval(watch);
    if (my !== token) return;
    setSpeaking(false);
    if (err) onError?.(err); else onEnd?.();
  };
  u.onstart = () => my === token && setSpeaking(true);
  u.onend = () => finish();
  u.onerror = (e) => finish(e.error === 'interrupted' || e.error === 'canceled' ? null : e.error || 'error');
  // some browsers never fire "end" on long replies: stop waiting once speech has really stopped
  const watch = setInterval(() => { if (!synth.speaking && !synth.pending) finish(); }, 800);
  setSpeaking(true);
  synth.speak(u);
}

async function speakServer(text, lang, my, { onEnd, onError }) {
  setSpeaking(true);
  let data;
  try {
    const r = await fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: clean(text), lang, rate }) });
    if (!r.ok) throw new Error(`server_${r.status}`);
    data = await r.json();
  } catch (e) {
    if (my === token) { setSpeaking(false); onError?.('server_failed'); }
    return;
  }
  if (my !== token) return;
  playUrl(`data:${data.mime || 'audio/mpeg'};base64,${data.audio}`, my, { onEnd, onError });
}

async function playUrl(url, my, { onEnd, onError }) {
  const a = new Audio(url);
  a.playbackRate = rate;
  audio = a;
  setSpeaking(true);
  a.onended = () => { if (my === token) { audio = null; setSpeaking(false); onEnd?.(); } };
  a.onerror = () => { if (my === token) { audio = null; setSpeaking(false); onError?.('playback_failed'); } };
  try { await a.play(); } catch (e) { if (my === token && audio === a) { audio = null; setSpeaking(false); onError?.(e?.name === 'NotAllowedError' ? 'blocked' : 'playback_failed'); } }
}

/**
 * Speak a reply in the farmer's language. Returns at once; the outcome arrives through
 * onEnd (finished or nothing to do) and onFail({ lang, reason }) when it could not be spoken.
 * The legacy third argument (a BCP-47 code) is ignored: the language decides the voice.
 */
export function speak(text, lang, _code, { onEnd, onFail } = {}) {
  if (!text) { onEnd?.(); return false; }
  stopSpeaking();
  last = { text, lang };
  if (!voiceOn) { onEnd?.(); return false; }
  if (listening) { held = { text, lang, opts: { onEnd, onFail }, at: Date.now() }; log({ lang, via: 'held', reason: 'listening' }); return true; } // never talk over the farmer
  const my = token;
  const fail = (reason) => { log({ lang, via: 'none', reason }); onFail?.({ lang, reason }); onEnd?.(); };
  (async () => {
    // 0. a bundled recording of this exact sentence
    if (await hasClip(lang, text)) {
      if (my !== token) return;
      log({ lang, via: 'clip', text: String(text).slice(0, 40) });
      const ok = await new Promise((res) => playUrl(`/audio/${clipKey(lang, text)}.mp3`, my, { onEnd: () => { res(true); onEnd?.(); }, onError: (r) => res(r === 'blocked' ? 'blocked' : false) }));
      if (ok === true || my !== token) return;
      if (ok === 'blocked') { fail('blocked'); return; }
    }
    const how = await voiceSupport(lang);
    if (my !== token) return;
    log({ lang, via: how.via, voice: how.voice || how.provider || null, text: String(text).slice(0, 40) });
    if (how.via === 'device' || how.via === 'approx') {
      const v = deviceVoice(how.via === 'approx' ? APPROX[lang] : lang);
      speakDevice(text, v, lang, my, {
        onEnd,
        onError: async (err) => {
          // the device voice failed (Edge's online voices sometimes do): try the server once
          const s = await serverVoice();
          if (my !== token) return;
          if (s.enabled && s.languages.includes(lang)) speakServer(text, lang, my, { onEnd, onError: fail });
          else fail(err);
        },
      });
    } else if (how.via === 'server') {
      speakServer(text, lang, my, { onEnd, onError: fail });
    } else {
      fail('no_voice');
    }
  })();
  return true;
}

/** Say the last reply again (Replay). */
export function replayLast(opts) { if (last) speak(last.text, last.lang, null, opts); }
