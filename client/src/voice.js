// Voice input (browser speech recognition) and voice output (browser text-to-speech).
// Wispr Flow works system-wide: it types dictated text into whichever text box is
// focused, so the composer's text box is the Wispr Flow entry point — no API key needed.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWisprMic } from './wispr.js';

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const ERRORS = {
  'no-speech': { hi: 'कुछ सुनाई नहीं दिया। माइक के पास साफ बोलिए और फिर कोशिश करें।', en: "I didn't hear anything. Speak close to the mic and try again." },
  'audio-capture': { hi: 'माइक नहीं मिला। माइक जोड़ें या नीचे टाइप करें।', en: 'No microphone found. Connect one or type below.' },
  'not-allowed': { hi: 'माइक की अनुमति नहीं मिली। ब्राउज़र में अनुमति दें, या Wispr Flow से नीचे बोलकर लिखें।', en: 'Microphone permission was blocked. Allow it in the browser, or dictate below with Wispr Flow.' },
  network: { hi: 'आवाज़ पहचान के लिए इंटरनेट चाहिए। नीचे टाइप करें या Wispr Flow इस्तेमाल करें।', en: 'Speech recognition needs internet. Type below or use Wispr Flow.' },
  'language-not-supported': { hi: 'यह ब्राउज़र इस भाषा में आवाज़ नहीं पहचानता। Microsoft Edge आज़माएं, या नीचे Wispr Flow से बोलकर लिखें।', en: "This browser can't recognise speech in this language. Try Microsoft Edge, or dictate below with Wispr Flow." },
  unsupported: { hi: 'यह ब्राउज़र आवाज़ पहचान नहीं करता। Chrome या Edge इस्तेमाल करें, या नीचे Wispr Flow से बोलकर लिखें।', en: 'This browser has no speech recognition. Use Chrome or Edge, or dictate below with Wispr Flow.' },
  wispr_failed: { hi: 'Wispr Flow से जुड़ नहीं पाए। अब फोन का अपना माइक इस्तेमाल होगा, फिर से बोलिए।', en: "Couldn't reach Wispr Flow. Switching to the device mic, please speak again." },
  wispr_not_configured: { hi: 'Wispr Flow की API key सर्वर पर नहीं है। अब फोन का अपना माइक इस्तेमाल होगा।', en: 'The Wispr Flow API key is not set on the server. Using the device mic instead.' },
  default: { hi: 'आवाज़ पहचानने में दिक्कत हुई। फिर से कोशिश करें।', en: 'Voice recognition had a problem. Please try again.' },
};
export const errorText = (code, lang) => (ERRORS[code] || ERRORS.default)[lang === 'hi' || lang === 'mr' ? 'hi' : 'en'];

export function useSpeechRecognition({ speechLang, onFinal, onError }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const recRef = useRef(null);
  const finalRef = useRef('');
  const cbRef = useRef({ onFinal, onError });
  cbRef.current = { onFinal, onError };

  const stop = useCallback(() => { try { recRef.current?.stop(); } catch { /* not running */ } }, []);

  const start = useCallback(() => {
    if (!Recognition) {
      cbRef.current.onError?.('unsupported');
      return;
    }
    stopSpeaking(); // never listen while the app is talking: its own voice would be heard as the farmer's
    // an old session still closing: detach it so its late "end" can't cut the new one short
    const old = recRef.current;
    if (old) { old.onend = null; old.onerror = null; old.onresult = null; try { old.abort(); } catch { /* already closed */ } }
    let retried = false;
    const open = () => {
      const rec = new Recognition();
      rec.lang = speechLang || 'hi-IN';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      finalRef.current = '';
      let heard = ''; // the last interim words, kept in case the browser ends before a final result
      rec.onresult = (e) => {
        let finalText = '';
        let interimText = '';
        for (let i = 0; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) finalText += t;
          else interimText += t;
        }
        finalRef.current = finalText;
        heard = (finalText + ' ' + interimText).trim();
        setInterim(heard);
      };
      rec.onerror = (e) => {
        // silence on the first try: listen once more instead of failing at once (farmers pause before speaking)
        if (e.error === 'no-speech' && !retried) { retried = true; rec.onend = null; setTimeout(open, 150); return; }
        if (e.error !== 'aborted') cbRef.current.onError?.(e.error);
      };
      rec.onend = () => {
        setListening(false);
        setInterim('');
        const text = (finalRef.current || heard).trim();
        if (text) cbRef.current.onFinal?.(text, 'mic'); // heard by the device's own recogniser
      };
      recRef.current = rec;
      try {
        rec.start();
        setListening(true);
      } catch {
        // started too soon after the last one closed: one more try a moment later
        setTimeout(() => { try { rec.start(); setListening(true); } catch { cbRef.current.onError?.('default'); } }, 250);
      }
    };
    if (old) setTimeout(open, 120); else open();
  }, [speechLang]);

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported: !!Recognition, listening, interim, start, stop, busy: false, level: 0, engine: 'device' };
}

