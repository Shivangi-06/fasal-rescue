import { useState } from 'react';
import MicButton from './MicButton.jsx';

/**
 * Bottom bar: mic + a text box. The text box is the Wispr Flow entry point —
 * Wispr Flow dictates into any focused text field, so farmers/demoers can speak
 * through it even where browser speech recognition is unavailable.
 */
export default function Composer({ t, voice, onMic, onSend, busy, notice, onDismiss, hideMic }) {
  const [text, setText] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    onSend(v);
    setText('');
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-cream-200 bg-cream-50/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-3 md:px-6">
        {notice && (
          <div role="alert" className={`rise mb-2 flex items-center gap-3 rounded-xl px-4 py-2 text-sm ${notice.kind === 'error' ? 'bg-alert-100 text-alert-600' : 'bg-sun-100 text-earth-700'}`}>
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
        <form onSubmit={submit} className="flex items-center gap-3">
          {!hideMic && <MicButton listening={voice.listening} onClick={onMic} size="md" label={t.micCta} />}
          <label className="sr-only" htmlFor="say">{t.typePlaceholder}</label>
          <input
            id="say"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.typePlaceholder}
            autoComplete="off"
            maxLength={500}
            className="h-14 min-w-0 flex-1 rounded-2xl border-2 border-cream-200 bg-white px-4 text-lg outline-none transition focus:border-forest-500"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="h-14 rounded-2xl bg-earth-600 px-5 text-lg font-bold text-cream-50 shadow-md transition hover:bg-earth-700 disabled:opacity-40"
          >
            {busy ? '…' : t.send}
          </button>
        </form>
      </div>
    </div>
  );
}
