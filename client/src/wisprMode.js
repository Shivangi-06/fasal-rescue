// Wispr Flow mode: Fasal Rescue built on top of Wispr Flow as its voice layer.
// Wispr Flow (desktop app or phone keyboard/bubble) types wherever the cursor is.
// In this mode the app hands the mic to Wispr Flow, puts the cursor in the speaking
// bar, sends a dictated phrase by itself, and marks it as spoken through Wispr Flow.
import { useCallback, useState } from 'react';

const KEY = 'fr:wispr-mode';
const COUNT = 'fr:wispr-count';
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };

export function useWisprMode() {
  const [on, setOn] = useState(() => read(KEY, '0') === '1');
  const [count, setCount] = useState(() => Number(read(COUNT, '0')) || 0);
  const set = useCallback((v) => { setOn(v); write(KEY, v ? '1' : '0'); }, []);
  const bump = useCallback(() => setCount((c) => { write(COUNT, String(c + 1)); return c + 1; }), []);
  return { on, set, count, bump };
}

/** How to start Wispr Flow on this device. */
export function wisprKey(lang) {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const hi = lang !== 'en';
  if (/Android/i.test(ua)) return hi ? 'Wispr Flow का बबल दबाइए और बोलिए' : 'Tap the Wispr Flow bubble and speak';
  if (/iPhone|iPad/i.test(ua)) return hi ? 'Wispr Flow कीबोर्ड पर माइक दबाइए' : 'Tap the mic on the Wispr Flow keyboard';
  if (/Mac/i.test(ua)) return hi ? 'fn दबाकर रखिए, बोलिए, फिर छोड़िए' : 'Hold fn, speak, then let go';
  return hi ? 'Ctrl + Win दबाकर रखिए, बोलिए, फिर छोड़िए' : 'Hold Ctrl + Win, speak, then let go';
}

/** Put the cursor in the speaking bar so Wispr Flow types there. */
export function focusSpeakingBar() {
  const el = document.getElementById('composer-input');
  if (!el) return false;
  el.focus({ preventScroll: true });
  return true;
}
