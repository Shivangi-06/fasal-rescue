import { useEffect, useRef, useState } from 'react';

const AUTO_SEND_MS = 1400;

/**
 * The speaking bar: a floating indigo pill. Tap the marigold mic to speak, or
 * dictate into the text field with Wispr Flow. When a whole phrase lands at once
 * (dictation or paste rather than typing) it is sent after a short pause.
 */
export default function Composer({ t, voice, onMic, onSend, busy, notice, onDismiss, handsFree, onHandsFree }) {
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
    if (jump >= 6 && next.trim().length >= 3) {
      setAutoSending(true);
      timer.current = setTimeout(() => doSend(next), AUTO_SEND_MS);
    }
  };

  const noticeTone = notice?.kind === 'error' ? 'bg-kumkum-600 text-paper-50' : notice?.kind === 'info' ? 'bg-neel-100 text-neel-800' : 'bg-genda-100 text-neel-900';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-3 pb-4 sm:pb-6">
      <div className="pointer-events-auto mx-auto max-w-3xl">
        {notice && (
          <div role="alert" className={`rise mb-2 flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[15px] shadow-lg ${noticeTone}`}>
            <span>{notice.text}</span>
            {notice.retry && <button className="font-bold underline" onClick={onMic}>{t.retry}</button>}
            <button className="ml-auto" onClick={onDismiss} aria-label="Dismiss">✕</button>
          </div>
        )}
        <form
          onSubmit={(e) => { e.preventDefault(); doSend(text); }}
          className={`flex items-center gap-2 rounded-full p-2 shadow-2xl shadow-neel-900/30 transition-colors ${voice.listening ? 'bg-neel-900' : 'bg-neel-800'}`}
        >
          <button
            type="button"
            onClick={onMic}
            aria-label={t.micCta}
            aria-pressed={voice.listening}
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-full transition active:scale-95 ${voice.listening ? 'bg-kumkum-600 text-paper-50' : 'bg-genda-500 text-neel-900 hover:bg-genda-400'}`}
          >
            {voice.listening ? (
              <span className="wave" aria-hidden><span /><span /><span /><span /><span /></span>
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
            )}
          </button>

          {voice.listening ? (
            <p className="min-w-0 flex-1 truncate px-2 text-lg text-paper-50" aria-live="polite">
              {voice.interim || t.micListening}
            </p>
          ) : (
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
                className="h-12 w-full bg-transparent px-2 text-lg text-paper-50 outline-none placeholder:text-neel-100/60"
              />
              {autoSending && (
                <span className="absolute -top-7 right-0 rounded-full bg-genda-500 px-2.5 py-0.5 text-xs font-bold text-neel-900">{t.sendingSoon}</span>
              )}
            </div>
          )}

          {voice.supported && (
            <button
              type="button"
              onClick={onHandsFree}
              aria-pressed={handsFree}
              title={handsFree ? t.handsFree : t.handsFreeOff}
              className={`hidden h-10 shrink-0 rounded-full px-3 text-sm font-semibold sm:block ${handsFree ? 'bg-neel-600 text-paper-50' : 'text-neel-100/70 hover:text-paper-50'}`}
            >
              🔁<span className="sr-only">{handsFree ? t.handsFree : t.handsFreeOff}</span>
            </button>
          )}
          <button
            type="submit"
            disabled={busy || !text.trim() || voice.listening}
            className="h-12 shrink-0 rounded-full bg-paper-50 px-5 text-base font-bold text-neel-800 transition hover:bg-white disabled:opacity-30"
          >
            {busy ? '…' : t.send}
          </button>
        </form>
      </div>
    </div>
  );
}
