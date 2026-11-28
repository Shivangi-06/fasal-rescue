import MicButton from '../components/MicButton.jsx';
import { SAMPLES } from '../i18n.js';

export default function VoiceHome({ t, lang, session, voice, onMic, send, busy }) {
  const welcome = session.transcript[0]?.text;
  return (
    <div className="rise flex flex-col items-center rounded-[2rem] bg-gradient-to-b from-forest-700 to-forest-900 px-6 pb-10 pt-10 text-center text-cream-50 shadow-2xl shadow-forest-900/25">
      <p className="mb-2 rounded-full bg-forest-600/60 px-4 py-1 text-sm font-semibold text-sun-100">
        {lang === 'hi' ? '⚡ फसल आपात सहायता' : '⚡ Harvest emergency help'}
      </p>
      <h2 className="font-display text-4xl font-bold leading-tight md:text-5xl">{t.tagline}</h2>
      <p className="mt-1 text-lg text-cream-200/80">{t.taglineSub}</p>

      <div className="my-10">
        <MicButton listening={voice.listening} onClick={onMic} size="xl" label={t.micCta} disabled={busy} />
      </div>
      <p className="text-2xl font-bold">{voice.listening ? t.micListening : t.micCta}</p>
      <p className="mt-2 max-w-md text-cream-200/90">{voice.listening && voice.interim ? `“${voice.interim}”` : t.micHint}</p>
      {!voice.supported && (
        <p className="mt-4 max-w-md rounded-xl bg-sun-500/20 px-4 py-2 text-sm text-sun-100">
          {lang === 'hi'
            ? 'इस ब्राउज़र में आवाज़ पहचान नहीं है — नीचे वाले बॉक्स में Wispr Flow से बोलकर लिखें या डेमो अनुरोध चुनें।'
            : 'Speech recognition is not available in this browser — dictate into the box below with Wispr Flow, or pick a demo request.'}
        </p>
      )}

      {welcome && <p className="mt-8 max-w-xl rounded-2xl bg-forest-600/40 px-5 py-3 text-[17px]">🗣️ {welcome}</p>}

      <div className="mt-8 w-full max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-sun-100/90">{t.samples}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              disabled={busy}
              onClick={() => send(s.text)}
              className="rounded-2xl border border-forest-500/60 bg-forest-800/60 p-3 text-left text-sm transition hover:border-sun-500 hover:bg-forest-700 disabled:opacity-50"
            >
              <span className="mb-1 block text-xs font-bold text-sun-500">{s.label} · demo</span>
              <span className="line-clamp-3 text-cream-100">{s.text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
