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

/** Which kind of device: Wispr Flow works differently on each (docs.wisprflow.ai). */
export function wisprDevice() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad/i.test(ua)) return 'iphone';
  if (/Mac/i.test(ua)) return 'mac';
  return 'windows';
}

/** One line: how to start Wispr Flow on this device (shown above the speaking bar). */
export function wisprKey(lang) {
  const hi = lang !== 'en';
  return {
    android: hi ? 'कीबोर्ड के ऊपर Wispr Flow बबल दबाइए और बोलिए' : 'Tap the Flow Bubble above the keyboard and speak',
    iphone: hi ? 'Flow कीबोर्ड का माइक दबाइए और बोलिए' : 'Tap the mic on the Flow keyboard and speak',
    mac: hi ? 'fn दबाकर रखिए, बोलिए, फिर छोड़िए' : 'Hold fn, speak, then let go',
    windows: hi ? 'Ctrl + Win दबाकर रखिए, बोलिए, फिर छोड़िए' : 'Hold Ctrl + Win, speak, then let go',
  }[wisprDevice()];
}

/** The steps for this device, as Wispr Flow itself describes them. */
export function wisprSteps(lang) {
  const hi = lang !== 'en';
  const S = {
    windows: hi
      ? ['नीचे वाले बॉक्स में कर्सर रखा है।', 'Ctrl + Win दबाकर रखिए, बोलिए, फिर छोड़िए। बिना दबाए बोलना हो तो Ctrl + Win + Space।', 'लिखा हुआ अपने-आप भेज दिया जाएगा।', 'कुछ न लिखा जाए तो Alt + Shift + Z से आख़िरी बात चिपकाइए।']
      : ['The cursor is in the box below.', 'Hold Ctrl + Win, speak, then let go. For hands-free, press Ctrl + Win + Space.', 'What you say is sent by itself.', 'If nothing appears, press Alt + Shift + Z to paste your last dictation.'],
    mac: hi
      ? ['नीचे वाले बॉक्स में कर्सर रखा है।', 'fn दबाकर रखिए, बोलिए, फिर छोड़िए। बिना दबाए बोलना हो तो fn + Space।', 'लिखा हुआ अपने-आप भेज दिया जाएगा।', 'कुछ न लिखा जाए तो Ctrl + Cmd + V से आख़िरी बात चिपकाइए।']
      : ['The cursor is in the box below.', 'Hold fn, speak, then let go. For hands-free, press fn + Space.', 'What you say is sent by itself.', 'If nothing appears, press Ctrl + Cmd + V to paste your last dictation.'],
    iphone: hi
      ? ['नीचे वाला बॉक्स दबाइए, कीबोर्ड खुलेगा।', '🌐 दबाकर Wispr Flow कीबोर्ड चुनिए।', 'उसका माइक दबाइए और बोलिए।', 'लिखा हुआ अपने-आप भेज दिया जाएगा।']
      : ['Tap the box below to open the keyboard.', 'Press 🌐 to switch to the Flow keyboard.', 'Tap its mic and speak.', 'What you say is sent by itself.'],
    android: hi
      ? ['नीचे वाला बॉक्स दबाइए, कीबोर्ड खुलेगा।', 'कीबोर्ड के ऊपर Wispr Flow का बबल दिखेगा।', 'बबल दबाइए और बोलिए, या दबाकर रखिए और बोलकर छोड़िए।', 'लिखा हुआ अपने-आप भेज दिया जाएगा।']
      : ['Tap the box below to open the keyboard.', 'The Flow Bubble appears above the keyboard.', 'Tap it and speak, or hold it, speak and let go.', 'What you say is sent by itself.'],
  };
  return S[wisprDevice()];
}

/** Put the cursor in the speaking bar so Wispr Flow types there. */
export function focusSpeakingBar() {
  const el = document.getElementById('composer-input');
  if (!el) return false;
  el.focus({ preventScroll: true });
  return true;
}
