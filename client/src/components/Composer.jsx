import { useEffect, useRef, useState } from 'react';
import { wisprKey } from '../wisprMode.js';

const AUTO_SEND_MS = 1400;

/**
 * The speaking bar: a floating indigo pill. Tap the marigold mic to speak, or
 * dictate into the text field with Wispr Flow. When a whole phrase lands at once
 * (dictation or paste rather than typing) it is sent after a short pause.
 */
// one-tap questions about a photo, in the farmer's language (they can also just speak any question)
const PHOTO_Q = {
  hi: ['यह क्या है?', 'इस फसल को क्या बीमारी है?', 'इसमें क्या लिखा है?', 'क्या यह धोखा है?'],
  en: ['What is this?', 'What disease does this crop have?', 'What is written here?', 'Is this a fraud?'],
  bn: ['এটা কী?', 'এই ফসলের কী রোগ হয়েছে?', 'এতে কী লেখা আছে?', 'এটা কি প্রতারণা?'],
  mr: ['हे काय आहे?', 'या पिकाला कोणता रोग झाला आहे?', 'यात काय लिहिले आहे?', 'ही फसवणूक आहे का?'],
  ta: ['இது என்ன?', 'இந்த பயிருக்கு என்ன நோய்?', 'இதில் என்ன எழுதியிருக்கிறது?', 'இது மோசடியா?'],
  te: ['ఇది ఏమిటి?', 'ఈ పంటకు ఏ తెగులు వచ్చింది?', 'ఇందులో ఏమి రాసి ఉంది?', 'ఇది మోసమా?'],
  kn: ['ಇದು ಏನು?', 'ಈ ಬೆಳೆಗೆ ಯಾವ ರೋಗ ಬಂದಿದೆ?', 'ಇದರಲ್ಲಿ ಏನು ಬರೆದಿದೆ?', 'ಇದು ಮೋಸವೇ?'],
  gu: ['આ શું છે?', 'આ પાકને કયો રોગ થયો છે?', 'આમાં શું લખ્યું છે?', 'શું આ છેતરપિંડી છે?'],
  pa: ['ਇਹ ਕੀ ਹੈ?', 'ਇਸ ਫ਼ਸਲ ਨੂੰ ਕਿਹੜੀ ਬਿਮਾਰੀ ਹੈ?', 'ਇਸ ਵਿੱਚ ਕੀ ਲਿਖਿਆ ਹੈ?', 'ਕੀ ਇਹ ਧੋਖਾ ਹੈ?'],
  or: ['ଏହା କଣ?', 'ଏହି ଫସଲରେ କି ରୋଗ ହୋଇଛି?', 'ଏଥିରେ କଣ ଲେଖାଅଛି?', 'ଏହା ଠକେଇ କି?'],
};

