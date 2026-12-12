// First run: a calm, spoken walk-in. 1) your language 2) who you are 3) your name and
// village (no password, no phone number) 4) a four-card tour that shows how to use the
// app and lets you pick the mic or Wispr Flow. Every step reads itself aloud, every
// target is big, and nothing needs reading to get through.
import { useEffect, useRef, useState } from 'react';
import Mark from '../components/Mark.jsx';
import { Glyph, ROLE_ICON, SECTION_ICON } from '../ui/icons.jsx';
import { getUI } from '../i18n.js';
import { storeProfile, skipProfile } from '../profile.js';
import { Mic, AudioLines, Volume2, VolumeX, ChevronLeft, ArrowRight, ShieldCheck, Check, Hand, Tractor } from 'lucide-react';
import { FarmerFigure } from '../components/Farmer.jsx';
import { speak as speakOut, stopSpeaking, voiceSupport } from '../speech.js';
import { voiceWords } from '../shell/voiceWords.js';

export const ONBOARDED = 'fr:onboarded';
export const UI_LANG = 'fr:ui-lang';
export const isOnboarded = () => { try { return localStorage.getItem(ONBOARDED) === '1'; } catch { return true; } };
export const readUiLang = () => { try { return localStorage.getItem(UI_LANG); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

import { LANGS, SPEECH, W, TOUR, stepLine, previewLine } from './welcomeWords.js';
const ROLE_IDS = ['farmer', 'provider', 'mitra'];
const ROLE_TONE = { farmer: 'hara', provider: 'genda', mitra: 'lilac' };

function useSpeaker(lang, on) {
  return (text, opts) => { if (on && lang) speakOut(text, lang, null, opts); };
}

// fill a field by speaking into the browser's own recogniser (Wispr Flow types into it by itself)
function useDictate(lang) {
  const [busy, setBusy] = useState(false);
  const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const listen = (onText) => {
    if (!SR || busy) return;
    const r = new SR();
    r.lang = SPEECH[lang] || 'hi-IN';
    r.interimResults = false;
    r.onresult = (e) => onText(String(e.results?.[0]?.[0]?.transcript || '').replace(/[।.]+$/, '').trim());
    r.onend = () => setBusy(false);
    r.onerror = () => setBusy(false);
    setBusy(true);
    try { r.start(); } catch { setBusy(false); }
  };
  return { can: !!SR, busy, listen };
}

// the words inside the tour pictures, in every language
const TOUR_TEXT = {
  hi: ['योजना मित्र', '“कल बारिश है, हार्वेस्टर चाहिए”', 'गेहूं, 2 एकड़, कल तक… सही है?', 'हां', 'हार्वेस्टर आ रहा है'],
  en: ['Scheme finder', '“Rain tomorrow, I need a harvester”', 'Wheat, 2 acres, by tomorrow… right?', 'Yes', 'Harvester on the way'],
  bn: ['যোজনা মিত্র', '“কাল বৃষ্টি, হারভেস্টার লাগবে”', 'গম, 2 একর, কাল পর্যন্ত… ঠিক আছে?', 'হ্যাঁ', 'হারভেস্টার আসছে'],
  mr: ['योजना मित्र', '“उद्या पाऊस आहे, हार्वेस्टर हवा”', 'गहू, 2 एकर, उद्यापर्यंत… बरोबर?', 'हो', 'हार्वेस्टर येत आहे'],
  ta: ['திட்ட உதவி', '“நாளை மழை, அறுவடை இயந்திரம் வேண்டும்”', 'கோதுமை, 2 ஏக்கர், நாளைக்குள்… சரியா?', 'ஆம்', 'அறுவடை இயந்திரம் வருகிறது'],
  te: ['పథకాల మిత్ర', '“రేపు వర్షం, హార్వెస్టర్ కావాలి”', 'గోధుమ, 2 ఎకరాలు, రేపటిలోగా… సరేనా?', 'అవును', 'హార్వెస్టర్ వస్తోంది'],
  kn: ['ಯೋಜನಾ ಮಿತ್ರ', '“ನಾಳೆ ಮಳೆ, ಹಾರ್ವೆಸ್ಟರ್ ಬೇಕು”', 'ಗೋಧಿ, 2 ಎಕರೆ, ನಾಳೆಯೊಳಗೆ… ಸರಿಯೇ?', 'ಹೌದು', 'ಹಾರ್ವೆಸ್ಟರ್ ಬರುತ್ತಿದೆ'],
  gu: ['યોજના મિત્ર', '“કાલે વરસાદ છે, હાર્વેસ્ટર જોઈએ”', 'ઘઉં, 2 એકર, કાલ સુધી… બરાબર?', 'હા', 'હાર્વેસ્ટર આવી રહ્યું છે'],
  pa: ['ਯੋਜਨਾ ਮਿੱਤਰ', '“ਕੱਲ੍ਹ ਮੀਂਹ ਹੈ, ਹਾਰਵੈਸਟਰ ਚਾਹੀਦਾ”', 'ਕਣਕ, 2 ਏਕੜ, ਕੱਲ੍ਹ ਤੱਕ… ਠੀਕ ਹੈ?', 'ਹਾਂ', 'ਹਾਰਵੈਸਟਰ ਆ ਰਿਹਾ ਹੈ'],
  or: ['ଯୋଜନା ମିତ୍ର', '“କାଲି ବର୍ଷା, ହାରଭେଷ୍ଟର ଦରକାର”', 'ଗହମ, 2 ଏକର, କାଲି ସୁଦ୍ଧା… ଠିକ୍ ତ?', 'ହଁ', 'ହାରଭେଷ୍ଟର ଆସୁଛି'],
};
// the neutral first screen: nobody is assumed to read Hindi
// greeting + "choose your language", one language at a time on the first screen
const HELLO_LANG = ['hi', 'bn', 'ta', 'te', 'pa', 'gu', 'kn', 'or', 'mr', 'en'];
const HELLO = ['नमस्ते', 'নমস্কার', 'வணக்கம்', 'నమస్కారం', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'નમસ્તે', 'ನಮಸ್ಕಾರ', 'ନମସ୍କାର', 'नमस्कार', 'Hello'];
const PICK_BY = { hi: 'अपनी भाषा चुनिए', en: 'Choose your language', bn: 'আপনার ভাষা বেছে নিন', ta: 'உங்கள் மொழியைத் தேர்ந்தெடுங்கள்', te: 'మీ భాషను ఎంచుకోండి', kn: 'ನಿಮ್ಮ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ', gu: 'તમારી ભાષા પસંદ કરો', pa: 'ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ', or: 'ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ', mr: 'तुमची भाषा निवडा' };
const PICK = Object.values(PICK_BY);

/** Animated scenes for the tour: what the farmer will do on the next screen. */
function Words({ text, from = 0.3 }) {
  return text.split(' ').map((w, i) => (
    <span key={i} className="ob-word inline-block" style={{ animationDelay: `${from + i * 0.22}s` }}>{w}&nbsp;</span>
  ));
}
function TourArt({ k, lang, w }) {
  const X = TOUR_TEXT[lang] || TOUR_TEXT.en;
  if (k === 't1') {
    // Sunil speaks; his words appear one by one; the mic breathes
    return (
      <div className="mx-auto flex w-full max-w-sm items-end gap-3">
        <div className="shrink-0"><FarmerFigure size={92} /></div>
        <div className="mb-10 flex-1">
          <p className="relative rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[16px] leading-snug text-mitti-700 shadow-sm ring-1 ring-paper-200">
            <Words text={w.t1x.replace(/[“”]/g, '')} />
          </p>
          <div className="mt-2 flex items-center gap-2 pl-1">
            <span className="ob-pulse grid h-9 w-9 place-items-center rounded-full bg-hara-600 text-white"><Mic size={18} /></span>
            <span className="wave text-hara-600" aria-hidden><span /><span /><span /><span /><span /></span>
          </div>
        </div>
      </div>
    );
  }
  if (k === 't2') {
    // a phone: a hand taps a picture, it lights up and says its name
    return (
      <div className="mx-auto w-56 rounded-[28px] bg-mitti-700 p-2 shadow-xl">
        <div className="rounded-[22px] bg-paper-100 p-3">
          <div className="mb-2 h-2 w-16 rounded-full bg-paper-200" aria-hidden />
          <div className="relative grid grid-cols-2 gap-2">
            {[['rescue', 'hara'], ['yojana', 'genda'], ['dhokha', 'kumkum'], ['seekho', 'lilac']].map(([id, tone], i) => (
              <span key={id} className={`flex flex-col items-center gap-1 rounded-2xl bg-white p-2 ring-1 ring-paper-200 ${i === 1 ? 'ob-glow' : ''}`}>
                <Glyph icon={SECTION_ICON[id]} tone={tone} size="sm" />
                <span className="h-1.5 w-10 rounded-full bg-paper-200" aria-hidden />
              </span>
            ))}
            <Hand size={30} className="ob-tap2 absolute right-2 top-7 text-mitti-700 drop-shadow" aria-hidden />
          </div>
          <p className="ob-pop mt-2 flex items-center justify-center gap-1 rounded-full bg-genda-100 py-1 text-[13px] font-semibold text-mitti-700" style={{ animationDelay: '1.2s' }}>
            <Volume2 size={13} aria-hidden />{X[0]}
          </p>
        </div>
      </div>
    );
  }
  if (k === 't3') {
    // he asks, the app checks back, he says yes, the harvester drives in
    return (
      <div className="mx-auto w-full max-w-xs space-y-2 text-left">
        <p className="ob-pop ml-auto w-fit rounded-2xl rounded-br-md bg-hara-600 px-3 py-2 text-[14px] text-white" style={{ animationDelay: '.2s' }}>{X[1]}</p>
        <p className="ob-pop w-fit rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[14px] ring-1 ring-paper-200" style={{ animationDelay: '1s' }}><Volume2 size={14} className="mr-1 inline text-hara-700" aria-hidden />{X[2]}</p>
        <p className="ob-pop ml-auto flex w-fit items-center gap-1 rounded-2xl rounded-br-md bg-hara-600 px-3 py-2 text-[14px] text-white" style={{ animationDelay: '1.8s' }}><Check size={14} aria-hidden /> {X[3]}</p>
        <div className="relative h-12 overflow-hidden">
          <span className="ob-drive absolute left-0 top-1 flex items-center gap-2 rounded-full bg-genda-100 px-3 py-2 text-[14px] font-semibold text-mitti-700" style={{ animationDelay: '2.5s' }}>
            <Tractor size={18} aria-hidden /> {X[4]}
          </span>
        </div>
      </div>
    );
  }
  return null;
}

export default function Welcome({ onDone, tourOnly = false }) {
  const [lang, setLang] = useState(() => readUiLang() || null); // nothing assumed until he picks
  const L = lang || 'en';
  const [support, setSupport] = useState({}); // language -> how this device can speak it
  const [sound, setSound] = useState(true);
  const [step, setStep] = useState(tourOnly ? 3 : 0); // 0 lang, 1 who, 2 me, 3..6 tour
  const [role, setRole] = useState('farmer');
  const [name, setName] = useState('');
  const [village, setVillage] = useState('');
  const [wispr, setWispr] = useState(() => { try { return localStorage.getItem('fr:wispr-mode') === '1'; } catch { return false; } });
  const w = W[L] || W.en;
  const ui = getUI(L);
  const say = useSpeaker(lang, sound);
  const dict = useDictate(L);
  const heading = useRef(null);
  useEffect(() => { document.documentElement.lang = lang || 'mul'; }, [lang]);
  // which languages this device can speak (device voice, server voice, or none)
  useEffect(() => {
    let off = false;
    Promise.all(LANGS.map(([c]) => voiceSupport(c, previewLine(c)).then((v) => [c, v]))).then((all) => { if (!off) setSupport(Object.fromEntries(all)); });
    return () => { off = true; };
  }, []);
  const [heard, setHeard] = useState(null); // { code, ok } of the last preview tap
  const preview = (code) => {
    stopSpeaking();
    setHeard({ code, ok: true });
    speakOut(previewLine(code), code, null, { onFail: ({ reason }) => { setHeard({ code, ok: false, reason }); setSupport((m) => ({ ...m, [code]: reason === 'blocked' ? m[code] : { via: 'none' } })); } });
  };
  // the first screen's greeting changes language every few seconds (still for reduced motion)
  const [hello, setHello] = useState(0);
  useEffect(() => {
    if (step !== 0 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setHello((i) => (i + 1) % HELLO.length), 2400);
    return () => clearInterval(t);
  }, [step]);

  const total = tourOnly ? 4 : 7;
  const shown = tourOnly ? step - 2 : step + 1;
  const titleOf = (s) => (s === 0 ? w.welcome : s === 1 ? w.who : s === 2 ? w.me : w[TOUR[s - 3]]);
  const bodyOf = (s) => (s === 0 ? w.pick : s === 2 ? w.meSub : s >= 3 ? w[`${TOUR[s - 3]}b`] : '');

  // read each step aloud, and move focus to its heading for screen readers
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    // the language screen never talks by itself (nobody is assumed to know Hindi); a speaker tap does
    if (!lang || step === 0) return undefined;
    const t = setTimeout(() => say(stepLine(lang, step)), 250);
    return () => clearTimeout(t);
  }, [step, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeaking(), []);

  const finish = (r = role) => {
    put(ONBOARDED, '1');
    put(UI_LANG, L);
    put('fr:wispr-mode', wispr ? '1' : '0');
    stopSpeaking();
    onDone(r, L);
  };
  const pickRole = (r) => {
    setRole(r);
    if (r !== 'farmer') return finish(r); // providers and Kisan Mitras have their own simple screens
    setStep(2);
  };
  const saveMe = (skip) => {
    if (!skip && (name.trim() || village.trim())) storeProfile({ name: name.trim(), village: village.trim() });
    else skipProfile();
    setStep(3);
  };
  const next = () => (step >= 6 ? finish() : setStep(step + 1));
  const back = () => setStep(Math.max(tourOnly ? 3 : 0, step === 3 && !tourOnly ? 2 : step - 1));

  const Field = ({ value, set, ph, auto }) => (
    <label className="flex items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 ring-1 ring-paper-200 focus-within:ring-2 focus-within:ring-hara-500">
      <input value={value} onChange={(e) => set(e.target.value)} placeholder={ph} aria-label={ph} autoComplete={auto} maxLength={50}
        className="min-w-0 flex-1 bg-transparent py-3 text-[18px] outline-none placeholder:text-mitti-500" />
      {dict.can && (
        <button type="button" onClick={() => dict.listen(set)} aria-label={`${w.speakIt}: ${ph}`}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white transition ${dict.busy ? 'bg-genda-500' : 'bg-hara-600 hover:bg-hara-700'}`}>
          <Mic size={20} strokeWidth={2} />
        </button>
      )}
    </label>
  );

  return (
    <div className="min-h-[calc(100vh-2rem)] bg-paper-100 text-mitti-700 sm:grid sm:place-items-center sm:px-6 sm:py-10">
     <div className="flex min-h-[calc(100vh-2rem)] w-full flex-col sm:min-h-[680px] sm:max-w-xl sm:rounded-[32px] sm:bg-white/70 sm:shadow-sm sm:ring-1 sm:ring-paper-200">
      {/* top bar: brand, progress, sound */}
      <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-5 pt-5 sm:px-8 sm:pt-7">
        {step > (tourOnly ? 3 : 0)
          ? <button type="button" onClick={back} aria-label={w.back} className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-paper-200 hover:ring-hara-500"><ChevronLeft size={22} /></button>
          : <Mark size={40} />}
        <div className="flex flex-1 items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={shown} aria-label={w.step(shown, total)}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < shown ? 'bg-hara-600' : 'bg-paper-200'}`} />
          ))}
        </div>
        <button type="button" onClick={() => { setSound((s) => !s); stopSpeaking(); }} aria-pressed={sound} aria-label={sound ? 'Mute' : 'Sound on'}
          className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-paper-200 hover:ring-hara-500">
          {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </div>

      <main key={step} className="ob-in mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-6 pt-8 sm:px-8 sm:pb-8">
        {step >= 3 && step <= 5 && <div className="mb-8"><TourArt k={TOUR[step - 3]} lang={lang} w={w} /></div>}
        {step === 0 && (
          <div className="mb-4 flex items-end gap-3">
            <FarmerFigure size={84} />
            <p className="ob-pop mb-8 rounded-2xl rounded-bl-md bg-white px-4 py-2 text-[18px] font-semibold text-hara-800 shadow-sm ring-1 ring-paper-200" style={{ animationDelay: '.3s' }}>🙏</p>
          </div>
        )}
        {step === 2 && (
          <div className="mb-4 flex items-end gap-3">
            <FarmerFigure size={72} />
            <p key={name ? 'n' : 'e'} className="ob-pop mb-6 rounded-2xl rounded-bl-md bg-white px-4 py-2 text-[17px] font-semibold text-hara-800 shadow-sm ring-1 ring-paper-200">
              {name.trim() ? `${w.welcome.split(/[!,।]/)[0]}, ${name.trim()}${lang === 'hi' ? ' जी' : ''}!` : (lang === 'en' ? 'What should I call you?' : '…?')}
            </p>
          </div>
        )}
        {step === 0 ? (
          <>
            {/* neutral: one greeting at a time, cycling through the languages; nothing is spoken */}
            <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }} className="min-h-[2.6rem] font-display text-[2.1rem] font-semibold leading-tight text-hara-800 outline-none sm:text-[2.6rem]">
              <span className="sr-only">{HELLO.join(', ')}</span>
              <span key={hello} aria-hidden className="ob-in inline-block" lang={HELLO_LANG[hello]}>{HELLO[hello]}</span>
            </h1>
            <p key={`p${hello}`} aria-hidden className="ob-in mt-1 min-h-[1.6rem] text-[18px] text-mitti-600" lang={HELLO_LANG[hello]}>{PICK_BY[HELLO_LANG[hello]]}</p>
            <p className="sr-only">{PICK.join('. ')}</p>
            <p className="mt-3 inline-flex items-center gap-2 text-[15px] font-semibold text-hara-700"><Volume2 size={18} aria-hidden /><span aria-hidden>→</span><Hand size={18} aria-hidden /></p>
          </>
        ) : (
          <>
            <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }} className="font-display text-[1.9rem] font-semibold leading-tight outline-none sm:text-[2.3rem]">{titleOf(step)}</h1>
            {bodyOf(step) && <p className="mt-2 text-[17px] leading-relaxed text-mitti-600">{bodyOf(step)}</p>}
          </>
        )}
        {/* the chosen language has no voice on this device: say so plainly, in that language */}
        {step > 0 && lang && support[lang]?.via === 'none' && sound && (
          <p className="mt-3 flex items-start gap-2 rounded-2xl bg-genda-100 px-3 py-2 text-[14px] text-mitti-700" role="status"><VolumeX size={16} className="mt-0.5 shrink-0" aria-hidden />{voiceWords(lang).none} {voiceWords(lang).help}</p>
        )}

        {/* 1. language */}
        {step === 0 && (
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            {LANGS.map(([code, native, en]) => {
              const sup = support[code];
              const silent = sup?.via === 'none';
              const failed = heard && heard.code === code && !heard.ok;
              return (
                <div key={code} className={`flex flex-wrap items-stretch overflow-hidden rounded-2xl ring-1 transition ${lang === code ? 'bg-hara-600 text-white ring-hara-600' : 'bg-white ring-paper-200 hover:ring-hara-500'}`}>
                  <button type="button" onClick={() => { stopSpeaking(); setLang(code); put(UI_LANG, code); setTimeout(() => setStep(1), 180); }} aria-pressed={lang === code} lang={code}
                    className="min-w-0 flex-1 px-4 py-4 text-left active:scale-[.98]">
                    <span className="block text-[20px] font-semibold leading-tight">{native}</span>
                    <span className={`block text-[13px] ${lang === code ? 'text-white/80' : 'text-mitti-500'}`}>{en}</span>
                  </button>
                  <button type="button" onClick={() => preview(code)} lang={code}
                    aria-label={`${voiceWords(code).test} · ${native}${silent ? ` · ${voiceWords(code).none}` : ''}`}
                    title={silent ? voiceWords(code).none : voiceWords(code).test}
                    className={`grid w-14 shrink-0 place-items-center border-l ${lang === code ? 'border-white/20' : 'border-paper-200 text-hara-700 hover:bg-hara-100/60'}`}>
                    {silent ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}
                  </button>
                  {failed && (
                    <p className="basis-full border-t border-paper-200 bg-genda-100 px-3 py-1.5 text-[13px] leading-snug text-mitti-700" role="status" lang={code}>{heard.reason === 'blocked' ? voiceWords(code).blocked : voiceWords(code).none}</p>
                  )}
                </div>
              );
            })}
            <p className="col-span-2 mt-1 text-center text-[13px] text-mitti-500">+86 more languages through Wispr Flow, by optional translation (AI key)</p>
          </div>
        )}

        {/* 2. who are you */}
        {step === 1 && (
          <div className="mt-6 grid gap-3">
            {ROLE_IDS.map((r, i) => (
              <button key={r} type="button" onClick={() => { say(w.roles[i][0]); pickRole(r); }}
                className={`flex items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 transition hover:-translate-y-0.5 hover:shadow-md active:scale-[.99] ${r === 'farmer' ? 'ring-2 ring-hara-500' : 'ring-paper-200'}`}>
                <Glyph icon={ROLE_ICON[r]} tone={ROLE_TONE[r]} size="lg" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[19px] font-semibold leading-tight">{w.roles[i][0]}</span>
                  <span className="mt-0.5 block text-[15px] text-mitti-500">{w.roles[i][1]}</span>
                </span>
                <ArrowRight size={20} className="shrink-0 text-mitti-500" aria-hidden />
              </button>
            ))}
          </div>
        )}

        {/* 3. sign in: name and village */}
        {step === 2 && (
          <form className="mt-6 grid gap-3" onSubmit={(e) => { e.preventDefault(); saveMe(false); }}>
            {Field({ value: name, set: setName, ph: ui.profileName, auto: 'name' })}
            {Field({ value: village, set: setVillage, ph: ui.profileVillage, auto: 'address-level2' })}
            <p className="flex items-center gap-2 text-[14px] text-mitti-500"><ShieldCheck size={16} className="text-hara-700" aria-hidden />{w.safe}</p>
            <div className="mt-auto" />
            <div className="sticky bottom-0 -mx-5 grid gap-1 bg-paper-100/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:-mx-8 sm:px-8">
            <button type="submit" className="rounded-full bg-hara-600 py-4 text-[18px] font-semibold text-white shadow-lg shadow-hara-900/10 hover:bg-hara-700">{w.next}</button>
            <button type="button" onClick={() => saveMe(true)} className="rounded-full py-3 text-[16px] font-medium text-mitti-500 hover:bg-white">{w.later}</button>
            </div>
          </form>
        )}

        {/* 4–7. the tour; the last card picks the voice */}
        {step === 6 && (
          <div role="radiogroup" aria-label={w.t4} className="mt-6 grid gap-3">
            {[[false, w.mic, w.micSub, Mic, 'hara'], [true, 'Wispr Flow', w.wisprSub, AudioLines, 'lilac']].map(([on, title, sub, Icon, tone]) => (
              <button key={String(on)} type="button" role="radio" aria-checked={wispr === on} onClick={() => { setWispr(on); say(title); }}
                className={`flex items-center gap-4 rounded-3xl p-4 text-left ring-1 transition ${wispr === on ? (on ? 'bg-lilac-600 text-white ring-lilac-600' : 'bg-hara-600 text-white ring-hara-600') : 'bg-white ring-paper-200 hover:ring-hara-500'}`}>
                <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${wispr === on ? 'bg-white/20' : tone === 'lilac' ? 'bg-lilac-100 text-lilac-600' : 'bg-hara-100 text-hara-700'}`}><Icon size={26} strokeWidth={1.75} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[19px] font-semibold leading-tight">{title}</span>
                  <span className={`block text-[15px] ${wispr === on ? 'text-white/85' : 'text-mitti-500'}`}>{sub}</span>
                </span>
                {wispr === on && <Check size={22} aria-hidden />}
              </button>
            ))}
          </div>
        )}

        {step >= 3 && (
          <div className="sticky bottom-0 -mx-5 mt-auto bg-paper-100/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur sm:-mx-8 sm:px-8">
            <button type="button" onClick={next} className="w-full rounded-full bg-hara-600 py-4 text-[18px] font-semibold text-white shadow-lg shadow-hara-900/10 hover:bg-hara-700">
              {step >= 6 ? w.start : w.next}
            </button>
            {step < 6 && <button type="button" onClick={() => finish()} className="mt-2 w-full rounded-full py-3 text-[16px] font-medium text-mitti-500 hover:bg-white">{w.skip}</button>}
          </div>
        )}
      </main>
     </div>
    </div>
  );
}
