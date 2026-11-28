import { SAMPLES } from '../i18n.js';
import FieldScene from '../components/FieldScene.jsx';

const ICON = {
  harvester: '🌾', tractor: '🚜', labour: '👷', transport: '🛻',
  weather: '🌦️', price: '📈', pmkisan: '💰', insurance: '🛡️', loan: '🏦', disease: '🌿', helpline: '📞',
};
const TINT = ['bg-hara-100', 'bg-genda-100'];

/** Round icon button with its label underneath, app-style. Tapping "says" the words. */
function RoundService({ id, label, i, send, busy }) {
  return (
    <li>
      <button type="button" disabled={busy} onClick={() => send(label)}
        className="group flex w-full flex-col items-center gap-2 rounded-2xl p-1 text-center disabled:opacity-50">
        <span className={`grid h-16 w-16 place-items-center rounded-full text-3xl shadow-sm ring-1 ring-black/5 transition group-hover:scale-105 group-active:scale-95 ${TINT[i % 2]}`} aria-hidden>
          {ICON[id]}
        </span>
        <span className="text-[15px] font-semibold leading-tight text-mitti-700">{label}</span>
      </button>
    </li>
  );
}

function Section({ title, children, note }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-paper-200">
      <h3 className="mb-4 text-xl font-bold text-hara-800">{title}</h3>
      {children}
      {note && <p className="mt-4 text-[14px] text-mitti-500">{note}</p>}
    </section>
  );
}