export default function Composer({ t, voice, onMic, onSend, busy, notice, onDismiss, handsFree, onHandsFree, photo, onPickPhoto, onClearPhoto, wisprOn = false, lang = 'hi', reading = false, lift = false, micHidden = false, status = null, onStopSpeaking, stopWord = 'Stop', resendWord = null }) {
  const [text, setText] = useState('');
  const [autoSending, setAutoSending] = useState(false);
  const timer = useRef(null);

  const clearTimer = () => {
    clearTimeout(timer.current);
    timer.current = null;
    setAutoSending(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const doSend = (value, how) => {
    clearTimer();
    const v = value.trim();
    if (!v && !photo) return;
    onSend(v, how);
    setText('');
  };

  const onChange = (e) => {
    const next = e.target.value;
    const jump = next.length - text.length;
    setText(next);
    clearTimer();
    if (jump >= 6 && next.trim().length >= 3) {
      setAutoSending(true);
      timer.current = setTimeout(() => doSend(next, 'burst'), AUTO_SEND_MS);
    }
  };

  const noticeTone = notice?.kind === 'error' ? 'bg-kumkum-600 text-paper-50' : notice?.kind === 'info' ? 'bg-hara-100 text-hara-800' : 'bg-genda-100 text-hara-900';

  return (
    <div className={`pointer-events-none fixed inset-x-0 z-20 px-3 lg:left-24 ${lift ? 'bottom-[72px] pb-2 md:bottom-20 lg:bottom-0 lg:pb-5' : 'bottom-0 pb-4 sm:pb-6'}`}>
      <div className="pointer-events-auto mx-auto max-w-3xl">
        {notice && (
          <div role="alert" className={`rise mb-2 flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[15px] shadow-lg ${noticeTone}`}>
            <span>{notice.text}</span>
            {notice.retry && <button className="font-bold underline" onClick={onMic}>{t.retry}</button>}
            {notice.action && <button className="shrink-0 rounded-full bg-white/25 px-3 py-1 font-bold" onClick={notice.action.run}>{notice.action.label}</button>}
            {notice.resend && <button className="shrink-0 rounded-full bg-white/20 px-3 py-1 font-bold" onClick={() => { onDismiss(); onSend(notice.resend); }}>{resendWord || t.retry}</button>}
            <button className="ml-auto" onClick={onDismiss} aria-label="Dismiss">✕</button>
          </div>
        )}
        {photo && (
          <div className="rise mb-2 rounded-3xl bg-white p-2 pr-3 shadow-lg ring-1 ring-paper-200">
            <div className="flex items-center gap-3">
              <img src={photo.thumb} alt="" className="h-14 w-14 rounded-2xl object-cover" />
              <p className="min-w-0 flex-1 text-[15px] leading-snug text-mitti-600">{t.photoAdded} 🎙️</p>
              <button type="button" onClick={onClearPhoto} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-mitti-500 hover:bg-paper-100" aria-label={t.removePhoto}>✕</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 pl-1">
              {(PHOTO_Q[lang] || PHOTO_Q.hi).map((q) => (
                <button key={q} type="button" disabled={busy} onClick={() => onSend(q)}
                  className="rounded-full bg-hara-100 px-3 py-1.5 text-[15px] font-semibold text-hara-700 hover:bg-hara-500 hover:text-white disabled:opacity-50">{q}</button>
              ))}
            </div>
          </div>
        )}
        {reading && (
          <p className="mb-2 ml-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[15px] font-semibold text-mitti-600 shadow ring-1 ring-paper-200" role="status">
            <span className="h-2 w-2 animate-pulse rounded-full bg-hara-600" aria-hidden />{lang === 'en' ? 'Reading the photo…' : 'फोटो पढ़ रहा हूं…'}
          </p>
        )}
        {status && !notice && <StatusLine status={status} onStop={onStopSpeaking} stopWord={stopWord} />}
        {wisprOn && (
          <p className="mb-1.5 ml-3 inline-flex items-center gap-2 rounded-full bg-lilac-600 px-3 py-1 text-[13px] font-semibold text-white shadow-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden />Wispr Flow · {wisprKey(lang)}
          </p>
        )}
        {!wisprOn && voice.engine === 'wispr' && (
          <p className="mb-1.5 ml-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-mitti-600 shadow-sm ring-1 ring-paper-200">
            <span className="h-2 w-2 rounded-full bg-lilac-600" aria-hidden />{t.wisprBadge}
          </p>
        )}
        <form
          onSubmit={(e) => { e.preventDefault(); doSend(text); }}
          className={`flex items-center gap-2 rounded-full bg-white p-2 shadow-xl shadow-mitti-700/10 transition ${wisprOn ? 'ring-2 ring-lilac-600 focus-within:ring-4' : voice.listening ? 'ring-1 ring-genda-500' : 'ring-1 ring-paper-200'}`}
        >
          <button
            type="button"
            onClick={onMic}
            disabled={voice.busy}
            aria-label={t.micCta}
            aria-pressed={voice.listening}
            title={wisprOn || voice.engine === 'wispr' ? t.wisprBadge : undefined}
            className={`relative h-12 w-12 shrink-0 place-items-center rounded-full transition active:scale-95 disabled:opacity-60 ${micHidden ? 'hidden' : 'grid'} ${voice.listening ? 'bg-genda-500 text-white' : wisprOn ? 'bg-lilac-600 text-white' : 'bg-hara-600 text-white hover:bg-hara-700'}`}
          >
            {!wisprOn && voice.engine === 'wispr' && <WisprDot />}
            {voice.busy ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
            ) : voice.listening ? (
              <span className="wave" aria-hidden><span /><span /><span /><span /><span /></span>
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
            )}
          </button>

          {voice.listening || voice.busy ? (
            <p className="flex min-w-0 flex-1 items-center gap-2 truncate px-2 text-lg text-mitti-700" aria-live="polite">
              {voice.engine === 'wispr' && voice.listening && <LevelBar level={voice.level} />}
              <span className="truncate">{voice.busy ? t.wisprWriting : voice.interim || (voice.engine === 'wispr' ? t.wisprListening : t.micListening)}</span>
            </p>
          ) : (
            <div className="relative min-w-0 flex-1">
              <label className="sr-only" htmlFor="composer-input">{t.typePlaceholder}</label>
              <input
                id="composer-input"
                value={text}
                onChange={onChange}
                onKeyDown={() => autoSending && clearTimer()}
                placeholder={wisprOn ? (lang === 'en' ? 'Speak with Wispr Flow, it sends by itself…' : 'Wispr Flow से बोलिए, अपने-आप चला जाएगा…') : t.typePlaceholder}
                autoComplete="off"
                maxLength={500}
                className="h-12 w-full bg-transparent px-2 text-lg text-mitti-700 outline-none placeholder:text-mitti-500"
              />
              {autoSending && (
                <span className="absolute -top-7 right-0 rounded-full bg-genda-500 px-2.5 py-0.5 text-xs font-bold text-white">{t.sendingSoon}</span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onPickPhoto}
            disabled={busy}
            aria-label={t.addPhoto}
            title={t.photoCta}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition active:scale-95 disabled:opacity-40 ${photo ? 'bg-hara-100 text-hara-700' : 'text-mitti-600 hover:bg-paper-100'}`}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
              <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z" />
              <circle cx="12" cy="12.5" r="3.5" />
            </svg>
          </button>
          {voice.supported && (
            <button
              type="button"
              onClick={onHandsFree}
              aria-pressed={handsFree}
              title={handsFree ? t.handsFree : t.handsFreeOff}
              className={`hidden h-10 shrink-0 rounded-full px-3 text-sm font-semibold sm:block ${handsFree ? 'bg-hara-100 text-hara-800' : 'text-mitti-500 hover:text-mitti-700'}`}
            >
              🔁<span className="sr-only">{handsFree ? t.handsFree : t.handsFreeOff}</span>
            </button>
          )}
          <button
            type="submit"
            disabled={busy || (!text.trim() && !photo) || voice.listening || voice.busy}
            className="h-12 shrink-0 rounded-full bg-mitti-700 px-5 text-base font-semibold text-white transition hover:bg-black disabled:opacity-25"
          >
            {busy ? '…' : photo && !text.trim() ? t.sendPhoto : t.send}
          </button>
        </form>
      </div>
    </div>
  );
}

const TONE = {
  live: 'bg-genda-100 text-hara-900',
  work: 'bg-white text-mitti-700',
  wait: 'bg-white text-mitti-700',
  done: 'bg-hara-100 text-hara-800',
  off: 'bg-kumkum-600 text-paper-50',
};
/** What the conversation is doing now, and what the farmer can say next. */
export function StatusLine({ status, onStop, stopWord }) {
  return (
    <div role="status" aria-live="polite" className={`mb-2 ml-1 inline-flex max-w-full items-center gap-2 rounded-full py-1.5 pl-3 pr-1.5 text-[15px] font-semibold shadow ring-1 ring-paper-200 ${TONE[status.tone]}`}>
      {status.tone === 'work' ? <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-hara-200 border-t-hara-600" aria-hidden />
        : status.id === 'speaking' || status.id === 'listening' ? <span className="wave h-3.5 shrink-0" aria-hidden><span /><span /><span /></span>
        : <span className={`h-2 w-2 shrink-0 rounded-full ${status.tone === 'done' ? 'bg-hara-600' : status.tone === 'off' ? 'bg-paper-50' : 'bg-genda-500'}`} aria-hidden />}
      <span className="truncate pr-1.5">{status.text}</span>
      {status.id === 'speaking' && onStop && (
        <button type="button" onClick={onStop} className="shrink-0 rounded-full bg-hara-600 px-3 py-1 text-[14px] font-bold text-white">■ {stopWord}</button>
      )}
    </div>
  );
}

/** Small mark on the mic: this mic is Wispr Flow. */
function WisprDot() {
  return <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-lilac-600 ring-2 ring-white" aria-hidden />;
}

/** Live loudness of the speaker's voice while Wispr Flow records. */
export function LevelBar({ level = 0, className = '' }) {
  return (
    <span className={`inline-flex h-5 shrink-0 items-end gap-[3px] ${className}`} aria-hidden>
      {[0.55, 0.85, 1, 0.75, 0.5].map((k, i) => (
        <span key={i} className="w-[3px] rounded-full bg-genda-500 transition-[height] duration-75" style={{ height: `${Math.max(18, Math.min(100, level * k * 160))}%` }} />
      ))}
    </span>
  );
}
