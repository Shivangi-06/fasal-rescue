import Mark from './Mark.jsx';

/** Quiet header: brand on the left, language and controls on the right. */
export default function Header({ t, lang, languages, onLang, muted, onMute, onReset }) {
  const pill = 'rounded-full bg-white px-3 py-2 text-[15px] font-medium text-mitti-700 shadow-sm ring-1 ring-paper-200 hover:ring-hara-500';
  return (
    <header>
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 sm:gap-3 md:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="shrink-0"><Mark size={38} /></span>
          <span className="whitespace-nowrap text-lg font-semibold text-mitti-700 sm:text-xl">Fasal Rescue</span>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <label className="relative flex items-center rounded-full bg-white pl-3 text-[15px] font-medium text-mitti-700 shadow-sm ring-1 ring-paper-200 hover:ring-hara-500">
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
