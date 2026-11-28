export default function Header({ t, lang, onLang, muted, onMute, onReset }) {
  return (
    <header className="flex items-center gap-3 px-4 pt-4 md:px-6">
      <div className="flex items-center gap-2.5">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-700 text-2xl shadow-md shadow-forest-900/20" aria-hidden>🌾</div>
        <div className="leading-tight">
          <h1 className="font-display text-xl font-bold text-forest-800">Fasal Rescue</h1>
          <p className="text-xs text-earth-700">{lang === 'hi' ? 'फसल रेस्क्यू · झारखंड पायलट' : 'Jharkhand pilot'}</p>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <div className="flex rounded-full bg-cream-200 p-1 text-sm font-semibold" role="group" aria-label="Language">
          {[['hi', 'हिंदी'], ['en', 'English']].map(([code, label]) => (
            <button
              key={code}
              onClick={() => onLang(code)}
              aria-pressed={lang === code}
              className={`rounded-full px-3 py-1.5 transition ${lang === code ? 'bg-forest-700 text-cream-50 shadow' : 'text-forest-800 hover:bg-cream-100'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <button onClick={onMute} className="rounded-full bg-cream-200 px-3 py-2 text-sm font-semibold hover:bg-cream-50" aria-pressed={!muted} title={muted ? t.voiceOff : t.voiceOn}>
          {muted ? '🔇' : '🔊'}<span className="ml-1 hidden sm:inline">{muted ? t.voiceOff : t.voiceOn}</span>
        </button>
        <button onClick={onReset} className="rounded-full bg-cream-200 px-3 py-2 text-sm font-semibold hover:bg-cream-50" title={t.newRequest}>
          ↺<span className="ml-1 hidden sm:inline">{t.newRequest}</span>
        </button>
      </div>
    </header>
  );
}
