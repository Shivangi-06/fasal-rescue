import Mark from './Mark.jsx';

export default function Header({ t, lang, languages, onLang, muted, onMute, onReset }) {
  return (
    <header>
      <div className="flex items-center gap-2 px-3 pb-3 pt-4 sm:gap-3 md:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Mark size={42} />
          <div className="leading-tight">
            <h1 className="font-display text-xl text-neel-800 sm:text-2xl">Fasal Rescue</h1>
            <p className="hidden text-sm text-mitti-600 sm:block">{t.tagline}</p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <label className="relative flex items-center rounded-full border border-paper-200 bg-paper-50 pl-3 text-[15px] font-semibold text-neel-800 shadow-sm">
            <span aria-hidden>🌐</span>
            <span className="sr-only">{t.chooseLang}</span>
            <select
              value={lang}
              onChange={(e) => onLang(e.target.value)}
              className="cursor-pointer appearance-none bg-transparent py-2 pl-2 pr-8 outline-none"
              aria-label={t.chooseLang}
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code} title={l.english}>{l.name}</option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 text-xs text-mitti-500" aria-hidden>▾</span>
          </label>
          <button onClick={onMute} className="rounded-full border border-paper-200 bg-paper-50 px-3 py-2 text-[15px] font-semibold text-neel-800 shadow-sm hover:bg-white" aria-pressed={!muted} title={muted ? t.voiceOff : t.voiceOn}>
            {muted ? '🔇' : '🔊'}<span className="ml-1 hidden md:inline">{muted ? t.voiceOff : t.voiceOn}</span>
          </button>
          <button onClick={onReset} className="rounded-full border border-paper-200 bg-paper-50 px-3 py-2 text-[15px] font-semibold text-neel-800 shadow-sm hover:bg-white" title={t.newRequest}>
            ↺<span className="ml-1 hidden md:inline">{t.newRequest}</span>
          </button>
        </div>
      </div>
      <div className="toran opacity-80" aria-hidden />
    </header>
  );
}
