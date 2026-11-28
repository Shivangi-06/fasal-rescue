import MicButton from '../components/MicButton.jsx';
import { SAMPLES } from '../i18n.js';
import AskAnything from '../components/AskAnything.jsx';

export default function VoiceHome({ t, lang, session, meta, voice, onMic, send, busy, languages, onLang }) {
  const last = [...session.transcript].reverse().find((m) => m.role === 'assistant');
  const isAnswer = session.transcript.length > 1 && last && last !== session.transcript[0];
  const lastUser = [...session.transcript].reverse().find((m) => m.role === 'user');
  // demo requests: the chosen language first, then Hinglish and English
  const third = lang === 'en' ? { key: 'ta', label: 'தமிழ்', text: SAMPLES.ta } : { key: 'en', label: 'English', text: SAMPLES.en };
  const samples = [
    { key: lang, label: languages.find((l) => l.code === lang)?.name || lang, text: SAMPLES[lang] },
    { key: 'hinglish', label: 'Hinglish', text: SAMPLES.hinglish },
    third,
  ].filter((s) => s.text);

  return (
    <div className="rise flex flex-col items-center rounded-[2rem] bg-gradient-to-b from-forest-700 to-forest-900 px-5 pb-10 pt-8 text-center text-cream-50 shadow-2xl shadow-forest-900/25">
      <p className="mb-2 rounded-full bg-forest-600/60 px-4 py-1 text-sm font-semibold text-sun-100">⚡ Fasal Rescue</p>
      <h2 className="font-display text-4xl font-bold leading-tight md:text-5xl">{t.tagline}</h2>
      {lang !== 'en' && <p className="mt-1 text-lg text-cream-200/80">One Voice Can Save a Harvest</p>}

      <div className="my-9">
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

      {/* language picker: big, native-script buttons */}
      <div className="mt-8 w-full max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-sun-100/90">🌐 {t.chooseLang}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {languages.map((l) => (
            <button
              key={l.code}
              onClick={() => onLang(l.code)}
              aria-pressed={l.code === lang}
              className={`min-w-[6.5rem] rounded-2xl border px-3 py-2 text-base font-semibold transition ${
                l.code === lang ? 'border-sun-500 bg-sun-500 text-forest-900 shadow-lg' : 'border-forest-500/60 bg-forest-800/60 text-cream-100 hover:border-sun-500'
              }`}
            >
              {l.name}
              {l.code !== 'en' && <span className={`block text-[11px] font-normal ${l.code === lang ? 'text-forest-800' : 'text-cream-200/70'}`}>{l.english}</span>}
            </button>
          ))}
        </div>
      </div>

      {last && (
        <div className={`rise mt-8 w-full max-w-2xl rounded-2xl px-5 py-4 text-left text-[17px] ${isAnswer ? 'bg-cream-50 text-forest-900 shadow-xl' : 'bg-forest-600/40'}`} key={last.at}>
          {isAnswer && lastUser && <p className="mb-2 text-sm font-semibold text-earth-600">❓ {lastUser.text}</p>}
          <p>🗣️ {last.text}</p>
        </div>
      )}

      <div className="mt-8 w-full max-w-2xl">
        <AskAnything meta={meta} lang={lang} send={send} busy={busy} dark />
      </div>

      <div className="mt-8 w-full max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-sun-100/90">{t.samples}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {samples.map((s) => (
            <button
              key={s.key}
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
      <p className="mt-6 text-xs text-cream-200/60">Weather data: Open-Meteo.com (CC BY 4.0)</p>
    </div>
  );
}