/**
 * The app's mic. With Wispr Flow switched on (server has WISPR_API_KEY) the built-in
 * Wispr Flow mic is used; otherwise the browser's own speech recognition.
 */
export function useVoiceInput({ wispr, lang, speechLang, app, onFinal, onError }) {
  const device = useSpeechRecognition({ speechLang, onFinal, onError });
  const flow = useWisprMic({ lang, app, onFinal, onError });
  return wispr && flow.supported ? flow : device; // `wispr` already says whether Wispr hears this language
}

// ---------------------------------------------------------------- text-to-speech
// who is listening for "the app started / stopped talking" (the status line, the stop button)
const speakingSubs = new Set();
let speakingNow = false;
function setSpeaking(v) {
  if (speakingNow === v) return;
  speakingNow = v;
  speakingSubs.forEach((fn) => fn(v));
}
export const isSpeaking = () => speakingNow;
/** True while the app is reading a reply aloud. */
export function useSpeaking() {
  const [v, setV] = useState(speakingNow);
  useEffect(() => { speakingSubs.add(setV); return () => speakingSubs.delete(setV); }, []);
  return v;
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
  setSpeaking(false);
}

// Marathi text reads well with a Hindi voice (same script); no other fallbacks.
const VOICE_FALLBACK = { mr: 'hi' };

function pickVoice(lang) {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  const find = (code) => {
    const want = code === 'en' ? 'en-in' : code;
    return (
      voices.find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(want) && /google|natural|online/i.test(v.name)) ||
      voices.find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(want)) ||
      (code === 'en' ? voices.find((v) => v.lang?.toLowerCase().startsWith('en')) : null)
    );
  };
  return { voice: find(lang) || (VOICE_FALLBACK[lang] ? find(VOICE_FALLBACK[lang]) : null), known: voices.length > 0 };
}

/**
 * Speak a reply. Returns false when this device has no voice for the language
 * (we never read Tamil text with an English voice) — the caller shows text only.
 */
export function speak(text, lang, speechCode, { onEnd } = {}) {
  if (!window.speechSynthesis || !text) return false;
  stopSpeaking();
  const { voice, known } = pickVoice(lang);
  if (known && !voice) return false;
  const clean = text.replace(/[()"“”]/g, '').replace(/₹/g, ' ');
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = voice?.lang || speechCode || 'hi-IN';
  if (voice) u.voice = voice;
  u.rate = lang === 'en' ? 1 : 0.95;
  // some browsers never fire "end" on long replies: a watchdog calls it once speech has really stopped
  let ended = false;
  const done = () => {
    if (ended) return;
    ended = true;
    clearInterval(watch);
    setSpeaking(false);
    onEnd?.();
  };
  u.onstart = () => setSpeaking(true);
  u.onend = done;
  u.onerror = done;
  const watch = setInterval(() => { if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) done(); }, 700);
  setSpeaking(true);
  window.speechSynthesis.speak(u);
  return true;
}

// Some browsers load voices asynchronously.
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}
