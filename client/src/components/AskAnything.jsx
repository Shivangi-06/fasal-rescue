const TOPIC_ICONS = { weather: '🌦️', pmkisan: '💰', insurance: '🛡️', loan: '🏦', price: '📈', disease: '🐛', helpline: '📞' };

/** "Ask anything" — help-desk topics as tap targets; each sends the topic name, as if spoken. */
export default function AskAnything({ meta, lang, send, busy, dark = false }) {
  const topics = meta?.labels?.helpTopics;
  if (!topics) return null;
  const title = meta?.helpUi?.[lang]?.askAnything ?? meta?.helpUi?.en?.askAnything ?? 'Ask anything';
  const ai = meta?.ai;
  return (
    <div className="w-full">
      <p className={`mb-3 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold uppercase tracking-wide ${dark ? 'text-sun-100/90' : 'text-earth-700'}`}>
        ❓ {title}
        <span className={`rounded-full px-2 py-0.5 text-[11px] normal-case tracking-normal ${ai?.enabled ? 'bg-forest-500 text-cream-50' : dark ? 'bg-forest-800 text-cream-200/80' : 'bg-cream-200 text-earth-700'}`}>
          {ai?.enabled ? `AI: ${ai.provider}` : 'AI key not set · built-in answers'}
        </span>
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {Object.entries(topics).map(([id, labels]) => (
          <button
            key={id}
            disabled={busy}
            onClick={() => send(labels[lang] ?? labels.en)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
              dark ? 'border border-forest-500/60 bg-forest-800/60 text-cream-100 hover:border-sun-500' : 'border-2 border-forest-100 bg-white text-forest-800 hover:border-forest-500'
            }`}
          >
            {TOPIC_ICONS[id]} {labels[lang] ?? labels.en}
          </button>
        ))}
      </div>
    </div>
  );
}
