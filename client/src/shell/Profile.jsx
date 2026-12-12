import { useEffect, useState } from 'react';
import { Mic, AudioLines, Globe, BookOpen, Repeat, LogOut, Trash2, Check, ShieldCheck, Sparkles, Volume2, VolumeX, RotateCcw, Square } from 'lucide-react';
import { voiceSupport, speak, stopSpeaking, replayLast, lastSpoken, getRate, setRate, isVoiceOn, setVoiceOn } from '../speech.js';
import { voiceWords } from './voiceWords.js';
import WisprKit from '../components/WisprKit.jsx';
import { words } from './words.js';

/** Profile: who he is, his language and voice, help, and the ways out. */
export default function Profile({ lang, profile, onProfile, languages = [], more = [], speakLang, onLang, wispr, meta, onSwitchRole, onForget, onLogout }) {
  const w = words(lang);
  const [name, setName] = useState(profile?.name || '');
  const [village, setVillage] = useState(profile?.village || '');
  const [saved, setSaved] = useState(false);
  const [kit, setKit] = useState(false);
  const [ask, setAsk] = useState(null); // 'forget' | 'logout'
  const [q, setQ] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const others = more.filter((l) => !l.native);
  const row = 'flex w-full items-center gap-3 px-4 py-3.5 text-left text-[16px] font-medium text-mitti-700 hover:bg-paper-100';
  return (
    <div className="mx-auto w-full max-w-2xl">
      <h1 className="font-display text-[2rem] font-semibold text-mitti-700">{w.profileTitle}</h1>

      <form className="mt-5 rounded-[24px] bg-white p-4 ring-1 ring-paper-200" onSubmit={(e) => { e.preventDefault(); onProfile({ name: name.trim(), village: village.trim() }); setSaved(true); setTimeout(() => setSaved(false), 1800); }}>
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-hara-600 text-2xl font-bold text-white" aria-hidden>{(name || w.guest).slice(0, 1)}</span>
          <div className="min-w-0">
            <p className="truncate text-[19px] font-semibold text-mitti-700">{name || w.guest}</p>
            {village && <p className="truncate text-[15px] text-mitti-500">{village}</p>}
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={w.name} aria-label={w.name} maxLength={40} className="rounded-2xl bg-paper-100 px-4 py-3 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-hara-500" />
          <input value={village} onChange={(e) => setVillage(e.target.value)} placeholder={w.village} aria-label={w.village} maxLength={60} className="rounded-2xl bg-paper-100 px-4 py-3 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-hara-500" />
        </div>
        <button type="submit" className="mt-3 inline-flex items-center gap-2 rounded-full bg-hara-600 px-5 py-2.5 text-[16px] font-semibold text-white">{saved ? <><Check size={16} />{w.saved}</> : w.save}</button>
      </form>

      <div className="mt-4 rounded-[24px] bg-white p-4 ring-1 ring-paper-200">
        <label className="flex items-center gap-3 text-[16px] font-semibold text-mitti-700"><Globe size={18} aria-hidden />{w.lang}
          <select value={speakLang || lang} onChange={(e) => onLang(e.target.value)} className="ml-auto rounded-full bg-paper-100 px-4 py-2 text-[16px] ring-1 ring-paper-200">
            {languages.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </label>
        {others.length > 0 && (
          <div className="mt-3">
            <button type="button" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen} className="text-[15px] font-semibold text-lilac-600">🌐 {lang === 'en' ? `${others.length} more languages through Wispr Flow` : `Wispr Flow से ${others.length} और भाषाएं`}</button>
            {moreOpen && (
              <div className="mt-2">
                <p className="text-[14px] text-mitti-500">{lang === 'en' ? 'Speak any of these; Bolo Kisan answers in the same language (needs the AI key).' : 'इनमें से किसी में बोलिए; बोलो किसान उसी भाषा में जवाब देगा (AI key चाहिए)।'}</p>
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={lang === 'en' ? 'Search: Malayalam, Urdu, Swahili…' : 'खोजिए: मलयालम, उर्दू, Swahili…'} aria-label="Search languages" className="mt-2 w-full rounded-2xl bg-paper-100 px-4 py-2.5 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-lilac-600" />
                <div className="mt-2 flex max-h-56 flex-wrap gap-2 overflow-y-auto">
                  {others.filter((l) => !q || `${l.name} ${l.en}`.toLowerCase().includes(q.toLowerCase())).map((l) => (
                    <button key={l.code} type="button" onClick={() => onLang(l.code)} aria-pressed={l.code === speakLang} className={`rounded-full px-3 py-1.5 text-[15px] ${l.code === speakLang ? 'bg-lilac-600 text-white' : 'bg-paper-100 text-mitti-700 hover:bg-lilac-100'}`}>{l.name}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <p className="mt-4 text-[16px] font-semibold text-mitti-700">{w.voice}</p>
        <div role="radiogroup" className="mt-2 grid grid-cols-2 gap-2">
          {[[false, w.mic, Mic], [true, w.wispr, AudioLines]].map(([on, label, Icon]) => (
            <button key={String(on)} type="button" role="radio" aria-checked={wispr.on === on} onClick={() => wispr.set(on)}
              className={`flex items-center justify-center gap-2 rounded-2xl py-3 text-[16px] font-semibold ring-1 ${wispr.on === on ? (on ? 'bg-lilac-600 text-white ring-lilac-600' : 'bg-hara-600 text-white ring-hara-600') : 'bg-paper-100 text-mitti-700 ring-paper-200'}`}>
              <Icon size={18} aria-hidden />{label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setKit((k) => !k)} className="mt-3 inline-flex items-center gap-2 text-[15px] font-semibold text-lilac-600"><Sparkles size={16} aria-hidden />{w.kit}</button>
        {kit && <div className="mt-3"><WisprKit lang={lang} apiOn={!!meta?.wispr?.enabled} onClose={() => setKit(false)} /></div>}
      </div>

      <VoiceSettings lang={speakLang || lang} />

      <div className="mt-4 overflow-hidden rounded-[24px] bg-white ring-1 ring-paper-200">
        <a href="/?tour=1" className={row}><BookOpen size={18} aria-hidden />{w.tour}</a>
        <a href="/story" className={row}><BookOpen size={18} aria-hidden />{w.story}</a>
        {onSwitchRole && <button type="button" onClick={onSwitchRole} className={row}><Repeat size={18} aria-hidden />{w.role}</button>}
        <button type="button" onClick={() => setAsk('forget')} className={row}><Trash2 size={18} aria-hidden />{w.forget}</button>
        <button type="button" onClick={() => setAsk('logout')} className={`${row} font-semibold text-kumkum-600`}><LogOut size={18} aria-hidden />{w.logout}</button>
      </div>
      {ask && (
        <div className="rise mt-3 rounded-[24px] bg-kumkum-100 p-4" role="alertdialog">
          <p className="text-[15px] text-mitti-700">{ask === 'forget' ? w.forgetSure : (lang === 'en' ? 'Log out? Your name and settings will be removed from this device.' : 'लॉग आउट करें? इस फ़ोन से आपका नाम और सेटिंग हट जाएंगी।')}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => { const a = ask; setAsk(null); a === 'forget' ? onForget() : onLogout(); }} className="flex-1 rounded-full bg-kumkum-600 py-2.5 text-[15px] font-semibold text-white">{ask === 'forget' ? w.yes : w.logout}</button>
            <button type="button" onClick={() => setAsk(null)} className="flex-1 rounded-full bg-white py-2.5 text-[15px] font-semibold text-mitti-700">{w.no}</button>
          </div>
        </div>
      )}
      <p className="mt-5 flex items-center gap-2 text-[14px] text-mitti-500"><ShieldCheck size={16} className="text-hara-600" aria-hidden />{w.privacy}</p>
    </div>
  );
}

/** Voice output: does this device speak his language, and simple controls. */
function VoiceSettings({ lang }) {
  const v = voiceWords(lang);
  const [sup, setSup] = useState(null);
  const [on, setOn] = useState(isVoiceOn());
  const [rate, setR] = useState(getRate());
  const [failed, setFailed] = useState(false);
  useEffect(() => { let off = false; setSup(null); voiceSupport(lang).then((s) => !off && setSup(s)); return () => { off = true; }; }, [lang]);
  const status = !sup ? '…' : sup.via === 'device' ? v.device : sup.via === 'server' ? v.server : sup.via === 'approx' ? v.approx : `${v.none} ${v.help}`;
  const ok = sup && sup.via !== 'none';
  const test = () => { setFailed(false); speak(v.preview, lang, null, { onFail: () => setFailed(true) }); };
  const speeds = [[0.8, v.slow], [1, v.normal], [1.2, v.fast]];
  const btn = 'inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[15px] font-semibold ring-1 ring-paper-200 hover:ring-hara-500 disabled:opacity-40';
  return (
    <section className="mt-4 rounded-[24px] bg-white p-4 ring-1 ring-paper-200" aria-labelledby="voice-h" lang={lang}>
      <div className="flex items-center gap-3">
        <h2 id="voice-h" className="flex items-center gap-2 text-[16px] font-semibold text-mitti-700"><Volume2 size={18} aria-hidden />{v.title}</h2>
        <button type="button" role="switch" aria-checked={on} onClick={() => { setVoiceOn(!on); setOn(!on); }}
          className={`ml-auto rounded-full px-4 py-2 text-[15px] font-semibold ${on ? 'bg-hara-600 text-white' : 'bg-paper-100 text-mitti-600 ring-1 ring-paper-200'}`}>{on ? v.on : v.off}</button>
      </div>
      <p className={`mt-3 flex items-start gap-2 rounded-2xl px-3 py-2 text-[15px] ${ok ? 'bg-hara-100 text-hara-800' : 'bg-genda-100 text-mitti-700'}`} role="status">
        {ok ? <Volume2 size={16} className="mt-0.5 shrink-0" aria-hidden /> : <VolumeX size={16} className="mt-0.5 shrink-0" aria-hidden />}
        <span>{status}{sup?.voice ? <span className="block text-[13px] opacity-75">{sup.voice}</span> : null}</span>
      </p>
      {failed && <p className="mt-2 text-[14px] text-kumkum-600" role="alert">{v.none} {v.help}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={test} disabled={!on} className={`${btn} bg-hara-600 text-white ring-hara-600`}><Volume2 size={16} aria-hidden />{v.test}</button>
        <button type="button" onClick={() => replayLast()} disabled={!on || !lastSpoken()} className={btn}><RotateCcw size={16} aria-hidden />{v.replay}</button>
        <button type="button" onClick={stopSpeaking} className={btn}><Square size={14} aria-hidden />{v.stop}</button>
      </div>
      <div className="mt-4">
        <p className="text-[15px] font-semibold text-mitti-700">{v.speed}</p>
        <div role="radiogroup" aria-label={v.speed} className="mt-2 grid grid-cols-3 gap-1 rounded-full bg-paper-100 p-1">
          {speeds.map(([r, label]) => (
            <button key={r} type="button" role="radio" aria-checked={Math.abs(rate - r) < 0.05} onClick={() => { setRate(r); setR(r); }}
              className={`rounded-full py-2 text-[15px] font-semibold ${Math.abs(rate - r) < 0.05 ? 'bg-white text-hara-800 shadow-sm' : 'text-mitti-600'}`}>{label}</button>
          ))}
        </div>
      </div>
    </section>
  );
}

