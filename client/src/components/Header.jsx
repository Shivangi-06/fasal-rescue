import { Globe, House, RotateCcw, UserRound, Volume2, VolumeX } from 'lucide-react';
import Mark from './Mark.jsx';

/** Quiet header: brand on the left, language and controls on the right. */
export default function Header({ more = [], t, lang, languages, onLang, muted, onMute, onReset, onSwitchRole, onHome = null, homeLabel = 'होम' }) {
  const pill = 'inline-flex items-center gap-0.5 rounded-full bg-white px-2.5 py-2 sm:px-3 text-[15px] font-medium text-mitti-700 shadow-sm ring-1 ring-paper-200 hover:ring-hara-500';
  return (
    <header>
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 sm:gap-3 md:px-6">
        <button type="button" onClick={onHome || undefined} disabled={!onHome} aria-label={homeLabel} className="flex min-w-0 items-center gap-2 rounded-full disabled:cursor-default">
          <span className="shrink-0"><Mark size={34} /></span>
          <span className="hidden whitespace-nowrap text-base font-semibold text-mitti-700 min-[430px]:inline sm:text-lg">Bolo Kisan</span>
        </button>
        {onHome && (
          <button type="button" onClick={onHome} className="inline-flex items-center gap-1.5 rounded-full bg-hara-600 px-3 py-2 text-[15px] font-semibold text-white shadow-sm hover:bg-hara-700">
            <House size={17} strokeWidth={2} aria-hidden /><span>{homeLabel}</span>
          </button>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <label className="relative flex items-center rounded-full bg-white pl-3 text-[15px] font-medium text-mitti-700 shadow-sm ring-1 ring-paper-200 hover:ring-hara-500">
            <Globe size={16} strokeWidth={1.75} className="hidden text-mitti-500 sm:inline" aria-hidden />
            <span className="sr-only">{t.chooseLang}</span>
            <select
              value={lang}
              onChange={(e) => onLang(e.target.value)}
              className="w-[6.5rem] cursor-pointer appearance-none truncate bg-transparent py-2 pl-1 pr-7 outline-none sm:w-36 sm:pl-2 sm:pr-8"
              aria-label={t.chooseLang}
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code} title={l.english}>{l.name}</option>
              ))}
              {more.length > 0 && (
                <optgroup label="Wispr Flow · 100+">
                  {more.filter((l) => !l.native).map((l) => <option key={l.code} value={l.code} title={l.en}>{l.name} · {l.en}</option>)}
                </optgroup>
              )}
            </select>
            <span className="pointer-events-none absolute right-3 text-xs text-mitti-500" aria-hidden>▾</span>
          </label>
          <button onClick={onMute} className={pill} aria-pressed={!muted} title={muted ? t.voiceOff : t.voiceOn}>
            {muted ? <VolumeX size={18} strokeWidth={1.75} aria-hidden /> : <Volume2 size={18} strokeWidth={1.75} aria-hidden />}<span className="ml-1 hidden md:inline">{muted ? t.voiceOff : t.voiceOn}</span>
          </button>
          {onSwitchRole && (
            <button onClick={onSwitchRole} className={pill} title={lang === 'en' ? 'Switch: farmer, provider or Kisan Mitra' : 'भूमिका बदलें: किसान, मशीन वाला या किसान मित्र'}>
              <UserRound size={18} strokeWidth={1.75} aria-hidden /><span className="ml-1 hidden md:inline">{lang === 'en' ? 'Switch' : 'बदलें'}</span>
            </button>
          )}
          <button onClick={onReset} className={pill} title={t.newRequest}>
            <RotateCcw size={17} strokeWidth={1.75} aria-hidden /><span className="ml-1 hidden md:inline">{t.newRequest}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