export default function VoiceHome({ t, lang, session, meta, voice, onMic, send, busy, languages, onLang }) {
  const last = [...session.transcript].reverse().find((m) => m.role === 'assistant');
  const answered = session.transcript.length > 1 && last !== session.transcript[0];
  const lastUser = [...session.transcript].reverse().find((m) => m.role === 'user');
  const L = (group, id) => meta?.labels?.[group]?.[id]?.[lang] ?? meta?.labels?.[group]?.[id]?.en ?? id;

  const book = [
    { id: 'harvester', label: L('machines', 'harvester') },
    { id: 'tractor', label: L('machines', 'tractor') },
    { id: 'labour', label: meta?.labels?.labourWord?.[lang] ?? 'labourers' },
    { id: 'transport', label: L('machines', 'transport') },
  ];
  const know = ['weather', 'price', 'pmkisan', 'insurance', 'loan'].map((id) => ({ id, label: L('helpTopics', id) }));
  const expert = ['disease', 'helpline'].map((id) => ({ id, label: L('helpTopics', id) }));

  const third = lang === 'en' ? { key: 'ta', label: 'தமிழ்', text: SAMPLES.ta } : { key: 'en', label: 'English', text: SAMPLES.en };
  const samples = [
    { key: lang, label: languages.find((l) => l.code === lang)?.name || lang, text: SAMPLES[lang] },
    { key: 'hinglish', label: 'Hinglish', text: SAMPLES.hinglish },
    third,
  ].filter((s) => s.text);

  return (
    <div>
      {/* hero: a farm at sunrise with one big mic in the middle of the field */}
      <div className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden">
        <FieldScene listening={voice.listening} />
        <div className="relative mx-auto flex min-h-[440px] max-w-3xl flex-col items-center px-4 pb-8 pt-8 text-center sm:min-h-[480px]">
          <h2 className="text-[2rem] font-bold leading-tight text-hara-800 sm:text-5xl">{t.tagline}</h2>
          {lang !== 'en' && <p className="mt-1 text-lg font-medium text-hara-700">One Voice Can Save a Harvest</p>}

          <div className="mt-auto flex flex-col items-center pt-8">
            <button
              type="button"
              onClick={onMic}
              disabled={busy}
              aria-label={t.micCta}
              aria-pressed={voice.listening}
              className="relative grid h-32 w-32 place-items-center rounded-full bg-white/90 p-2.5 shadow-2xl shadow-hara-900/30 transition active:scale-95 disabled:opacity-50 sm:h-36 sm:w-36"
            >
              {voice.listening && (
                <>
                  <span className="pulse-ring absolute inset-0 rounded-full bg-genda-400" aria-hidden />
                  <span className="pulse-ring delay absolute inset-0 rounded-full bg-genda-400" aria-hidden />
                </>
              )}
              <span className={`relative grid h-full w-full place-items-center rounded-full text-white transition ${voice.listening ? 'bg-genda-500' : 'bg-hara-700 hover:bg-hara-800'}`}>
                {voice.listening ? (
                  <span className="wave scale-150" aria-hidden><span /><span /><span /><span /><span /></span>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-12 w-12" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
                )}
              </span>
            </button>
            <div className="mt-4 rounded-2xl bg-white/90 px-5 py-2.5 shadow-lg backdrop-blur-sm">
              <p className="text-xl font-bold text-hara-800">{voice.listening ? t.micListening : t.micCta}</p>
              <p className="max-w-sm text-[15px] text-mitti-600" aria-live="polite">{voice.listening && voice.interim ? `“${voice.interim}”` : t.micHint}</p>
            </div>
            {!voice.supported && (
              <p className="mt-2 rounded-xl bg-genda-100 px-3 py-1.5 text-[14px] text-mitti-700">
                {lang === 'hi' ? 'इस ब्राउज़र में आवाज़ पहचान नहीं है — नीचे Wispr Flow से बोलकर लिखें।' : 'No speech recognition in this browser. Dictate below with Wispr Flow.'}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto mt-6 max-w-3xl space-y-5">
        {/* latest reply */}
        {last && (
          <div key={last.at} className={`rise rounded-3xl p-5 ${answered ? 'bg-hara-800 text-white shadow-lg' : 'bg-white text-mitti-700 ring-1 ring-paper-200'}`}>
            {answered && lastUser && <p className="mb-2 text-[15px] font-semibold text-hara-100">{lastUser.text}</p>}
            <p className="text-[18px] leading-relaxed">{last.text}</p>
          </div>
        )}

        <Section title={t.bookHelp}>
          <ul className="grid grid-cols-4 gap-2">
            {book.map((s, i) => <RoundService key={s.id} {...s} i={i} send={send} busy={busy} />)}
          </ul>
        </Section>

        <Section title={t.findOut}>
          <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">
            {know.map((s, i) => <RoundService key={s.id} {...s} i={i + 1} send={send} busy={busy} />)}
          </ul>
        </Section>

        <Section title={t.askExpert} note={meta?.ai?.enabled ? t.aiOn : t.aiOff}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {expert.map((s) => (
              <li key={s.id}>
                <button type="button" disabled={busy} onClick={() => send(s.label)}
                  className="flex w-full items-center gap-4 rounded-2xl bg-paper-100 p-3 text-left text-[17px] font-semibold text-mitti-700 transition hover:bg-hara-100 disabled:opacity-50">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-2xl shadow-sm" aria-hidden>{ICON[s.id]}</span>
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        </Section>

        <Section title={t.chooseLang}>
          <div className="flex flex-wrap gap-2">
            {languages.map((l) => (
              <button
                key={l.code}
                onClick={() => onLang(l.code)}
                aria-pressed={l.code === lang}
                className={`rounded-full px-4 py-2 text-[16px] font-semibold transition ${
                  l.code === lang ? 'bg-hara-600 text-white shadow' : 'bg-paper-100 text-mitti-700 hover:bg-hara-100'
                }`}
              >
                {l.name}
              </button>
            ))}
          </div>
        </Section>

        <Section title={t.samples}>
          <div className="grid gap-3 sm:grid-cols-3">
            {samples.map((s) => (
              <button
                key={s.key}
                disabled={busy}
                onClick={() => send(s.text)}
                className="rounded-2xl border-l-4 border-genda-500 bg-paper-100 p-3 text-left text-[15px] text-mitti-700 transition hover:bg-genda-100 disabled:opacity-50"
              >
                <span className="mb-1 block text-[13px] font-bold text-genda-500">{s.label}</span>
                <span className="line-clamp-3">{s.text}</span>
              </button>
            ))}
          </div>
        </Section>

        <p className="text-center text-[13px] text-mitti-500">Weather data: Open-Meteo.com (CC BY 4.0)</p>
      </div>
    </div>
  );
}
