// Visual answers for the farmer's other needs. Big numbers, colours and pictures
// carry the meaning; every card can be read aloud, and letters can be shared,
// printed, or changed by speaking into them with Wispr Flow.
import { useEffect, useRef, useState } from 'react';
import { translate, canTranslate, TRANSLATABLE, LANG_NAMES } from '../translate.js';
import SeekhoCard from './Seekho.jsx';

const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
const T = {
  hi: {
    timeLeft: 'क्लेम के लिए बचा समय', late: '72 घंटे बीत गए, फिर भी आज ही फ़ोन करें', call: 'फ़ोन करें', steps: 'अभी क्या करें', letter: 'आपकी अर्ज़ी',
    share: 'WhatsApp पर भेजें', print: 'प्रिंट करें', copy: 'कॉपी करें', copied: 'कॉपी हो गया', listen: 'सुनिए',
    editWispr: 'कुछ बदलना है? अर्ज़ी पर क्लिक करके Wispr Flow से बोलिए, या टाइप कीजिए।', to: 'किसको देनी है',
    earned: 'कमाई', spent: 'खर्च', net: 'बचत', loan: 'उधार लिया', recent: 'हाल की एंट्री', sale: 'बिक्री', expense: 'खर्च', lent: 'उधार दिया', loanE: 'उधार लिया',
    call108: '108 पर फ़ोन करें', ambulance: 'एंबुलेंस मुफ़्त है', score: 'स्कोर', badge: 'बैज मिला', question: 'सवाल', of: 'में से', learnMore: 'अगला पाठ चुनिए',
    levels: { red: 'तुरंत मदद', amber: 'आज ही ध्यान दें', green: 'घर पर देखभाल' }, acres: 'एकड़',
    inLang: 'किस भाषा में चाहिए?', why: 'क्यों', whatNow: 'अब क्या करें', fraud: { red: 'धोखा!', amber: 'सावधान', green: 'ठीक लगता है' },
    msp: 'सरकारी समर्थन मूल्य (MSP)', offered: 'व्यापारी का भाव', perQ: 'प्रति क्विंटल', less: 'कम', loss: 'आपका नुकसान', fair: 'ठीक भाव', billOk: 'हिसाब सही है', billShort: 'पैसे कम मिले',
    should: 'बनते हैं', got: 'मिले', report: 'शिकायत करें',
    cmd: '🪄 Command Mode से बदलें', cmdHint: 'अर्ज़ी चुन ली गई है। Wispr Flow की Command Mode कुंजी दबाकर बोलिए:', cmdEx: ['इसे और विनम्र बनाओ', 'Translate this into English', 'इसे छोटा करो'],
    whisperTrader: '🤫 व्यापारी पास में है? Wispr Flow में धीरे फुसफुसाकर बोलिए (Whisper Mode), वह सुन नहीं पाएगा।', whisperHealth: '🤫 रात है या अस्पताल में हैं? Wispr Flow में धीरे फुसफुसाकर बोलिए (Whisper Mode)।',
  },
  en: {
    timeLeft: 'Time left to claim', late: '72 hours have passed. Still call today', call: 'Call', steps: 'What to do now', letter: 'Your letter',
    share: 'Send on WhatsApp', print: 'Print', copy: 'Copy', copied: 'Copied', listen: 'Listen',
    editWispr: 'Need a change? Click the letter and speak with Wispr Flow, or type.', to: 'Give it to',
    earned: 'Earned', spent: 'Spent', net: 'Balance', loan: 'Borrowed', recent: 'Recent entries', sale: 'Sale', expense: 'Expense', lent: 'Lent', loanE: 'Borrowed',
    call108: 'Call 108', ambulance: 'The ambulance is free', score: 'Score', badge: 'Badge earned', question: 'Question', of: 'of', learnMore: 'Pick the next lesson',
    levels: { red: 'Get help now', amber: 'Act today', green: 'Care at home' }, acres: 'acres',
    inLang: 'Which language?', why: 'Why', whatNow: 'What to do now', fraud: { red: 'Fraud!', amber: 'Careful', green: 'Looks OK' },
    msp: 'Government support price (MSP)', offered: "Trader's price", perQ: 'per quintal', less: 'less', loss: 'Your loss', fair: 'Fair price', billOk: 'The bill is right', billShort: 'You were paid less',
    should: 'Should be', got: 'You got', report: 'Report',
    cmd: '🪄 Change with Command Mode', cmdHint: 'The letter is selected. Hold the Wispr Flow Command Mode key and say:', cmdEx: ['Make this more polite', 'Translate this into Hindi', 'Make it shorter'],
    whisperTrader: "🤫 Trader standing nearby? Whisper into Wispr Flow (Whisper Mode) so he can't hear.", whisperHealth: '🤫 Night time or at a hospital? Whisper into Wispr Flow (Whisper Mode).',
  },
};
const tr = (lang) => T[lang] || T.hi;

