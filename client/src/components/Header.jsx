export default function Header({ t, lang, languages, onLang, muted, onMute, onReset }) {
  return (
    <header className="flex items-center gap-3 px-4 pt-4 md:px-6">
      <div className="flex items-center gap-2.5">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-700 text-2xl shadow-md shadow-forest-900/20" aria-hidden>🌾</div>
        <div className="leading-tight">
          <h1 className="font-display text-xl font-bold text-forest-800">Fasal Rescue</h1>
          <p className="hidden text-xs text-earth-700 sm:block">{t.tagline}</p>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <label className="relative flex items-center rounded-full bg-cream-200 pl-3 text-sm font-semibold text-forest-800">
          <span aria-hidden>🌐</span>
          <span className="sr-only">{t.chooseLang}</span>
          <select
            value={lang}
            onChange={(e) => onLang(e.target.value)}
            className="cursor-pointer appearance-none bg-transparent py-2 pl-2 pr-7 outline-none"
            aria-label={t.chooseLang}
          >
            {languages.map((l) => (
              <option key={l.code} value={l.code}>{l.name}{l.code !== 'en' ? ` · ${l.english}` : ''}</option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 text-xs" aria-hidden>▾</span>
        </label>
        <button onClick={onMute} className="rounded-full bg-cream-200 px-3 py-2 text-sm font-semibold hover:bg-cream-50" aria-pressed={!muted} title={muted ? t.voiceOff : t.voiceOn}>
          {muted ? '🔇' : '🔊'}<span className="ml-1 hidden md:inline">{muted ? t.voiceOff : t.voiceOn}</span>
        </button>
        <button onClick={onReset} className="rounded-full bg-cream-200 px-3 py-2 text-sm font-semibold hover:bg-cream-50" title={t.newRequest}>
          ↺<span className="ml-1 hidden md:inline">{t.newRequest}</span>
        </button>
      </div>
    </header>
  );
}
