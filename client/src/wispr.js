// The built-in Wispr Flow mic.
//
// Records the microphone as 16 kHz mono WAV (the format the Wispr Flow API asks
// for), stops by itself after a pause, and sends the audio to our server, which
// transcribes it with Wispr Flow. The API key stays on the server.
import { useCallback, useEffect, useRef, useState } from 'react';

const RATE = 16000;
const MAX_SECONDS = 90;
const SILENCE_MS = 1700; // stop this long after the speaker goes quiet
const NO_SPEECH_MS = 7000; // give up if nobody speaks
const SPEECH_RMS = 0.02;

const AudioCtx = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
// microphones need https (or localhost); on a plain-http LAN address this is false
// Wispr Flow's South Asian languages (docs.wisprflow.ai); Odia is not among them,
// so an Odia farmer gets the phone's own speech recognition instead.
export const WISPR_SPEAKS = new Set(['hi', 'en', 'bn', 'mr', 'ta', 'te', 'kn', 'gu', 'pa', 'ml', 'ur', 'as', 'sd', 'sa']);
export const wisprMicSupported = !!(AudioCtx && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia);

function downsample(chunks, inRate) {
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const input = new Float32Array(total);
  let o = 0;
  for (const c of chunks) { input.set(c, o); o += c.length; }
  if (inRate === RATE) return input;
  const ratio = inRate / RATE;
  const out = new Float32Array(Math.floor(total / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(total, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

/** 16-bit PCM mono WAV. */
export function encodeWav(samples, rate = RATE) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buf;
}

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Send WAV audio to the server's Wispr Flow route. Resolves to the text. */
export async function wisprTranscribe(wavBuffer, lang, app = 'farmer') {
  let res;
  try {
    res = await fetch('/api/voice/transcribe', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ audio: toBase64(wavBuffer), lang, app }),
    });
  } catch {
    throw Object.assign(new Error('network'), { code: 'network' });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'wispr_failed'), { code: data.error === 'wispr_not_configured' ? 'wispr_not_configured' : 'wispr_failed' });
  return data.text || '';
}

/**
 * Same shape as the browser recogniser ({ supported, listening, start, stop, interim })
 * plus `busy` while Wispr Flow writes, and `level` (0–1) for a live meter.
 */
export function useWisprMic({ lang, app = 'farmer', onFinal, onError }) {
  const [phase, setPhase] = useState('idle'); // idle | recording | transcribing
  const [level, setLevel] = useState(0);
  const rec = useRef(null);
  const cb = useRef({ onFinal, onError, lang, app });
  cb.current = { onFinal, onError, lang, app };

  const cleanup = () => {
    const r = rec.current;
    if (!r) return;
    clearTimeout(r.maxTimer);
    try { r.proc.disconnect(); r.src.disconnect(); } catch { /* already gone */ }
    r.stream.getTracks().forEach((tr) => tr.stop());
    r.ctx.close().catch(() => {});
    rec.current = null;
    setLevel(0);
  };

  const finish = useCallback(async () => {
    const r = rec.current;
    if (!r || r.done) return;
    r.done = true;
    const { chunks, rate, heard } = r;
    cleanup();
    if (!heard) {
      setPhase('idle');
      cb.current.onError?.('no-speech');
      return;
    }
    setPhase('transcribing');
    try {
      const text = (await wisprTranscribe(encodeWav(downsample(chunks, rate)), cb.current.lang, cb.current.app)).trim();
      setPhase('idle');
      if (text) cb.current.onFinal?.(text);
      else cb.current.onError?.('no-speech');
    } catch (err) {
      setPhase('idle');
      cb.current.onError?.(err.code || 'wispr_failed');
    }
  }, []);

  const start = useCallback(async () => {
    if (!wisprMicSupported) return cb.current.onError?.('unsupported');
    if (rec.current) return;
    window.speechSynthesis?.cancel();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      return cb.current.onError?.(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'not-allowed' : 'audio-capture');
    }
    const ctx = new AudioCtx();
    const src = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const began = performance.now();
    const r = { ctx, src, proc, stream, chunks: [], rate: ctx.sampleRate, heard: false, lastVoice: began, done: false };
    proc.onaudioprocess = (e) => {
      const d = e.inputBuffer.getChannelData(0);
      r.chunks.push(new Float32Array(d));
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i] * d[i];
      const rms = Math.sqrt(sum / (d.length / 4));
      setLevel(Math.min(1, rms * 12));
      const now = performance.now();
      if (rms > SPEECH_RMS) { r.heard = true; r.lastVoice = now; }
      if ((r.heard && now - r.lastVoice > SILENCE_MS) || (!r.heard && now - began > NO_SPEECH_MS)) finish();
    };
    src.connect(proc);
    proc.connect(ctx.destination);
    r.maxTimer = setTimeout(finish, MAX_SECONDS * 1000);
    rec.current = r;
    setPhase('recording');
  }, [finish]);

  const stop = useCallback(() => { if (rec.current) finish(); }, [finish]);

  useEffect(() => () => { if (rec.current) { rec.current.done = true; cleanup(); } }, []);

  return { supported: wisprMicSupported, listening: phase === 'recording', busy: phase === 'transcribing', phase, level, interim: '', start, stop, engine: 'wispr' };
}
