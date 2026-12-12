import { useEffect, useRef, useState } from 'react';
import { Globe, House, LogOut, Repeat, RotateCcw, UserRound, Volume2, VolumeX } from 'lucide-react';
import Mark from './Mark.jsx';

/** Quiet header: brand on the left, language and controls on the right. */
export default function Header({ more = [], t, lang, languages, onLang, muted, onMute, onReset, onSwitchRole, onLogout = null, profile = null, onHome = null, homeLabel = 'होम' }) {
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
          {(onSwitchRole || onLogout) && <ProfileMenu pill={pill} lang={lang} profile={profile} onSwitchRole={onSwitchRole} onLogout={onLogout} />}
          {onReset && <button onClick={onReset} className={pill} title={t.newRequest}>
            <RotateCcw size={17} strokeWidth={1.75} aria-hidden /><span className="ml-1 hidden md:inline">{t.newRequest}</span>
          </button>}
        </div>
      </div>
    </header>
  );
}

const PM = {
  hi: { me: 'प्रोफ़ाइल', guest: 'मेहमान किसान', switch: 'भूमिका बदलें', logout: 'लॉग आउट', sure: 'लॉग आउट करें? इस फ़ोन से आपका नाम और सेटिंग हट जाएंगी।', yes: 'हां, लॉग आउट', no: 'रहने दें' },
  en: { me: 'Profile', guest: 'Guest farmer', switch: 'Switch role', logout: 'Log out', sure: 'Log out? Your name and settings will be removed from this device.', yes: 'Yes, log out', no: 'Cancel' },
};

/** The person icon: who is signed in, switch role, log out (with a one-tap confirm). */
function ProfileMenu({ pill, lang, profile, onSwitchRole, onLogout }) {
  const w = PM[lang === 'en' ? 'en' : 'hi'];
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current?.contains(e.target)) { setOpen(false); setAsk(false); } };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); setAsk(false); } };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const name = profile?.name || w.guest;
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className={pill} aria-haspopup="menu" aria-expanded={open} aria-label={w.me}>
        <UserRound size={18} strokeWidth={1.75} aria-hidden /><span className="ml-1 hidden max-w-[7rem] truncate md:inline">{profile?.name || w.me}</span>
      </button>
      {open && (
        <div role="menu" className="rise absolute right-0 z-40 mt-2 w-72 rounded-3xl bg-white p-3 text-left shadow-xl ring-1 ring-paper-200">
          <div className="flex items-center gap-3 rounded-2xl bg-paper-100 p-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-hara-600 text-lg font-bold text-white" aria-hidden>{name.slice(0, 1)}</span>
            <span className="min-w-0">
              <span className="block truncate text-[16px] font-semibold text-mitti-700">{name}</span>
              {profile?.village && <span className="block truncate text-[14px] text-mitti-500">{profile.village}</span>}
            </span>
          </div>
          {!ask ? (
            <div className="mt-2 grid gap-1">
              {onSwitchRole && (
                <button type="button" role="menuitem" onClick={() => { setOpen(false); onSwitchRole(); }} className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[16px] font-medium text-mitti-700 hover:bg-paper-100">
                  <Repeat size={18} aria-hidden /> {w.switch}
                </button>
              )}
              {onLogout && (
                <button type="button" role="menuitem" onClick={() => setAsk(true)} className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[16px] font-semibold text-kumkum-600 hover:bg-kumkum-100">
                  <LogOut size={18} aria-hidden /> {w.logout}
                </button>
              )}
            </div>
          ) : (
            <div className="mt-3 px-1">
              <p className="text-[15px] text-mitti-600">{w.sure}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => { setOpen(false); setAsk(false); onLogout(); }} className="flex-1 rounded-full bg-kumkum-600 py-2.5 text-[15px] font-semibold text-white">{w.yes}</button>
                <button type="button" onClick={() => setAsk(false)} className="flex-1 rounded-full bg-paper-100 py-2.5 text-[15px] font-semibold text-mitti-700">{w.no}</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
