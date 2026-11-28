import Mark from './Mark.jsx';

/** Green app bar. On the home screen it flows into the green hero below it. */
export default function Header({ t, lang, languages, onLang, muted, onMute, onReset }) {
  const pill = 'rounded-full bg-white/15 px-3 py-2 text-[15px] font-semibold text-white hover:bg-white/25';
  return (
    <header className="bg-hara-700 text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3 sm:gap-3 md:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Mark size={40} onGreen />
          <div className="leading-tight">
            <h1 className="whitespace-nowrap text-lg font-bold sm:text-2xl">Fasal Rescue</h1>
            <p className="hidden text-sm text-hara-100 sm:block">{t.tagline}</p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <label className="relative flex items-center rounded-full bg-white/15 pl-3 text-[15px] font-semibold text-white hover:bg-white/25">
            <span aria-hidden>🌐</span>
            <span className="sr-only">{t.chooseLang}</span>
            <select
              value={lang}
              onChange={(e) => onLang(e.target.value)}
              className="cursor-pointer appearance-none bg-transparent py-2 pl-2 pr-8 outline-none [&>option]:text-mitti-700"
              aria-label={t.chooseLang}
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code} title={l.english}>{l.name}</option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 text-xs" aria-hidden>▾</span>
          </label>
          <button onClick={onMute} className={pill} aria-pressed={!muted} title={muted ? t.voiceOff : t.voiceOn}>
            {muted ? '🔇' : '🔊'}<span className="ml-1 hidden md:inline">{muted ? t.voiceOff : t.voiceOn}</span>
          </button>
          <button onClick={onReset} className={pill} title={t.newRequest}>
            ↺<span className="ml-1 hidden md:inline">{t.newRequest}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
