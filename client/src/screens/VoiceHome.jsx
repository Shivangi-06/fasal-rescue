import RangoliMic from '../components/RangoliMic.jsx';
import { SAMPLES } from '../i18n.js';

const MACHINE_ICON = { harvester: '🌾', tractor: '🚜', transport: '🛻' };
const TOPIC_ICON = { weather: '🌦️', price: '📈', pmkisan: '💰', insurance: '🛡️', loan: '🏦', disease: '🌿', helpline: '📞' };

/** One row in the one-stop list. Tapping it says the words for the farmer. */
function Service({ icon, label, onClick, busy }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-[17px] font-medium text-neel-900 transition hover:bg-paper-50 disabled:opacity-50"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper-200/70 text-xl" aria-hidden>{icon}</span>
        {label}
      </button>
    </li>
  );
}

export default function VoiceHome({ t, lang, session, meta, voice, onMic, send, busy, languages, onLang }) {
  const last = [...session.transcript].reverse().find((m) => m.role === 'assistant');
  const answered = session.transcript.length > 1 && last !== session.transcript[0];
  const lastUser = [...session.transcript].reverse().find((m) => m.role === 'user');
  const L = (group, id) => meta?.labels?.[group]?.[id]?.[lang] ?? meta?.labels?.[group]?.[id]?.en ?? id;
  const labour = meta?.labels?.labourWord?.[lang] ?? 'labourers';

  const groups = [
    {
      title: t.bookHelp,
      items: [
        ...['harvester', 'tractor'].map((id) => ({ id, icon: MACHINE_ICON[id], label: L('machines', id) })),
        { id: 'labour', icon: '👷', label: labour },
        { id: 'transport', icon: MACHINE_ICON.transport, label: L('machines', 'transport') },
      ],
    },
    { title: t.findOut, items: ['weather', 'price', 'pmkisan', 'insurance', 'loan'].map((id) => ({ id, icon: TOPIC_ICON[id], label: L('helpTopics', id) })) },
    { title: t.askExpert, items: ['disease', 'helpline'].map((id) => ({ id, icon: TOPIC_ICON[id], label: L('helpTopics', id) })), note: meta?.ai?.enabled ? t.aiOn : t.aiOff },
  ];

  const third = lang === 'en' ? { key: 'ta', label: 'தமிழ்', text: SAMPLES.ta } : { key: 'en', label: 'English', text: SAMPLES.en };
  const samples = [
    { key: lang, label: languages.find((l) => l.code === lang)?.name || lang, text: SAMPLES[lang] },
    { key: 'hinglish', label: 'Hinglish', text: SAMPLES.hinglish },
    third,
  ].filter((s) => s.text);

  return (
    <div className="flex flex-col items-center text-center">
      {/* hero: the farmer's voice is the whole interface */}
      <h2 className="after-draw max-w-3xl font-display text-[2.6rem] leading-[1.1] text-neel-800 sm:text-6xl">{t.tagline}</h2>
      {lang !== 'en' && <p className="after-draw mt-2 font-display text-lg italic text-mitti-600">One Voice Can Save a Harvest</p>}

      <div className="my-6 sm:my-8">
        <RangoliMic listening={voice.listening} interim={voice.interim} onClick={onMic} label={t.micCta} disabled={busy} />
      </div>
      <p className="text-2xl font-semibold text-neel-800">{voice.listening ? t.micListening : t.micCta}</p>
      <p className="mt-1 max-w-md text-mitti-600">{voice.listening && voice.interim ? `“${voice.interim}”` : t.micHint}</p>
      {!voice.supported && (
        <p className="mt-4 max-w-md rounded-2xl bg-genda-100 px-4 py-2 text-[15px] text-neel-900">
          {lang === 'hi'
            ? 'इस ब्राउज़र में आवाज़ पहचान नहीं है — नीचे वाली पट्टी में Wispr Flow से बोलकर लिखें या कोई सेवा चुनें।'
            : 'Speech recognition is not available in this browser — dictate into the bar below with Wispr Flow, or pick a service.'}
        </p>
      )}

      {/* the latest answer, right under the mic */}
      {last && (
        <div key={last.at} className={`rise mt-8 w-full max-w-2xl text-left ${answered ? 'rounded-3xl bg-paper-50 p-5 shadow-xl shadow-neel-900/5 ring-1 ring-paper-200' : 'px-2'}`}>
          {answered && lastUser && <p className="mb-2 text-[15px] font-semibold text-mitti-600">{lastUser.text}</p>}
          <p className={`text-[18px] leading-relaxed ${answered ? 'text-neel-900' : 'text-center text-mitti-700'}`}>{last.text}</p>
        </div>
      )}

      {/* one stop: everything a farmer needs, one tap or one sentence away */}
      <div className="mt-10 grid w-full max-w-5xl gap-4 text-left md:grid-cols-3">
        {groups.map((g) => (
          <section key={g.title} className="rounded-3xl bg-white/70 p-3 ring-1 ring-paper-200 backdrop-blur-sm">
            <h3 className="px-3 pb-1 pt-2 font-display text-xl text-neel-800">{g.title}</h3>
            <ul>
              {g.items.map((it) => (
                <Service key={it.id} icon={it.icon} label={it.label} busy={busy} onClick={() => send(it.label)} />
              ))}
            </ul>
            {g.note && <p className="px-3 pb-2 pt-1 text-[14px] text-mitti-600">{g.note}</p>}
          </section>
        ))}
      </div>

      {/* language: native script first */}
      <div className="mt-10 w-full max-w-3xl">
        <p className="mb-3 text-[15px] font-semibold text-mitti-600">{t.chooseLang}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {languages.map((l) => (
            <button
              key={l.code}
              onClick={() => onLang(l.code)}
              aria-pressed={l.code === lang}
              className={`rounded-full px-4 py-2 text-[16px] font-semibold transition ${
                l.code === lang ? 'bg-neel-700 text-paper-50 shadow-md' : 'bg-white/70 text-neel-800 ring-1 ring-paper-200 hover:ring-neel-500'
              }`}
            >
              {l.name}
            </button>
          ))}
        </div>
      </div>

      {/* demo requests, for judges and first-time users */}
      <div className="mt-10 w-full max-w-4xl">
        <p className="mb-3 text-[15px] font-semibold text-mitti-600">{t.samples}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {samples.map((s) => (
            <button
              key={s.key}
              disabled={busy}
              onClick={() => send(s.text)}
              className="rounded-2xl border-l-4 border-genda-500 bg-white/80 p-3 text-left text-[15px] text-neel-900 shadow-sm transition hover:bg-white disabled:opacity-50"
            >
              <span className="mb-1 block text-[13px] font-semibold text-mitti-600">{s.label}</span>
              <span className="line-clamp-3">{s.text}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-8 text-[13px] text-mitti-500">Weather data: Open-Meteo.com (CC BY 4.0)</p>
    </div>
  );
}