function Countdown({ deadlineAt }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const s = Math.max(0, Math.floor((deadlineAt - now) / 1000));
  const pad = (n) => String(n).padStart(2, '0');
  return <span className="tabular-nums">{pad(Math.floor(s / 3600))}:{pad(Math.floor((s % 3600) / 60))}:{pad(s % 60)}</span>;
}

function CallButton({ number, label, tone = 'red', big }) {
  return (
    <a href={`tel:${number}`} className={`inline-flex items-center gap-3 rounded-full font-bold text-white shadow-lg transition active:scale-95 ${big ? 'h-16 px-7 text-2xl' : 'h-12 px-5 text-lg'} ${tone === 'red' ? 'bg-kumkum-600 shadow-kumkum-600/30 hover:brightness-110' : 'bg-hara-600 hover:bg-hara-700'}`}>
      <span aria-hidden>📞</span>{label} {number}
    </a>
  );
}

/** A letter the farmer can hear, share, print, copy, and change by voice (Wispr Flow) or typing. */
export function Letter({ text, lang, onSpeak, title }) {
  const t = tr(lang);
  const [body, setBody] = useState(text);
  const [copied, setCopied] = useState(false);
  const [inLang, setInLang] = useState(lang);
  const [cmd, setCmd] = useState(false);
  const box = useRef(null);
  const selectForCommand = () => { const el = box.current; if (!el) return; el.focus(); el.select(); setCmd(true); };
  const [working, setWorking] = useState(false);
  useEffect(() => { setBody(text); setInLang(lang); }, [text, lang]);
  const switchLang = async (l) => {
    if (l === inLang) return;
    setWorking(true);
    const out = l === lang ? text : await translate(text, lang, l);
    setWorking(false);
    if (out) { setBody(out); setInLang(l); }
  };
  const print = () => {
    const w = window.open('', '_blank', 'width=720,height=900');
    if (!w) return;
    w.document.write(`<pre style="font:18px/1.7 'Noto Sans Devanagari',system-ui,sans-serif;white-space:pre-wrap;padding:48px;max-width:640px">${body.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</pre>`);
    w.document.close();
    w.focus();
    w.print();
  };
  const copy = async () => { try { await navigator.clipboard.writeText(body); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ } };
  return (
    <div className="mt-5">
      <p className="mb-2 text-[15px] font-semibold text-mitti-500">{title || t.letter}</p>
      {canTranslate() && (
        <div className="mb-2 flex flex-wrap items-center gap-1.5" role="group" aria-label={t.inLang}>
          <span className="mr-1 text-[14px] text-mitti-500">{t.inLang}</span>
          {TRANSLATABLE.map((l) => (
            <button key={l} type="button" onClick={() => switchLang(l)} aria-pressed={inLang === l} disabled={working}
              className={`rounded-full px-3 py-1 text-[14px] font-semibold ${inLang === l ? 'bg-mitti-700 text-white' : 'bg-white ring-1 ring-paper-200'}`}>{LANG_NAMES[l]}</button>
          ))}
        </div>
      )}
      <textarea ref={box} value={body} onChange={(e) => setBody(e.target.value)} onBlur={() => setTimeout(() => setCmd(false), 300)} rows={Math.min(16, body.split('\n').length + 2)} aria-label={title || t.letter}
        className="w-full resize-y rounded-2xl bg-paper-100 p-4 font-[inherit] text-[16px] leading-relaxed text-mitti-700 outline-none ring-1 ring-paper-200 focus:ring-2 focus:ring-lilac-600" />
      <p className="mt-1 flex items-center gap-1.5 text-[14px] text-mitti-500"><span className="h-2 w-2 rounded-full bg-lilac-600" aria-hidden />{t.editWispr}</p>
      {cmd && (
        <div className="mt-2 rounded-2xl bg-lilac-600 p-3 text-white" aria-live="polite">
          <p className="text-[14px] font-semibold">{t.cmdHint}</p>
          <div className="mt-2 flex flex-wrap gap-2">{t.cmdEx.map((x) => <span key={x} className="rounded-full bg-white/20 px-3 py-1 text-[14px]">“{x}”</span>)}</div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={selectForCommand} className="h-11 rounded-full bg-lilac-600 px-4 font-semibold text-white">{t.cmd}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(body)}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#25D366] px-4 font-semibold text-white">💬 {t.share}</a>
        <button type="button" onClick={print} className="h-11 rounded-full bg-white px-4 font-semibold ring-1 ring-paper-200 hover:ring-hara-500">🖨️ {t.print}</button>
        <button type="button" onClick={copy} className="h-11 rounded-full bg-white px-4 font-semibold ring-1 ring-paper-200 hover:ring-hara-500">{copied ? `✓ ${t.copied}` : `📋 ${t.copy}`}</button>
        {onSpeak && <button type="button" onClick={() => onSpeak(body, inLang)} className="h-11 rounded-full bg-white px-4 font-semibold ring-1 ring-paper-200 hover:ring-hara-500">🔊 {t.listen}</button>}
      </div>
    </div>
  );
}

function ClaimCard({ c, lang, onSpeak }) {
  const t = tr(lang);
  const late = c.hoursLeft <= 0;
  return (
    <div>
      <div className={`rounded-3xl p-5 ${late ? 'bg-paper-100' : 'bg-kumkum-100'}`}>
        <p className="text-[15px] font-semibold text-kumkum-600">⏰ {late ? t.late : t.timeLeft}</p>
        {!late && <p className="font-display text-6xl font-bold tracking-tight text-kumkum-600 sm:text-7xl"><Countdown deadlineAt={c.deadlineAt} /></p>}
        <p className="mt-2 text-lg">🌾 {c.cropName} · {c.acres} {t.acres} · {c.causeLabel}{c.village ? ` · 📍 ${c.village}` : ''}</p>
        <div className="mt-4"><CallButton number={c.call} label={t.call} big /></div>
      </div>
      <Steps title={t.steps} steps={c.steps} />
      <Letter text={c.letter} lang={lang} onSpeak={onSpeak} />
    </div>
  );
}

function Steps({ title, steps, tone = 'hara' }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-[15px] font-semibold text-mitti-500">{title}</p>
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-[17px] leading-snug">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-bold ${tone === 'red' ? 'bg-kumkum-600 text-white' : 'bg-hara-100 text-hara-800'}`}>{i + 1}</span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ArziCard({ c, lang, onSpeak }) {
  const t = tr(lang);
  return (
    <div>
      <div className="rounded-3xl bg-sky-100 p-5">
        <p className="text-[15px] font-semibold text-mitti-500">📮 {t.to}</p>
        <p className="text-2xl font-bold leading-snug">{c.office}</p>
        <p className="mt-1 text-mitti-600">{c.subject}</p>
        {c.call && <div className="mt-4"><CallButton number={c.call} label={t.call} tone="green" /></div>}
      </div>
      <Letter text={c.letter} lang={lang} onSpeak={onSpeak} />
    </div>
  );
}

function KhataCard({ c, lang }) {
  const t = tr(lang);
  const s = c.summary;
  const tile = (icon, label, value, cls) => (
    <div className={`flex min-w-0 items-center gap-3 rounded-3xl px-4 py-3 sm:block sm:p-4 ${cls}`}>
      <p className="text-3xl" aria-hidden>{icon}</p>
      <p className="text-[16px] font-semibold text-mitti-600 sm:mt-1 sm:text-[15px]">{label}</p>
      {/* stacked rows on a phone, so even ₹1,25,000 fits on one line */}
      <p className={`ml-auto whitespace-nowrap font-display font-bold tabular-nums tracking-tight sm:ml-0 ${value.length > 8 ? 'text-3xl sm:text-2xl' : 'text-3xl sm:text-4xl'}`}>{value}</p>
    </div>
  );
  const kind = { sale: ['⬆️', t.sale, 'text-hara-700'], expense: ['⬇️', t.expense, 'text-kumkum-600'], loan: ['🤝', t.loanE, 'text-mitti-600'], lent: ['🤝', t.lent, 'text-mitti-600'] };
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        {tile('💰', t.earned, inr(s.sales), 'bg-hara-100')}
        {tile('🧾', t.spent, inr(s.spent), 'bg-kumkum-100')}
        {tile(s.net >= 0 ? '😊' : '😟', t.net, inr(s.net), s.net >= 0 ? 'bg-genda-100' : 'bg-blush-100')}
      </div>
      {s.loan > 0 && <p className="mt-2 text-[15px] text-mitti-600">🤝 {t.loan}: <b>{inr(s.loan)}</b></p>}
      <p className="mb-2 mt-5 text-[15px] font-semibold text-mitti-500">{t.recent}</p>
      <ul className="divide-y divide-paper-200 rounded-2xl bg-paper-100">
        {c.entries.map((e, i) => {
          const [icon, label, color] = kind[e.type] || kind.expense;
          return (
            <li key={`${e.at}-${i}`} className="flex items-center gap-3 px-4 py-3">
              <span aria-hidden>{icon}</span>
              <span className="min-w-0 flex-1 truncate text-[16px]">{e.label || label}{e.qty ? ` · ${e.qty} ${e.unit}` : ''} <span className="text-mitti-500">“{e.text}”</span></span>
              <span className={`font-bold tabular-nums ${color}`}>{e.type === 'expense' ? '−' : '+'}{inr(e.amount)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SehatCard({ c, lang }) {
  const t = tr(lang);
  const tone = { red: 'bg-kumkum-600 text-white', amber: 'bg-genda-100 text-mitti-700', green: 'bg-hara-100 text-mitti-700' }[c.level];
  const icon = { red: '🚑', amber: '⚠️', green: '🏠' }[c.level];
  return (
    <div>
      <div className={`rounded-3xl p-5 ${tone}`}>
        <p className="text-[15px] font-bold opacity-90">{icon} {t.levels[c.level]}</p>
        <p className="mt-1 text-2xl font-bold leading-snug">{c.title}</p>
        {c.call && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a href="tel:108" className="inline-flex h-16 items-center gap-3 rounded-full bg-white px-7 text-2xl font-bold text-kumkum-600 shadow-lg active:scale-95">📞 {t.call108}</a>
            <span className="text-[15px] opacity-90">{t.ambulance}</span>
          </div>
        )}
      </div>
      <Steps title={t.steps} steps={c.steps} tone={c.level === 'red' ? 'red' : 'hara'} />
      <p className="mt-4 rounded-2xl bg-paper-100 px-4 py-3 text-[14px] text-mitti-600">ℹ️ {c.note}</p>
      <p className="mt-2 rounded-2xl bg-lilac-100 px-4 py-3 text-[15px]">{t.whisperHealth}</p>
    </div>
  );
}

function DhokhaCard({ c, lang }) {
  const t = tr(lang);
  const tone = { red: 'bg-kumkum-600 text-white', amber: 'bg-genda-100 text-mitti-700', green: 'bg-hara-100 text-mitti-700' }[c.level];
  const icon = { red: '🚫', amber: '⚠️', green: '✅' }[c.level];
  return (
    <div>
      <div className={`rounded-3xl p-5 ${tone}`}>
        <p className="text-4xl font-bold">{icon} {t.fraud[c.level]}</p>
        <p className="mt-1 text-xl font-semibold leading-snug">{c.title}</p>
        {c.call && <a href="tel:1930" className="mt-4 inline-flex h-14 items-center gap-3 rounded-full bg-white px-6 text-xl font-bold text-kumkum-600 shadow-lg">📞 {t.report} 1930</a>}
      </div>
      {c.reasons.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[15px] font-semibold text-mitti-500">{t.why}</p>
          <ul className="space-y-2">{c.reasons.map((r) => <li key={r} className="flex gap-2 text-[17px]"><span aria-hidden>❗</span>{r}</li>)}</ul>
        </div>
      )}
      <Steps title={t.whatNow} steps={c.steps} tone={c.level === 'red' ? 'red' : 'hara'} />
      <p className="mt-4 rounded-2xl bg-lilac-100 px-4 py-3 text-[15px]">{t.whisperTrader}</p>
    </div>
  );
}

function DaamCard({ c, lang }) {
  const t = tr(lang);
  const low = c.diff > 0;
  const max = Math.max(c.msp, c.offered);
  const bar = (v, cls, label) => (
    <div>
      <div className="flex justify-between text-[15px] font-semibold"><span>{label}</span><span className="tabular-nums">{inr(v)}</span></div>
      <div className="mt-1 h-5 overflow-hidden rounded-full bg-paper-200"><div className={`h-full rounded-full ${cls}`} style={{ width: `${(v / max) * 100}%` }} /></div>
    </div>
  );
  return (
    <div>
      <div className={`rounded-3xl p-5 ${low ? 'bg-kumkum-100' : 'bg-hara-100'}`}>
        <p className="text-[15px] font-semibold">🌾 {c.cropName} · {t.perQ}</p>
        {low ? (
          <p className="mt-1 font-display text-5xl font-bold tracking-tight text-kumkum-600">{inr(c.diff)} {t.less}</p>
        ) : (
          <p className="mt-1 font-display text-4xl font-bold text-hara-700">✅ {t.fair}</p>
        )}
        {c.loss > 0 && <p className="mt-1 text-lg font-semibold text-kumkum-600">{t.loss}: {inr(c.loss)} ({c.qty} q)</p>}
        <div className="mt-4 space-y-3">
          {bar(c.msp, 'bg-hara-600', `${t.msp} · ${c.season}`)}
          {bar(c.offered, low ? 'bg-kumkum-600' : 'bg-hara-500', t.offered)}
        </div>
      </div>
      <Steps title={t.whatNow} steps={c.steps} />
      <p className="mt-4 rounded-2xl bg-lilac-100 px-4 py-3 text-[15px]">{t.whisperTrader}</p>
    </div>
  );
}

function BillCard({ c, lang }) {
  const t = tr(lang);
  const short = c.short > 0;
  return (
    <div className={`rounded-3xl p-5 ${short ? 'bg-kumkum-100' : 'bg-hara-100'}`}>
      <p className="text-3xl font-bold">{short ? `❗ ${t.billShort}` : `✅ ${t.billOk}`}</p>
      <p className="mt-3 font-display text-3xl font-bold tabular-nums tracking-tight">{c.qty} q × {inr(c.rate)} = {inr(c.expected)}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-2xl bg-white p-3"><p className="text-[14px] text-mitti-500">{t.should}</p><p className="text-2xl font-bold tabular-nums">{inr(c.expected)}</p></div>
        <div className="rounded-2xl bg-white p-3"><p className="text-[14px] text-mitti-500">{t.got}</p><p className={`text-2xl font-bold tabular-nums ${short ? 'text-kumkum-600' : ''}`}>{inr(c.paid)}</p></div>
      </div>
      {short && <p className="mt-3 text-center font-display text-4xl font-bold text-kumkum-600">−{inr(c.short)}</p>}
    </div>
  );
}

// Yojana Mitra: the schemes that fit this farmer, each with what he gets, papers and where to go
function YojanaCard({ c, lang, onSpeak, send }) {
  const en = lang === 'en';
  const [open, setOpen] = useState(c.schemes.length === 1 ? c.schemes[0].id : null);
  const p = c.profile || {};
  const facts = [
    p.acres != null && (en ? `${p.acres} acre` : `${p.acres} एकड़`),
    p.age != null && (en ? `age ${p.age}` : `उम्र ${p.age}`),
    p.state,
    p.animals && (en ? 'animals' : 'पशु'),
  ].filter(Boolean);
  return (
    <div>
      {facts.length > 0 && (
        <p className="mb-3 flex flex-wrap gap-2 text-[15px]">
          <span className="font-semibold text-mitti-500">{en ? 'About you:' : 'आपके बारे में:'}</span>
          {facts.map((f) => <span key={f} className="rounded-full bg-paper-100 px-3 py-0.5 font-semibold text-mitti-700">{f}</span>)}
        </p>
      )}
      <ul className="space-y-2.5">
        {c.schemes.map((s) => {
          const isOpen = open === s.id;
          return (
            <li key={s.id} className="overflow-hidden rounded-3xl bg-white ring-1 ring-paper-200">
              <button type="button" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}
                className="flex w-full items-start gap-3 p-4 text-left hover:bg-paper-100">
                <span className="text-3xl" aria-hidden>{s.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[18px] font-bold leading-snug text-mitti-700">{s.name}</span>
                  <span className="mt-0.5 block text-[16px] leading-snug text-mitti-600">{s.gets}</span>
                  {s.why && <span className="mt-1 block text-[15px] font-semibold text-hara-700">✔ {s.why}</span>}
                </span>
                <span className="mt-1 text-mitti-500" aria-hidden>{isOpen ? '▲' : '▼'}</span>
              </button>
              {isOpen && (
                <div className="space-y-3 border-t border-paper-200 bg-paper-100/60 p-4 text-[16px]">
                  <div>
                    <p className="text-[14px] font-semibold text-mitti-500">{en ? 'Papers to take' : 'कौन से कागज़ लेकर जाएं'}</p>
                    <ul className="mt-1 flex flex-wrap gap-1.5">{s.papers.map((x) => <li key={x} className="rounded-full bg-white px-3 py-1 ring-1 ring-paper-200">📄 {x}</li>)}</ul>
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-mitti-500">{en ? 'Where to go' : 'कहां जाएं'}</p>
                    <p className="mt-0.5">📍 {s.where}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {onSpeak && <button type="button" onClick={() => onSpeak(`${s.name}. ${s.gets}. ${s.where}`)} className="rounded-full bg-hara-600 px-4 py-2 font-semibold text-white">🔊 {en ? 'Listen' : 'सुनिए'}</button>}
                    {s.call && <a href={`tel:${s.call}`} className="rounded-full bg-white px-4 py-2 font-semibold text-mitti-700 ring-1 ring-paper-200">📞 {s.call}</a>}
                    {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="rounded-full bg-white px-4 py-2 font-semibold text-mitti-700 ring-1 ring-paper-200">🌐 {s.url.replace('https://', '')}</a>}
                    {send && <button type="button" onClick={() => send(en ? 'write my application' : 'अर्ज़ी लिखवानी है')} className="rounded-full bg-white px-4 py-2 font-semibold text-mitti-700 ring-1 ring-paper-200">📝 {en ? 'Write an application' : 'अर्ज़ी लिखवाएं'}</button>}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 rounded-2xl bg-genda-100 px-4 py-3 text-[15px]">🔒 {c.safe}</p>
      <p className="mt-2 text-[13px] text-mitti-500">{en ? `Amounts checked on official sites on ${c.checked}. They can change; confirm at the office.` : `रकम सरकारी साइटों से ${c.checked} को जांची गई। बदल सकती है, दफ़्तर में पक्का कर लें।`}</p>
    </div>
  );
}

export default function SectionCard({ card, lang, userLang, onSpeak, send }) {
  if (!card) return null;
  if (card.type === 'claim') return <ClaimCard c={card} lang={lang} onSpeak={onSpeak} />;
  if (card.type === 'arzi') return <ArziCard c={card} lang={lang} onSpeak={onSpeak} />;
  if (card.type === 'khata') return <KhataCard c={card} lang={lang} />;
  if (card.type === 'sehat') return <SehatCard c={card} lang={lang} />;
  if (card.type === 'dhokha') return <DhokhaCard c={card} lang={lang} />;
  if (card.type === 'daam') return <DaamCard c={card} lang={lang} />;
  if (card.type === 'bill') return <BillCard c={card} lang={lang} />;
  if (card.type === 'yojana') return <YojanaCard c={card} lang={lang} onSpeak={onSpeak} send={send} />;
  if (card.type === 'seekho') return <SeekhoCard c={card} lang={lang} userLang={userLang || lang} onAnswer={send} onLesson={send} onSpeak={onSpeak} />;
  return null;
}
