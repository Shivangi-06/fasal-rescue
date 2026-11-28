const TOPIC_ICONS = { weather: '🌦️', pmkisan: '💰', insurance: '🛡️', loan: '🏦', price: '📈', disease: '🌿', helpline: '📞' };

/** "Ask anything" — help-desk topics as tap targets; each sends the topic name, as if spoken. */
export default function AskAnything({ meta, lang, send, busy, dark = false }) {
  const topics = meta?.labels?.helpTopics;
  if (!topics) return null;
  const title = meta?.helpUi?.[lang]?.askAnything ?? meta?.helpUi?.en?.askAnything ?? 'Ask anything';
  const ai = meta?.ai;
  return (
    <div className="w-full">
      <p className={`mb-3 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold ${dark ? 'text-genda-100/90' : 'text-mitti-700'}`}>
        ❓ {title}
        <span className={`rounded-full px-2 py-0.5 text-[11px] ${ai?.enabled ? 'bg-neel-500 text-paper-50' : dark ? 'bg-neel-800 text-paper-200/80' : 'bg-paper-200 text-mitti-700'}`}>
          {ai?.enabled ? `AI: ${ai.provider}` : 'Built-in answers (AI key not set)'}
        </span>
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {Object.entries(topics).map(([id, labels]) => (
          <button
            key={id}
            disabled={busy}
            onClick={() => send(labels[lang] ?? labels.en)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
              dark ? 'border border-neel-500/60 bg-neel-800/60 text-paper-100 hover:border-genda-500' : 'border-2 border-neel-100 bg-white text-neel-800 hover:border-neel-500'
            }`}
          >
            {TOPIC_ICONS[id]} {labels[lang] ?? labels.en}
          </button>
        ))}
      </div>
    </div>
  );
}
