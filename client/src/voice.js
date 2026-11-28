// Voice input (browser speech recognition) and voice output (browser text-to-speech).
// Wispr Flow works system-wide: it types dictated text into whichever text box is
// focused, so the composer's text box is the Wispr Flow entry point — no API key needed.
import { useCallback, useEffect, useRef, useState } from 'react';

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export const ERROR_TEXT = {
  'no-speech': { hi: 'कुछ सुनाई नहीं दिया। माइक के पास साफ बोलिए और फिर कोशिश करें।', en: "I didn't hear anything. Speak close to the mic and try again." },
  'audio-capture': { hi: 'माइक नहीं मिला। माइक जोड़ें या नीचे टाइप करें।', en: 'No microphone found. Connect one or type below.' },
  'not-allowed': { hi: 'माइक की अनुमति नहीं मिली। ब्राउज़र में अनुमति दें, या Wispr Flow से नीचे बोलकर लिखें।', en: 'Microphone permission was blocked. Allow it in the browser, or dictate below with Wispr Flow.' },
  network: { hi: 'आवाज़ पहचान के लिए इंटरनेट चाहिए। नीचे टाइप करें या Wispr Flow इस्तेमाल करें।', en: 'Speech recognition needs internet. Type below or use Wispr Flow.' },
  unsupported: { hi: 'यह ब्राउज़र आवाज़ पहचान नहीं करता। Chrome इस्तेमाल करें, या नीचे Wispr Flow से बोलकर लिखें।', en: 'This browser has no speech recognition. Use Chrome, or dictate below with Wispr Flow.' },
  default: { hi: 'आवाज़ पहचानने में दिक्कत हुई। फिर से कोशिश करें।', en: 'Voice recognition had a problem. Please try again.' },
};

export function useSpeechRecognition({ lang, onFinal, onError }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const recRef = useRef(null);
  const finalRef = useRef('');
  const cbRef = useRef({ onFinal, onError });
  cbRef.current = { onFinal, onError };

  const stop = useCallback(() => {
    recRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    if (!Recognition) {
      cbRef.current.onError?.('unsupported');
      return;
    }
    stopSpeaking();
    recRef.current?.abort();
    const rec = new Recognition();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    finalRef.current = '';
    rec.onresult = (e) => {
      let finalText = '';
      let interimText = '';
      for (let i = 0; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t;
        else interimText += t;
      }
      finalRef.current = finalText;
      setInterim((finalText + ' ' + interimText).trim());
    };
    rec.onerror = (e) => {
      if (e.error !== 'aborted') cbRef.current.onError?.(e.error);
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
      const text = finalRef.current.trim();
      if (text) cbRef.current.onFinal?.(text);
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      cbRef.current.onError?.('default');
    }
  }, [lang]);

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported: !!Recognition, listening, interim, start, stop };
}

// ---------------------------------------------------------------- text-to-speech
export function stopSpeaking() {
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
}

function pickVoice(lang) {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  const want = lang === 'hi' ? 'hi' : 'en-in';
  return (
    voices.find((v) => v.lang?.toLowerCase().startsWith(want) && /google|natural|online/i.test(v.name)) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith(want)) ||
    (lang === 'en' ? voices.find((v) => v.lang?.toLowerCase().startsWith('en')) : null)
  );
}

export function speak(text, lang, { onEnd } = {}) {
  if (!window.speechSynthesis || !text) return false;
  stopSpeaking();
  const clean = text.replace(/[()"“”]/g, '').replace(/₹/g, lang === 'hi' ? ' रुपये ' : ' rupees ');
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const v = pickVoice(lang);
  if (v) u.voice = v;
  u.rate = lang === 'hi' ? 0.95 : 1;
  if (onEnd) u.onend = onEnd;
  window.speechSynthesis.speak(u);
  return true;
}

// Some browsers load voices asynchronously.
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}
