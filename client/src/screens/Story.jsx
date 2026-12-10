// /story: the showcase page for judges and anyone the link is shared with.
// One bold moment (a scroll-driven race between the harvester and the rain),
// a live voice-to-booking demo, a Wispr Flow before/after slider, and real numbers.
// The farmer app itself stays calm; this page links into it.
import { useEffect, useRef, useState } from 'react';
import { Wheat, ShieldCheck, Camera, Landmark, GraduationCap, Languages, Lock, ArrowDown } from 'lucide-react';
import Mark from '../components/Mark.jsx';

const GITHUB = 'https://github.com/Shivangi-06/fasal-rescue';
const VIDEO = 'https://youtu.be/7CPKVCHoaFg';
const PADDY = ['धान', 'ধান', 'நெல்', 'వరి', 'ಭತ್ತ', 'ડાંગર', 'ਝੋਨਾ', 'ଧାନ', 'भात', 'Paddy'];

function useReducedMotion() {
  const [r, setR] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return;
    const on = () => setR(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return r;
}

function useInView(ref, threshold = 0.35) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}

// ------------------------------------------------------------------ hero
function untilDawn() {
  const now = new Date();
  const dawn = new Date(now);
  dawn.setHours(6, 0, 0, 0);
  if (dawn <= now) dawn.setDate(dawn.getDate() + 1);
  const s = Math.floor((dawn - now) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

function Countdown() {
  const [t, setT] = useState(untilDawn);
  useEffect(() => {
    const id = setInterval(() => setT(untilDawn()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="mt-8 inline-flex items-center gap-3 rounded-full bg-white px-4 py-2 text-[15px] text-mitti-600 shadow-sm ring-1 ring-paper-200">
      <span className="relative flex h-2.5 w-2.5" aria-hidden>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-kumkum-600 opacity-60" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-kumkum-600" />
      </span>
      If the rain comes at 6 AM, a farmer has
      <span className="font-semibold tabular-nums text-mitti-700" aria-live="off">{t}</span>
    </p>
  );
}

function Hero() {
  return (
    <section className="relative mx-auto max-w-6xl px-5 pb-10 pt-10 sm:pt-16">
      <h1 className="font-display text-[clamp(2.3rem,8.5vw,6.6rem)] font-bold leading-[1.02] tracking-[-0.03em] text-mitti-700">
        <span className="story-line block" style={{ animationDelay: '80ms' }}>बारिश कल सुबह है।</span>
        <span className="story-line block text-hara-700" style={{ animationDelay: '260ms' }}>फसल आज रात बचानी है।</span>
      </h1>
      <p className="story-line mt-6 max-w-2xl text-xl leading-relaxed text-mitti-600 sm:text-2xl" style={{ animationDelay: '480ms' }}>
        Rain at dawn. A harvest that has to come in tonight. Fasal Rescue lets a farmer say one sentence, in his own language, and books the harvester, the hands and the trolley before the clouds arrive.
      </p>
      <div className="story-line mt-8 flex flex-wrap gap-3" style={{ animationDelay: '640ms' }}>
        <a href="/" className="inline-flex h-14 items-center gap-3 rounded-full bg-hara-600 pl-2 pr-6 text-lg font-semibold text-white shadow-lg shadow-hara-900/20 transition hover:bg-hara-700">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
          </span>
          Try it by voice
        </a>
        <a href="#demo" className="inline-flex h-14 items-center rounded-full px-6 text-lg font-semibold text-mitti-700 ring-1 ring-paper-200 transition hover:bg-white">Watch it understand</a>
      </div>
      <Countdown />
    </section>
  );
}

function PaddyBand() {
  const row = [...PADDY, ...PADDY];
  return (
    <div className="overflow-hidden border-y border-paper-200 bg-white py-4" aria-label="Paddy, in the ten languages Fasal Rescue understands">
      <div className="story-marquee flex w-max gap-10 whitespace-nowrap text-3xl font-semibold text-mitti-500 sm:text-4xl" aria-hidden>
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-10">
            {w}
            <span className="text-genda-500">✱</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ live demo
// An illustration of the real flow: words arrive as spoken, filler words are cleaned
// away (as Wispr Flow does), and each detail the app understands lights up as a chip.
const DEMOS = {
  hi: {
    tab: 'हिंदी',
    words: [['अं…', 'f'], ['कल'], ['बारिश', 'threat'], ['होने'], ['वाली'], ['है,'], ['मतलब', 'f'], ['मेरी'], ['धान', 'crop'], ['की'], ['फसल'], ['तैयार'], ['है।'], ['मुझे'], ['हार्वेस्टर', 'machine'], ['और'], ['पांच'], ['मज़दूर', 'labour'], ['चाहिए।'], ['गांव'], ['कांके।', 'village']],
    chips: { crop: 'धान', threat: 'कल बारिश', machine: 'हार्वेस्टर', labour: '5 मज़दूर', village: 'कांके' },
    yes: 'हां, बुक कर दो',
  },
  hinglish: {
    tab: 'Hinglish',
    words: [['Umm,', 'f'], ['kal'], ['baarish', 'threat'], ['hone'], ['wali'], ['hai,'], ['matlab', 'f'], ['meri'], ['dhaan', 'crop'], ['ki'], ['fasal'], ['taiyaar'], ['hai.'], ['Harvester', 'machine'], ['aur'], ['paanch'], ['mazdoor', 'labour'], ['chahiye.'], ['Gaon'], ['Kanke.', 'village']],
    chips: { crop: 'dhaan', threat: 'kal baarish', machine: 'harvester', labour: '5 mazdoor', village: 'Kanke' },
    yes: 'Haan, book kar do',
  },
  ta: {
    tab: 'தமிழ்',
    words: [['ம்ம்…', 'f'], ['நாளை'], ['கனமழை', 'threat'], ['வரும்,'], ['என்'], ['நெல்', 'crop'], ['அறுவடைக்கு'], ['தயார்.'], ['அறுவடை'], ['இயந்திரம்', 'machine'], ['மற்றும்'], ['ஐந்து'], ['கூலியாட்கள்', 'labour'], ['வேண்டும்.']],
    chips: { crop: 'நெல்', threat: 'நாளை கனமழை', machine: 'அறுவடை இயந்திரம்', labour: '5 கூலியாட்கள்' },
    yes: 'ஆம்',
  },
};
const CHIP_LABEL = { crop: 'Crop', threat: 'Threat', machine: 'Machine', labour: 'Hands', village: 'Village' };
const CHIP_TONE = { crop: 'bg-hara-100', threat: 'bg-kumkum-100', machine: 'bg-genda-100', labour: 'bg-blush-100', village: 'bg-sky-100' };

function VoiceDemo() {
  const ref = useRef(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const [lang, setLang] = useState('hi');
  const [run, setRun] = useState(0);
  const [n, setN] = useState(0); // words shown
  const [stage, setStage] = useState('speak'); // speak | plan | yes | booked
  const demo = DEMOS[lang];

  useEffect(() => {
    if (!inView) return undefined;
    const total = demo.words.length;
    if (reduced) {
      setN(total);
      setStage('booked');
      return undefined;
    }
    setN(0);
    setStage('speak');
    const timers = [];
    demo.words.forEach((_, i) => timers.push(setTimeout(() => setN(i + 1), 350 + i * 230)));
    const end = 350 + total * 230;
    timers.push(setTimeout(() => setStage('plan'), end + 700));
    timers.push(setTimeout(() => setStage('yes'), end + 2300));
    timers.push(setTimeout(() => setStage('booked'), end + 3200));
    return () => timers.forEach(clearTimeout);
  }, [inView, lang, run, reduced, demo.words]);

  const lit = new Set(demo.words.slice(0, n).map((w) => w[1]).filter((k) => k && k !== 'f'));
  const after = ['plan', 'yes', 'booked'].includes(stage);

  return (
    <section id="demo" ref={ref} className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20">
      <h2 className="font-display max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">One sentence in. A booked rescue out.</h2>
      <p className="mt-3 max-w-2xl text-lg text-mitti-600">Pick a language. Watch the filler words fall away and each detail light up as the app understands it.</p>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="tablist" aria-label="Language">
        {Object.entries(DEMOS).map(([k, d]) => (
          <button key={k} type="button" role="tab" aria-selected={lang === k} onClick={() => { setLang(k); setRun((r) => r + 1); }}
            className={`rounded-full px-4 py-2 text-[16px] font-semibold transition ${lang === k ? 'bg-mitti-700 text-white' : 'bg-white text-mitti-700 ring-1 ring-paper-200 hover:ring-hara-500'}`}>
            {d.tab}
          </button>
        ))}
        <button type="button" onClick={() => setRun((r) => r + 1)} className="ml-1 rounded-full px-4 py-2 text-[15px] font-semibold text-hara-700 hover:bg-hara-100">Replay</button>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        {/* what the farmer says */}
        <div className="relative overflow-hidden rounded-[32px] bg-mitti-700 p-6 text-white sm:p-8">
          <div className="flex items-center gap-3 text-[15px] text-paper-200">
            <span className={`grid h-10 w-10 place-items-center rounded-full ${stage === 'speak' && n < demo.words.length ? 'bg-genda-500' : 'bg-white/15'}`} aria-hidden>
              {stage === 'speak' && n < demo.words.length ? <span className="wave"><span /><span /><span /><span /><span /></span> : <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>}
            </span>
            The farmer, speaking
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold"><span className="h-2 w-2 rounded-full bg-lilac-600" aria-hidden />Wispr Flow cleans it</span>
          </div>
          <p className="mt-6 min-h-[9rem] text-[clamp(1.5rem,3.2vw,2.3rem)] font-semibold leading-snug" aria-live="polite">
            {demo.words.slice(0, n).map(([w, k], i) => (
              <span key={`${lang}-${run}-${i}`} className={`story-word mr-[0.28em] inline-block ${k === 'f' ? 'story-filler text-paper-200/60' : ''} ${k && k !== 'f' ? 'underline decoration-genda-500 decoration-[3px] underline-offset-[6px]' : ''}`}>{w}</span>
            ))}
            {stage === 'speak' && n < demo.words.length && <span className="story-caret ml-0.5 inline-block h-[1em] w-[3px] translate-y-1 bg-genda-500" aria-hidden />}
          </p>
          {['yes', 'booked'].includes(stage) && (
            <p className="rise mt-4 inline-block rounded-2xl bg-white/10 px-4 py-2 text-xl font-semibold">“{demo.yes}”</p>
          )}
        </div>

        {/* what the app understood */}
        <div className="flex flex-col gap-4 rounded-[32px] bg-white p-6 ring-1 ring-paper-200 sm:p-8">
          <p className="text-[15px] font-semibold text-mitti-500">What Fasal Rescue understood</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(demo.chips).map(([k, v]) => (
              <span key={k} className={`rounded-2xl px-4 py-2 transition duration-500 ${lit.has(k) ? `${CHIP_TONE[k]} scale-100 opacity-100` : 'scale-95 bg-paper-100 opacity-40'}`}>
                <span className="block text-xs font-semibold text-mitti-500">{CHIP_LABEL[k]}</span>
                <span className="block text-lg font-semibold">{lit.has(k) ? v : '…'}</span>
              </span>
            ))}
          </div>
          <div className={`mt-auto rounded-3xl bg-paper-100 p-5 transition duration-500 ${after ? 'opacity-100' : 'translate-y-2 opacity-0'}`}>
            <p className="text-[15px] font-semibold text-mitti-500">Rescue plan</p>
            <p className="mt-1 text-lg font-semibold">🌾 Ramesh Mahto, harvester · 👷 Kanke Mazdoor Samuh</p>
            <p className="text-mitti-600">Done before the rain. The farmer confirms by voice.</p>
            <p className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold transition duration-500 ${stage === 'booked' ? 'bg-hara-600 text-white' : 'bg-paper-200 text-mitti-500'}`}>
              {stage === 'booked' ? '✓ Booked. Harvester on the way.' : 'Waiting for “haan”…'}
            </p>
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm text-mitti-500">An animated illustration of the real app. The app itself runs this on live speech.</p>
    </section>
  );
}

// ------------------------------------------------------------------ race against rain
const STOPS = [
  { at: 0, time: '9:00 PM', text: 'The forecast says heavy rain at dawn. Three acres of paddy stand ready in Kanke.' },
  { at: 0.22, time: '9:02 PM', text: 'The farmer presses one button and says it in Hindi. No form, no typing.' },
  { at: 0.42, time: '9:03 PM', text: 'A harvester owner six kilometres away hears the job on his phone and says “haan”.' },
  { at: 0.68, time: '5:20 AM', text: 'Harvested. The rain arrives forty minutes later.' },
];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t);
const span = (p, a, b) => clamp((p - a) / (b - a));

function RaceScene({ p, narrow = false }) {
  // tractor drives in (0.30–0.48), then harvests left to right (0.48–0.9)
  const tractorX = p < 0.48 ? lerp(-140, 300, span(p, 0.3, 0.48)) : lerp(300, 780, span(p, 0.48, 0.9));
  const cut = p < 0.48 ? 0 : tractorX + 40;
  const cloudX = lerp(1250, 900, p); // the rain front creeps in from the right
  const dark = lerp(0, 0.55, p);
  const stalks = [];
  for (let r = 0; r < 4; r++) for (let x = 320; x <= 800; x += 22) stalks.push({ x: x + (r % 2) * 11, y: 352 + r * 22, s: 0.8 + r * 0.12 });
  return (
    <svg viewBox={narrow ? '270 60 720 470' : '0 0 1200 540'} className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#dce8ef" />
          <stop offset="1" stopColor="#faf7f2" />
        </linearGradient>
      </defs>
      <rect y="-140" width="1200" height="660" fill="url(#sky)" />
      <rect y="-140" width="1200" height="660" fill="#3e4a5a" opacity={dark} />
      {/* moon to dawn */}
      <circle cx={narrow ? 320 : lerp(160, 120, p)} cy={narrow ? 110 : lerp(70, 50, p)} r="26" fill={p < 0.7 ? '#fbf1d6' : '#f3c886'} opacity="0.9" />
      {/* hills and the road */}
      <path d="M0 300 Q 200 250 420 290 T 860 280 T 1200 290 V520 H0Z" fill="#c9d8c4" />
      <path d="M0 330 H1200 V520 H0Z" fill="#b7cbb0" />
      <path d="M0 455 Q 300 445 600 452 T 1200 448" stroke="#e8dfcd" strokeWidth="18" fill="none" />
      {/* the field */}
      <rect x="305" y="336" width="515" height="96" rx="10" fill="#d8c48f" />
      {stalks.map((s, i) => {
        const gone = s.x < cut;
        return gone ? (
          <rect key={i} x={s.x - 1.5} y={s.y + 14} width="3" height="5" rx="1" fill="#b59c5e" />
        ) : (
          <g key={i} transform={`translate(${s.x} ${s.y + 18}) scale(${s.s})`}>
            <path d="M0 0 C-1 -8 1 -16 0 -22" stroke="#8fa978" strokeWidth="2" fill="none" />
            <ellipse cx="0" cy="-25" rx="3" ry="5.5" fill="#e6bf6e" />
          </g>
        );
      })}
      {/* the village hut, left */}
      <g transform="translate(70 300)">
        <rect x="0" y="20" width="90" height="56" rx="6" fill="#f6ddd3" />
        <path d="M-8 24 L45 -10 L98 24Z" fill="#c8553d" opacity="0.85" />
        <rect x="36" y="44" width="18" height="32" rx="3" fill="#5f5a54" />
        <rect x="64" y="38" width="16" height="14" rx="2" fill={p < 0.75 ? '#fbf1d6' : '#eee8df'} />
      </g>
      {/* the harvester */}
      <g transform={`translate(${tractorX} 360)`}>
        <rect x="0" y="0" width="96" height="44" rx="10" fill="#5e7f63" />
        <rect x="58" y="-26" width="34" height="30" rx="6" fill="#4f7058" />
        <rect x="64" y="-20" width="22" height="14" rx="3" fill="#dce8ef" />
        <rect x="96" y="14" width="28" height="18" rx="4" fill="#d9a441" />
        <circle cx="22" cy="48" r="15" fill="#2b2b2b" /><circle cx="22" cy="48" r="6" fill="#8c857c" />
        <circle cx="78" cy="50" r="11" fill="#2b2b2b" /><circle cx="78" cy="50" r="4.5" fill="#8c857c" />
        {p > 0.3 && p < 0.9 && <circle cx="-10" cy="40" r="7" fill="#e8dfcd" opacity="0.8" className="story-dust" />}
      </g>
      {/* the rain front */}
      <g transform={`translate(${cloudX} 0)`}>
        {[0, 1, 2, 3, 4].map((k) => (
          <line key={k} x1={20 + k * 50} y1="120" x2={6 + k * 50} y2="330" stroke="#7d93a6" strokeWidth="2.5" strokeDasharray="10 14" className="story-rain" style={{ animationDelay: `${k * 0.15}s` }} />
        ))}
        <ellipse cx="110" cy="96" rx="150" ry="52" fill="#8796a6" />
        <ellipse cx="40" cy="110" rx="80" ry="38" fill="#9aa8b6" />
        <ellipse cx="200" cy="112" rx="110" ry="40" fill="#76869a" />
      </g>
      {/* speech and phone bubbles */}
      {p > 0.2 && p < 0.42 && (
        <g transform={`translate(${narrow ? 290 : 150} 230) scale(${narrow ? 1.25 : 1})`}>
          <rect x="0" y="0" width="250" height="58" rx="18" fill="#ffffff" />
          <path d="M30 58 L22 74 L48 58Z" fill="#ffffff" />
          <text x="18" y="36" fontSize="20" fontWeight="600" fill="#2b2b2b">“धान तैयार है, हार्वेस्टर चाहिए”</text>
        </g>
      )}
      {p > 0.42 && p < 0.66 && (
        <g transform={`translate(640 180) scale(${narrow ? 1.25 : 1})`}>
          <rect x="0" y="0" width="150" height="70" rx="18" fill="#ffffff" />
          <circle cx="32" cy="35" r="16" fill="#5e7f63" />
          <text x="58" y="44" fontSize="26" fontWeight="700" fill="#2b2b2b">“हां”</text>
        </g>
      )}
    </svg>
  );
}

function Race() {
  const wrap = useRef(null);
  const reduced = useReducedMotion();
  const [p, setP] = useState(0);
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 640);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  useEffect(() => {
    if (reduced) return undefined;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = wrap.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        setP(clamp(-r.top / (r.height - window.innerHeight)));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [reduced]);

  if (reduced) {
    return (
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-4xl font-bold">A race against the rain</h2>
        <div className="mt-6 aspect-[12/5] overflow-hidden rounded-[32px]"><RaceScene p={1} /></div>
        <ol className="mt-6 space-y-3">{STOPS.map((s) => <li key={s.time} className="text-lg"><span className="font-semibold tabular-nums">{s.time}</span> {s.text}</li>)}</ol>
      </section>
    );
  }

  const active = STOPS.reduce((k, s, i) => (p >= s.at ? i : k), 0);
  return (
    <section ref={wrap} className="relative h-[340vh]" aria-label="A race against the rain">
      <div className="sticky top-0 flex h-screen flex-col overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-5 pt-8 sm:pt-12">
          <h2 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">A race against the rain</h2>
          <p className="mt-1 text-mitti-500">Keep scrolling. You are the clock.</p>
        </div>
        <div className="relative mx-auto mt-4 flex w-full max-w-6xl flex-1 flex-col px-5 pb-6">
          <div className="relative aspect-[41/28] overflow-hidden rounded-[32px] ring-1 ring-paper-200 sm:aspect-auto sm:flex-1">
            <RaceScene p={p} narrow={narrow} />
            <div className="max-sm:hidden sm:absolute sm:left-6 sm:top-6">
              <div key={active} className="rise max-w-xl rounded-3xl bg-white/95 p-5 shadow-xl backdrop-blur">
                <p className="text-sm font-semibold tabular-nums text-hara-700">{STOPS[active].time}</p>
                <p className="mt-1 text-xl font-semibold leading-snug sm:text-2xl">{STOPS[active].text}</p>
              </div>
            </div>
            <div className="absolute bottom-4 right-4 flex gap-1.5 sm:bottom-6 sm:right-6" aria-hidden>
              {STOPS.map((s, i) => <span key={s.time} className={`h-2 rounded-full transition-all ${i <= active ? 'w-8 bg-hara-600' : 'w-2 bg-white/80'}`} />)}
            </div>
          </div>
          <div key={`m${active}`} className="rise mt-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-paper-200 sm:hidden">
            <p className="text-sm font-semibold tabular-nums text-hara-700">{STOPS[active].time}</p>
            <p className="mt-1 text-xl font-semibold leading-snug">{STOPS[active].text}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ numbers
const FACTS = [
  { n: 2.49, fmt: (v) => `${v.toFixed(2)} lakh ha`, text: 'of standing rabi crops damaged by rain and hail in early April 2026, wheat worst hit.', src: 'ThePrint (PTI)', href: 'https://theprint.in/economy/unseasonal-rains-damage-rabi-crops-on-2-49-lakh-ha-wheat-most-affected-agri-minister/2901421' },
  { n: 29, fmt: (v) => `${Math.round(v)} of 38`, text: 'pre-monsoon days had rain or hail somewhere in India this year, across at least 24 states.', src: 'Down To Earth (CSE)', href: 'https://www.downtoearth.org.in/climate-change/pre-monsoon-season-emerging-as-new-high-risk-period-for-crops-analysis-shows' },
  { n: 41900, fmt: (v) => `${Math.round(v).toLocaleString('en-IN')}+`, text: 'custom hiring centres already rent out machines. The supply exists; reaching it fast does not.', src: 'Lok Sabha answer', href: 'https://eparlib.sansad.in/bitstream/123456789/2989204/1/AU370_l7gluj.pdf' },
  { n: 86, fmt: (v) => `${Math.round(v)}%`, text: 'of farm holdings are small or marginal, too small to own a harvester.', src: 'Sambodhi, Agriculture Census', href: 'https://sambodhi.co.in/sambodhipanels/wp-content/uploads/2023/04/ANNUAL-SURVEY-OF-STATE-OF-MARGINAL-FARMERS-IN-INDIA.pdf' },
];

function CountUp({ to, fmt, go }) {
  const reduced = useReducedMotion();
  const [v, setV] = useState(reduced ? to : 0);
  useEffect(() => {
    if (!go || reduced) return undefined;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t) => {
      const k = clamp((t - t0) / 1400);
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [go, to, reduced]);
  return <>{fmt(v)}</>;
}

function Numbers() {
  const ref = useRef(null);
  const go = useInView(ref, 0.25);
  return (
    <section ref={ref} className="mx-auto max-w-6xl px-5 py-20">
      <h2 className="font-display max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">The machines exist. The hours run out.</h2>
      <div className="mt-8 grid gap-x-10 gap-y-10 sm:grid-cols-2">
        {FACTS.map((f) => (
          <div key={f.src} className="border-t-2 border-mitti-700 pt-4">
            <p className="font-display text-5xl font-bold tabular-nums tracking-tight text-hara-700 sm:text-6xl"><CountUp to={f.n} fmt={f.fmt} go={go} /></p>
            <p className="mt-2 max-w-md text-lg text-mitti-600">{f.text}</p>
            <a href={f.href} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-mitti-500 underline underline-offset-4 hover:text-mitti-700">{f.src}</a>
          </div>
        ))}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Wispr Flow before / after
const RAW = 'Umm… haan, toh kal, matlab kal subah baarish aa rahi hai na, toh… mere teen acre dhaan, nahi nahi, saadhe teen acre, uske liye harvester chahiye, aur, uh, chaar mazdoor bhi.';
const CLEAN = 'Kal subah baarish aa rahi hai. Mere saadhe teen acre dhaan ke liye harvester aur chaar mazdoor chahiye.';

function WisprSlider() {
  const [v, setV] = useState(55);
  return (
    <section className="bg-mitti-700 py-20 text-white">
      <div className="mx-auto max-w-6xl px-5">
        <h2 className="font-display max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">People don’t speak in forms. Wispr Flow listens anyway.</h2>
        <p className="mt-3 max-w-2xl text-lg text-paper-200">A Kisan Mitra on a muddy road says it the way people really talk: fillers, restarts, a correction halfway through. Drag to see what reaches Fasal Rescue.</p>
        <div className="relative mt-8 overflow-hidden rounded-[32px] bg-white/5 ring-1 ring-white/10">
          <div className="grid">
            <p className="col-start-1 row-start-1 p-6 text-2xl leading-relaxed text-paper-200/80 sm:p-10 sm:text-3xl">{RAW}</p>
            <p className="col-start-1 row-start-1 bg-hara-700 p-6 text-2xl font-semibold leading-relaxed sm:p-10 sm:text-3xl" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>{CLEAN}</p>
          </div>
          <span className="pointer-events-none absolute inset-y-0 w-1 bg-genda-500" style={{ left: `calc(${v}% - 2px)` }} aria-hidden />
        </div>
        <label className="mt-5 flex items-center gap-4 text-[15px] text-paper-200">
          <span>As spoken</span>
          <input type="range" min="0" max="100" value={v} onChange={(e) => setV(Number(e.target.value))} className="story-range flex-1" aria-label="Compare spoken words with Wispr Flow text" />
          <span>Wispr Flow text</span>
        </label>
        <p className="mt-4 max-w-2xl text-sm text-paper-200/80">Illustration. Wispr Flow removes filler words and keeps the corrected detail. With a Wispr Flow API key, the app’s own mic sends speech to Wispr Flow; the Wispr Flow app also types straight into Fasal Rescue.</p>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ three ways in
const DOORS = [
  { href: '/?role=farmer', title: 'The farmer', text: 'One button, ten languages. Say the problem; hear the plan; say “haan”.', tone: 'bg-hara-100', icon: '🧑‍🌾' },
  { href: '/?role=provider', title: 'The harvester owner', text: 'Jobs arrive as a spoken offer. Accept with one word. Idle hours become income.', tone: 'bg-genda-100', icon: '🚜' },
  { href: '/?role=mitra', title: 'The Kisan Mitra', text: 'One dictation with Wispr Flow, many farmers. Each gets their own booking.', tone: 'bg-lilac-100', icon: '🗣️' },
];

function Doors() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20">
      <h2 className="font-display max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Three people, one voice-first system</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {DOORS.map((d) => (
          <a key={d.href} href={d.href} className={`group flex min-h-[17rem] flex-col rounded-[32px] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-mitti-700/10 ${d.tone}`}>
            <span className="text-5xl transition duration-300 group-hover:scale-110" aria-hidden>{d.icon}</span>
            <span className="mt-auto block text-2xl font-bold">{d.title}</span>
            <span className="mt-1 block text-[16px] text-mitti-600">{d.text}</span>
            <span className="mt-4 text-[15px] font-semibold text-hara-700 underline-offset-4 group-hover:underline">Open as {d.title.replace('The ', '').toLowerCase()}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

// How it grew: it started as one rescue, and every step came from the same farmer's next problem
const GREW = [
  { icon: Wheat, tag: 'Where it began', title: 'Fasal Rescue', body: 'Rain at dawn, wheat still standing. One spoken sentence books the harvester, the workers and the trolley before the clouds arrive. This was the whole first idea.' },
  { icon: ShieldCheck, tag: 'Then we kept listening', title: 'The same farmer had more problems', body: 'His crop got hit anyway, and the 72-hour insurance window slipped by. A trader paid below MSP. A fake "PM-Kisan KYC" message asked for his OTP. So came the claim countdown, the fraud and fair-price check, the account book, health triage and applications written by voice.' },
  { icon: Camera, tag: 'Then reading', title: 'For people who cannot read', body: 'Point the camera at a notice, a bill or a leaf and ask in your own words. The phone reads it out, catches scams, and writes replies for you.' },
  { icon: Landmark, tag: 'Then what he is owed', title: 'Yojana Mitra', body: 'Many farmers never hear of the schemes made for them. Ask anything ("pump ke liye paisa milega?") and hear which of 11 schemes fit, what you get, which papers, where to go.' },
  { icon: GraduationCap, tag: 'Then learning', title: 'Seekho, like Duolingo', body: 'Short games on spraying safely, the 72-hour rule and fraud, and a course to learn English or Hindi from your own language: words for the mandi, the bank and the doctor.' },
  { icon: Languages, tag: 'Then every voice', title: 'Every language Wispr Flow hears', body: '10 languages understood directly, and all 97 on Wispr Flow\'s list through translation: speak Malayalam, Urdu or Swahili and hear the answer in the same language.' },
  { icon: Lock, tag: 'Then trust', title: 'Built to be trusted', body: 'Only text is kept, never audio. "मेरा डेटा मिटाओ" erases it. An impact ledger counts what changed, with no names.' },
];

function Grew() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-16" aria-labelledby="grew-title">
      <p className="text-[14px] font-medium text-hara-700">How it grew</p>
      <h2 id="grew-title" className="mt-1 font-display text-[1.8rem] font-semibold leading-tight sm:text-[2.2rem]">From Fasal Rescue to Bolo Kisan</h2>
      <p className="mt-2 max-w-2xl text-[17px] text-mitti-600">It began as one rescue. Every feature after it came from the same farmer's next problem, so the name grew too.</p>
      <ol className="relative mt-8 space-y-6 border-l border-paper-200 pl-8">
        {GREW.map((g, i) => (
          <li key={g.title} className="relative">
            <span className={`absolute -left-[3.05rem] grid h-10 w-10 place-items-center rounded-full ring-4 ring-paper-100 ${i === 0 ? 'bg-hara-600 text-white' : 'bg-white text-hara-700 ring-paper-100'}`} aria-hidden><g.icon size={19} strokeWidth={1.75} /></span>
            <p className="text-[13px] font-medium text-mitti-500">{g.tag}</p>
            <p className="text-[18px] font-semibold leading-snug">{g.title}</p>
            <p className="mt-1 text-[16px] leading-relaxed text-mitti-600">{g.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-3xl bg-white p-5 ring-1 ring-paper-200">
        <span className="text-[15px] text-mitti-500 line-through decoration-mitti-500/50">Fasal Rescue</span>
        <ArrowDown size={16} className="-rotate-90 text-mitti-500" aria-hidden />
        <span className="text-xl font-semibold">Bolo Kisan · बोलो किसान</span>
        <span className="w-full text-[15px] text-mitti-600">बोलिए, काम हो जाएगा. Just speak, it gets done. Fasal Rescue lives on as its first button: फसल बचाओ.</span>
      </div>
    </section>
  );
}

export default function Story() {
  useEffect(() => { document.title = 'Bolo Kisan: it began as Fasal Rescue'; }, []);
  return (
    <div className="min-h-screen bg-paper-100 text-mitti-700">
      <header className="mx-auto flex max-w-6xl items-center gap-3 px-5 pt-5">
        <Mark size={40} />
        <span className="leading-tight"><span className="block text-lg font-bold">Bolo Kisan</span><span className="block text-[12px] text-mitti-500">began as Fasal Rescue</span></span>
        <nav className="ml-auto flex items-center gap-1 text-[15px] font-semibold">
          <a href="#grew-title" className="hidden rounded-full px-3 py-2 hover:bg-white sm:block">How it grew</a>
          <a href="#demo" className="hidden rounded-full px-3 py-2 hover:bg-white sm:block">Demo</a>
          <a href={VIDEO} target="_blank" rel="noreferrer" className="hidden rounded-full px-3 py-2 hover:bg-white sm:block">Video</a>
          <a href="/qr" className="hidden rounded-full px-3 py-2 hover:bg-white sm:block">Scan to try</a>
          <a href="/impact" className="hidden rounded-full px-3 py-2 hover:bg-white sm:block">Impact</a>
          <a href="/" className="rounded-full bg-mitti-700 px-4 py-2 text-white hover:bg-black">Open the app</a>
        </nav>
      </header>
      <Hero />
      <PaddyBand />
      <VoiceDemo />
      <Race />
      <Numbers />
      <Grew />
      <WisprSlider />
      <Doors />
      <footer className="border-t border-paper-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-8 text-[15px] text-mitti-500">
          <span className="font-semibold text-mitti-700">Built by Shivangi Kumari</span>
          <span>Scaler × Wispr Flow hackathon: India Runs on Voice · #BuildForBharat</span>
          <a href={GITHUB} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-mitti-700">Code on GitHub</a>
          <a href={VIDEO} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-mitti-700">Demo video</a>
          <span className="w-full text-sm">Providers, prices and bookings in the demo are simulated. News figures link to their sources.</span>
        </div>
      </footer>
    </div>
  );
}
