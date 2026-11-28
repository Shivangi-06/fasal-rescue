import { useEffect, useRef, useState } from 'react';
import MicButton from './MicButton.jsx';

const AUTO_SEND_MS = 1400;

/**
 * Bottom bar: mic + a text box. The text box is the Wispr Flow entry point —
 * Wispr Flow dictates into any focused text field. When a whole phrase lands at
 * once (dictation or paste rather than typing), it is sent automatically after a
 * short pause, so the flow stays hands-free.
 */
export default function Composer({ t, voice, onMic, onSend, busy, notice, onDismiss, hideMic, handsFree, onHandsFree }) {
  const [text, setText] = useState('');
  const [autoSending, setAutoSending] = useState(false);
  const timer = useRef(null);

  const clearTimer = () => {
    clearTimeout(timer.current);
    timer.current = null;
    setAutoSending(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const doSend = (value) => {
    clearTimer();
    const v = value.trim();
    if (!v) return;
    onSend(v);
    setText('');
  };

  const onChange = (e) => {
    const next = e.target.value;
    const jump = next.length - text.length;
    setText(next);
    clearTimer();
    // A jump of several characters in one input event = dictation/paste, not typing.
    if (jump >= 6 && next.trim().length >= 3) {
      setAutoSending(true);
      timer.current = setTimeout(() => doSend(next), AUTO_SEND_MS);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-cream-200 bg-cream-50/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-3 md:px-6">
        {notice && (
          <div role="alert" className={`rise mb-2 flex items-center gap-3 rounded-xl px-4 py-2 text-sm ${notice.kind === 'error' ? 'bg-alert-100 text-alert-600' : notice.kind === 'info' ? 'bg-forest-100 text-forest-800' : 'bg-sun-100 text-earth-700'}`}>
            <span>{notice.text}</span>
            {notice.retry && <button className="font-bold underline" onClick={onMic}>{t.retry}</button>}
            <button className="ml-auto" onClick={onDismiss} aria-label="Dismiss">✕</button>
          </div>
        )}
        {voice.listening && (
          <p className="mb-2 min-h-6 text-center text-lg font-medium text-forest-700" aria-live="polite">
            {voice.interim || t.micListening}
          </p>
        )}
        <form onSubmit={(e) => { e.preventDefault(); doSend(text); }} className="flex items-center gap-3">
          {!hideMic && <MicButton listening={voice.listening} onClick={onMic} size="md" label={t.micCta} />}
          <div className="relative min-w-0 flex-1">
            <label className="sr-only" htmlFor="say">{t.typePlaceholder}</label>
            <input
              id="say"
              value={text}
              onChange={onChange}
              onKeyDown={() => autoSending && clearTimer()}
              placeholder={t.typePlaceholder}
              autoComplete="off"
              maxLength={500}
              className="h-14 w-full rounded-2xl border-2 border-cream-200 bg-white px-4 text-lg outline-none transition focus:border-forest-500"
            />
            {autoSending && (
              <span className="absolute -top-3 right-3 rounded-full bg-forest-600 px-2 py-0.5 text-xs font-bold text-cream-50">{t.sendingSoon}</span>
            )}
          </div>
          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="h-14 rounded-2xl bg-earth-600 px-5 text-lg font-bold text-cream-50 shadow-md transition hover:bg-earth-700 disabled:opacity-40"
          >
            {busy ? '…' : t.send}
          </button>
        </form>
        {!hideMic && voice.supported && (
          <button type="button" onClick={onHandsFree} className={`mt-2 rounded-full px-3 py-1 text-xs font-semibold ${handsFree ? 'bg-forest-100 text-forest-800' : 'bg-cream-200 text-earth-700'}`} aria-pressed={handsFree}>
            🔁 {handsFree ? t.handsFree : t.handsFreeOff}
          </button>
        )}
      </div>
    </div>
  );
}
