// /story: Bolo Kisan as a short film in seven chapters, for the stage and for judges.
// Characters, bookings and the harvest are fictional; every product behaviour shown is the
// real one (the engine numbers are a snapshot of the real ranking, and chapter 3 can run
// the live engine in a throwaway session that never books and is deleted afterwards).
import { useCallback, useEffect, useRef, useState } from 'react';
import { FarmerFigure, MitraFigure } from '../components/Farmer.jsx';
import Mark from '../components/Mark.jsx';
import { api } from '../api.js';
import { Check, ChevronDown, CloudRain, Pause, Play, Square, Volume2, VolumeX, ShieldAlert, Tractor, X } from 'lucide-react';

const GITHUB = 'https://github.com/Shivangi-06/fasal-rescue';
const VIDEO = 'https://youtu.be/7CPKVCHoaFg';
// verified against the repository on 12 Dec 2026 (server/src/lang, `npm test`)
const FACTS = { languages: 10, tests: 145, roles: 3, more: 86 };

const CHAPTERS = [
  { id: 'people', title: 'Meet the people' },
  { id: 'rain', title: 'The race against rain' },
  { id: 'sentence', title: 'One sentence' },
  { id: 'engine', title: 'The intelligence' },
  { id: 'wrong', title: 'When things go wrong' },
  { id: 'day', title: 'Beyond the harvest' },
  { id: 'ecosystem', title: 'One village to many' },
];

// one narration paragraph per chapter (read aloud only when asked)
const NARRATION = {
  hero: 'Four months of hard work. One night to save it. What if one sentence could change everything?',
  people: 'Meet Sunil, a small farmer with two acres of wheat. Ramesh, who owns a harvester. And Meena, a Kisan Mitra who helps forty families in Kanke. They are story characters.',
  rain: 'Six in the evening. The forecast says heavy rain from ten tomorrow morning. Sunil\'s wheat is still standing, and every app he knows wants typing, English and forms.',
  sentence: 'Sunil speaks the way he speaks. Wispr Flow turns his words into clean text. Then Bolo Kisan\'s own rules pull out the crop, the land, the deadline, the machine, the workers and the village. One word fixes a mistake, and nothing happens until he says yes.',
  engine: 'Bolo Kisan checks every harvester nearby. It skips anyone already on another farmer\'s job, keeps only those who can finish before the rain, prefers the ones online now, then the earliest, then the cheapest. And it says why. No AI key is needed.',
  wrong: 'Ramesh accepts by voice. An hour later his machine breaks. Bolo Kisan tells Sunil at once, offers the next best harvester, and books it when he says yes.',
  day: 'The rest of the day: a scam message, a fair price, a scheme application through Meena, the day\'s accounts, and a word game after dinner.',
  ecosystem: 'Farmers, machine owners and village helpers, on one engine, in ten languages. Technology should learn their language. Not the other way around.',
};

// ---------------------------------------------------------------- hooks
function useReducedMotion() {
  const [r, setR] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return undefined;
    const on = () => setR(m.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, []);
  return r;
}

function useInView(ref, threshold = 0.25) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (!('IntersectionObserver' in window)) { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}

function useScrollState() {
  const [state, setState] = useState({ progress: 0, active: null });
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const progress = max > 0 ? Math.min(1, scrollY / max) : 0;
      let active = null;
      for (const c of CHAPTERS) {
        const el = document.getElementById(c.id);
        if (el && el.getBoundingClientRect().top < innerHeight * 0.45) active = c.id;
      }
      setState((s) => (s.progress === progress && s.active === active ? s : { progress, active }));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  return state;
}

// a sequence of steps that plays once when shown (all at once with reduced motion)
function useSequence(count, { start, gap = 900, reduced }) {
  const [n, setN] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!start) return undefined;
    if (reduced) { setN(count); return undefined; }
    setN(0);
    const ids = Array.from({ length: count }, (_, i) => setTimeout(() => setN(i + 1), 350 + i * gap));
    return () => ids.forEach(clearTimeout);
  }, [start, count, gap, reduced, run]);
  return [n, () => setRun((r) => r + 1), setN];
}

// ---------------------------------------------------------------- art
const RAMESH = { turban: ['#5d8fb0', '#8fb3cc'], gamcha: '#d9a441', kurta: '#e7eef2' };

/** The Kanke landscape: low hills, a band of wheat, clouds; dusk, storm or night. */
function Landscape({ mood = 'dusk', rain = false, className = '', sacks = false }) {
  const sky = {
    dusk: ['#f4d9a8', '#faf3e3'],
    storm: ['#7d8794', '#c9c4b8'],
    night: ['#1d2b28', '#33463f'],
    morning: ['#cfe0d6', '#faf3e3'],
  }[mood];
  const dark = mood === 'night';
  const stalks = Array.from({ length: 46 }, (_, i) => i);
  return (
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${mood}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient>
      </defs>
      <rect width="1200" height="520" fill={`url(#sky-${mood})`} />
      {mood === 'dusk' && <circle cx="930" cy="250" r="70" fill="#e9b25a" opacity=".85" />}
      {mood === 'morning' && <circle cx="250" cy="200" r="58" fill="#f1c56d" opacity=".9" />}
      {dark && Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 211) % 1200} cy={20 + ((i * 97) % 200)} r={i % 3 ? 1.2 : 2} fill="#f6efdc" opacity=".7" />)}
      <g className="bk-cloud slow" opacity={mood === 'storm' ? 0.95 : 0.7}>
        <ellipse cx="220" cy="110" rx="170" ry="38" fill={mood === 'storm' ? '#5a6370' : '#fffaf0'} />
        <ellipse cx="300" cy="90" rx="110" ry="40" fill={mood === 'storm' ? '#646d79' : '#fffaf0'} />
      </g>
      <g className="bk-cloud" opacity={mood === 'storm' ? 0.95 : 0.6}>
        <ellipse cx="760" cy="80" rx="200" ry="42" fill={mood === 'storm' ? '#4e5662' : '#fffaf0'} />
        <ellipse cx="860" cy="60" rx="120" ry="38" fill={mood === 'storm' ? '#5a6370' : '#fffaf0'} />
      </g>
      <path d="M0 330 C180 270 360 300 560 280 C760 260 960 300 1200 270 L1200 520 L0 520 Z" fill={dark ? '#24372f' : '#a9c39a'} opacity=".9" />
      <path d="M0 370 C220 330 460 360 700 340 C900 325 1060 350 1200 330 L1200 520 L0 520 Z" fill={dark ? '#1b2a24' : '#7fa27a'} />
      <rect y="400" width="1200" height="120" fill={dark ? '#3b3325' : '#d5a54a'} />
      {stalks.map((i) => {
        const x = 10 + i * 26 + ((i * 13) % 9);
        const h = 70 + ((i * 37) % 40);
        const c = dark ? '#6b5a35' : i % 3 ? '#c8962f' : '#e2b85c';
        return (
          <g key={i} className="bk-sway" style={{ animationDelay: `${-(i % 7) * 0.5}s` }}>
            <path d={`M${x} 520 L${x} ${520 - h}`} stroke={c} strokeWidth="3" />
            <ellipse cx={x} cy={520 - h - 9} rx="5" ry="13" fill={c} />
          </g>
        );
      })}
      {sacks && [500, 560, 620, 680].map((x, i) => (
        <g key={x}><rect x={x} y={428 - (i % 2) * 6} width="48" height="50" rx="12" fill="#efe3c8" stroke="#8a6d3b" strokeWidth="2" /><path d={`M${x + 6} ${436 - (i % 2) * 6} h36`} stroke="#8a6d3b" strokeWidth="2" /></g>
      ))}
      {sacks && <path d="M480 422 C540 395 670 395 745 422 L745 432 L480 432 Z" fill="#4f6f8f" opacity=".9" />}
      {rain && (
        <g className="bk-rain" stroke={dark ? '#9fb4c8' : '#e8eef4'} strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 70 }, (_, i) => <line key={i} x1={(i * 173) % 1200} y1={(i * 59) % 300} x2={((i * 173) % 1200) - 8} y2={((i * 59) % 300) + 26} style={{ animationDelay: `${(i % 9) * 0.1}s` }} />)}
        </g>
      )}
    </svg>
  );
}

// ---------------------------------------------------------------- layout pieces
function Chapter({ id, n, title, children, tone = 'cream', wide = false }) {
  const ref = useRef(null);
  const seen = useInView(ref, 0.12);
  const bg = { cream: 'bg-paper-100 text-mitti-700', sage: 'bg-[#eef3ea] text-mitti-700', forest: 'bg-hara-600 text-paper-50', earth: 'bg-mitti-700 text-paper-50' }[tone];
  const muted = tone === 'forest' || tone === 'earth' ? 'text-paper-50/70' : 'text-mitti-500';
  return (
    <section id={id} ref={ref} aria-labelledby={`${id}-h`} className={`${seen ? 'bk-in' : ''} ${bg} scroll-mt-14 px-5 py-20 sm:px-8 sm:py-28`}>
      <div className={`mx-auto ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>
        <p className={`bk-reveal text-[15px] font-semibold ${muted}`}>Chapter {n} of 7</p>
        <h2 id={`${id}-h`} className="bk-reveal mt-2 max-w-3xl text-balance text-[2.2rem] font-semibold leading-[1.05] tracking-tight sm:text-[3.4rem]" style={{ '--d': '.08s' }}>{title}</h2>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

const Bubble = ({ me = false, children, label, className = '' }) => (
  <div className={`max-w-[22rem] ${me ? 'ml-auto' : ''} ${className}`}>
    {label && <p className={`mb-1 text-[12px] lg:text-[14px] lg:text-[16px] font-semibold text-mitti-500 ${me ? 'text-right' : ''}`}>{label}</p>}
    <p className={`rounded-2xl px-4 py-2.5 text-[16px] leading-snug ${me ? 'rounded-br-md bg-hara-600 text-white' : 'rounded-bl-md bg-white text-mitti-700 ring-1 ring-paper-200'}`}>{children}</p>
  </div>
);

const Tag = ({ tone = 'paper', children }) => {
  const t = { paper: 'bg-paper-100 text-mitti-600', sim: 'bg-genda-100 text-mitti-700', live: 'bg-hara-100 text-hara-800', wispr: 'bg-lilac-100 text-lilac-600', warn: 'bg-kumkum-100 text-kumkum-600' }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] lg:text-[14px] lg:text-[16px] font-semibold ${t}`}>{children}</span>;
};

// ---------------------------------------------------------------- narration
function Narrator({ active }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [state, setState] = useState('idle'); // idle | playing | paused
  const [muted, setMuted] = useState(false);
  const queue = useRef([]);
  const stop = useCallback(() => { queue.current = []; window.speechSynthesis?.cancel(); setState('idle'); }, []);
  const speakNext = useCallback(() => {
    const id = queue.current.shift();
    if (!id) { setState('idle'); return; }
    if (id !== 'hero') document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const u = new SpeechSynthesisUtterance(NARRATION[id]);
    const v = window.speechSynthesis.getVoices().find((x) => /en[-_]IN/i.test(x.lang)) || window.speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang));
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-IN';
    u.rate = 0.98;
    u.onend = () => setTimeout(speakNext, 500);
    window.speechSynthesis.speak(u);
  }, []);
  const play = () => {
    if (muted) setMuted(false);
    if (state === 'paused') { window.speechSynthesis.resume(); setState('playing'); return; }
    const from = Math.max(0, CHAPTERS.findIndex((c) => c.id === active));
    queue.current = [...(active ? [] : ['hero']), ...CHAPTERS.slice(from).map((c) => c.id)];
    window.speechSynthesis.cancel();
    setState('playing');
    speakNext();
  };
  const pause = () => { window.speechSynthesis.pause(); setState('paused'); };
  const mute = () => { setMuted((m) => !m); stop(); };
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  if (!supported) return null;
  const btn = 'grid h-8 w-8 place-items-center rounded-full text-mitti-700 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-hara-600';
  return (
    <div className="flex shrink-0 items-center rounded-full bg-paper-200/70 p-0.5 sm:pl-2.5" role="group" aria-label="Narration">
      <span className="hidden pr-1 text-[13px] font-semibold text-mitti-600 md:inline">{state === 'playing' ? 'Narrating…' : state === 'paused' ? 'Paused' : 'Narrate'}</span>
      {state === 'playing'
        ? <button type="button" onClick={pause} className={btn} aria-label="Pause narration"><Pause size={18} /></button>
        : <button type="button" onClick={play} className={btn} aria-label={state === 'paused' ? 'Resume narration' : 'Play narration from this chapter'}><Play size={18} /></button>}
      {state !== 'idle' && <button type="button" onClick={stop} className={btn} aria-label="Stop narration"><Square size={16} /></button>}
      <button type="button" onClick={mute} className={`${btn} ${state === 'idle' && !muted ? 'hidden sm:grid' : ''}`} aria-pressed={muted} aria-label={muted ? 'Unmute narration' : 'Mute narration'}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
    </div>
  );
}

// ---------------------------------------------------------------- chapter 3: one sentence
const MESSY = [
  { t: 'हां… तो, उम्म… ', k: 'filler' },
  { t: 'कल सुबह, दस बजे से, ', k: '' },
  { t: 'heavy rain बोल रहे हैं ना… ', k: '' },
  { t: 'मेरा wheat, दो acre… ', k: '' },
  { t: 'नहीं-नहीं, हां, दो ही… ', k: 'filler' },
  { t: 'कांके में खड़ा है… harvester चाहिए, और… चार मज़दूर भी, कल सुबह तक।', k: '' },
];
const CLEAN = 'कल सुबह दस बजे से भारी बारिश है, मेरा दो एकड़ गेहूं कांके में खड़ा है, हार्वेस्टर और चार मज़दूर चाहिए, कल सुबह तक।';
const CORRECTION = 'दो नहीं, तीन एकड़ है';
const FIELDS = [
  ['crop', 'Crop', 'फसल', 'गेहूं'],
  ['acres', 'Land', 'खेत', '2 एकड़'],
  ['deadline', 'Deadline', 'कब तक', 'कल सुबह तक'],
  ['machine', 'Machine', 'मशीन', 'हार्वेस्टर'],
  ['workers', 'Workers', 'मज़दूर', '4'],
  ['village', 'Village', 'गांव', 'कांके'],
];

function SentenceDemo({ start, reduced }) {
  // 1 messy, 2 clean, 3..8 fields, 9 read-back, 10 correction, 11 corrected, 12 yes
  const [n, replay] = useSequence(12, { start, gap: 850, reduced });
  const stage = n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : 3;
  const fieldsShown = Math.max(0, Math.min(6, n - 2));
  const corrected = n >= 11;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
      <div className="space-y-4">
        <ol className="flex flex-wrap gap-2 text-[14px] lg:text-[16px] font-semibold" aria-label="Stages">
          {['Sunil speaks', 'Wispr Flow writes', 'Bolo Kisan understands'].map((s, i) => (
            <li key={s} className={`rounded-full px-3 py-1.5 ring-1 transition ${stage > i ? (i === 1 ? 'bg-lilac-600 text-white ring-lilac-600' : 'bg-hara-600 text-white ring-hara-600') : 'bg-white text-mitti-500 ring-paper-200'}`}>{i + 1}. {s}</li>
          ))}
        </ol>

        <figure className="rounded-[26px] bg-white p-5 ring-1 ring-paper-200">
          <figcaption className="mb-2 flex flex-wrap items-center gap-2 text-[13px] lg:text-[15px] font-semibold text-mitti-500">How he actually talks <Tag tone="sim">illustrative</Tag></figcaption>
          <p className="text-[19px] leading-relaxed text-mitti-600" lang="hi">
            {MESSY.map((m, i) => <span key={i} className={m.k === 'filler' ? 'text-mitti-500/70 italic' : ''}>{m.t}</span>)}
          </p>
          <p className="mt-2 text-[13px] lg:text-[15px] text-mitti-500">Pauses, fillers, Hindi and English mixed, a self-correction halfway.</p>
        </figure>

        <figure className={`rounded-[26px] p-5 ring-1 transition duration-500 ${n >= 2 ? 'bg-lilac-100 ring-lilac-600/30' : 'bg-white/60 opacity-50 ring-paper-200'}`}>
          <figcaption className="mb-2 flex flex-wrap items-center gap-2 text-[13px] lg:text-[15px] font-semibold text-lilac-600">Wispr Flow: voice → clean text <Tag tone="sim">illustrative, not a recorded transcript</Tag></figcaption>
          <p className="text-[19px] font-medium leading-relaxed text-mitti-700" lang="hi">{CLEAN}</p>
          <p className="mt-2 text-[13px] lg:text-[15px] text-mitti-500">Wispr Flow types into the app's speaking bar like a keyboard. In the app, a message gets the 🟣 Wispr Flow badge only when the server matches it to a real Wispr Flow transcript.</p>
        </figure>
      </div>

      <div className="rounded-[30px] bg-hara-600 p-5 text-paper-50 sm:p-7">
        <p className="text-[13px] lg:text-[15px] font-semibold text-paper-50/75">Bolo Kisan: text → a structured request · own rules, 10 languages, no AI key</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-live="polite">
          {FIELDS.map(([id, en, hi, v], i) => {
            const show = i < fieldsShown;
            const value = id === 'acres' && corrected ? '3 एकड़' : v;
            return (
              <div key={id} className={`rounded-2xl p-3 transition ${show ? 'bk-chip bg-paper-50 text-mitti-700' : 'bg-white/10 text-transparent'} ${id === 'acres' && corrected ? 'bk-flash ring-2 ring-genda-500' : ''}`}>
                <p className={`text-[12px] lg:text-[14px] lg:text-[16px] font-semibold ${show ? 'text-mitti-500' : 'text-paper-50/40'}`}>{en} · {hi}</p>
                <p className="mt-0.5 text-[20px] font-semibold" lang="hi">{show ? value : '—'}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-5 space-y-2.5">
          {n >= 9 && <div className="bk-chip"><Bubble label="Bolo Kisan reads it back"><span lang="hi">गेहूं, 2 एकड़, कांके, कल सुबह तक। हार्वेस्टर और 4 मज़दूर। सही है?</span></Bubble></div>}
          {n >= 10 && <div className="bk-chip"><Bubble me label="Sunil corrects one field"><span lang="hi">{CORRECTION}</span></Bubble></div>}
          {n >= 11 && <div className="bk-chip"><Bubble label="Only that field changes"><span lang="hi">ठीक है, बदल दिया: 3 एकड़। सही है?</span></Bubble></div>}
          {n >= 12 && <div className="bk-chip"><Bubble me label="Nothing is booked until he says yes"><span lang="hi">हां, सही है</span></Bubble></div>}
        </div>
        <button type="button" onClick={replay} className="mt-5 rounded-full bg-white/15 px-4 py-2 text-[14px] lg:text-[16px] font-semibold hover:bg-white/25">↺ Replay</button>
      </div>
    </div>
  );
}

const CROP_HI = { wheat: 'गेहूं', paddy: 'धान', maize: 'मक्का' };
const MACHINE_HI = { harvester: 'हार्वेस्टर', tractor: 'ट्रैक्टर', reaper: 'रीपर', thresher: 'थ्रेशर', transport: 'गाड़ी' };

/** Sends the same sentences to the real engine in a throwaway session, stops before booking, deletes it. */
function LiveRun() {
  const [state, setState] = useState('idle');
  const [out, setOut] = useState(null);
  const run = async () => {
    setState('running');
    setOut(null);
    let id = null;
    try {
      const s = await api.createSession('hi');
      id = s.id;
      const a = await api.send(id, CLEAN);
      const b = await api.send(id, CORRECTION);
      const c = await api.send(id, 'हां, सही है');
      setOut({ first: a.session.request, fixed: b.session.request, plan: c.session.plan, reply: c.reply, stage: c.session.stage });
      setState('done');
    } catch {
      setState('failed');
    } finally {
      if (id) api.forget(id).catch(() => {});
    }
  };
  const req = out?.fixed;
  return (
    <div className="mt-8 rounded-[26px] bg-white p-5 ring-1 ring-paper-200 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[18px] font-semibold">Run it on the real engine</p>
          <p className="text-[14px] lg:text-[16px] text-mitti-500">Sends the clean sentence, the correction and “हां” to Bolo Kisan's live server in a separate, throwaway session. It stops at the plan (nothing is booked, no provider is held) and the session is deleted at once.</p>
        </div>
        <button type="button" onClick={run} disabled={state === 'running'} className="shrink-0 rounded-full bg-hara-600 px-5 py-3 text-[16px] font-semibold text-white hover:bg-hara-700 disabled:opacity-50">{state === 'running' ? 'Running…' : state === 'done' ? 'Run again' : 'Run it live'}</button>
      </div>
      {state === 'failed' && <p className="mt-4 rounded-2xl bg-kumkum-100 px-4 py-3 text-[15px] text-kumkum-600">The server could not be reached. Open this page from the running app (npm start) to use the live run.</p>}
      {state === 'done' && req && (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 flex items-center gap-2 text-[13px] lg:text-[15px] font-semibold text-mitti-500"><Tag tone="live">live result</Tag> what the engine understood</p>
            <dl className="grid grid-cols-2 gap-2 text-[15px]">
              {[
                ['Crop', CROP_HI[req.crop] || req.crop],
                ['Land', `${out.first.farmSize?.acres} → ${req.farmSize?.acres} एकड़`],
                ['Deadline', req.deadline ? `${req.deadline.hours} घंटे के अंदर` : '—'],
                ['Machine', (req.machinery || []).map((m) => MACHINE_HI[m] || m).join(', ')],
                ['Workers', req.labour],
                ['Village', req.village],
              ].map(([k, v]) => <div key={k} className="rounded-xl bg-paper-100 px-3 py-2"><dt className="text-[12px] lg:text-[14px] lg:text-[16px] text-mitti-500">{k}</dt><dd className="font-semibold" lang="hi">{String(v ?? '—')}</dd></div>)}
            </dl>
          </div>
          <div>
            <p className="mb-2 flex items-center gap-2 text-[13px] lg:text-[15px] font-semibold text-mitti-500"><Tag tone="live">live result</Tag> the plan it made (stopped before booking)</p>
            <ul className="space-y-2 text-[15px]">
              {out.plan?.items?.map((i) => (
                <li key={i.providerId} className="rounded-xl bg-paper-100 px-3 py-2">
                  <span className="font-semibold">{i.name}</span> · {i.type === 'labour' ? `${i.workers} मज़दूर` : MACHINE_HI[i.type]} · {i.etaMinutes} min · ₹{i.cost.toLocaleString('en-IN')}
                  {i.why && <span className="block text-[13px] lg:text-[15px] text-mitti-500">why: {[i.why.onTime && 'in time', i.why.nearest && `nearest (${i.distanceKm} km)`, i.why.online && 'app open now', i.why.considered > 1 && `of ${i.why.considered} checked`, i.why.busy && `${i.why.busy} busy elsewhere`].filter(Boolean).join(' · ')}</span>}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[13px] lg:text-[15px] text-mitti-500">Stage: {out.stage} · session deleted · providers and prices are the simulated pilot data.</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- chapter 4: the intelligence
// a snapshot of the real ranking (server/src/matcher.js) for 3 acres of wheat in Kanke with a
// 16-hour deadline, scripted for the story: Suresh is shown as busy on another farmer's job
const CANDIDATES = [
  { id: 'P01', name: 'Ramesh Mahto', from: 'Kanke', km: 3, eta: '40 min', done: '~3.7 h', cost: 6600, note: 'app open now', pick: true },
  { id: 'P03', name: 'Anil Munda', from: 'Ormanjhi', km: 20.7, eta: '1 h 39 min', done: '~4.4 h', cost: 7200, note: 'in time' },
  { id: 'P04', name: 'Birsa Agro Services', from: 'Mandar', km: 29.3, eta: '7 h 38 min', done: '~10.6 h', cost: 5700, note: 'cheapest, but arrives 7 h later' },
  { id: 'P02', name: 'Suresh Oraon', from: 'Bero', km: 38.6, eta: '—', done: '—', cost: null, note: 'on another farmer’s job: skipped', busy: true },
];

function MatchLedger({ start, reduced }) {
  const [n, replay] = useSequence(7, { start, gap: 800, reduced });
  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <div className="overflow-hidden rounded-[26px] bg-white ring-1 ring-paper-200">
          <div className="flex items-center justify-between gap-2 border-b border-paper-200 px-5 py-3 text-[13px] lg:text-[15px] font-semibold text-mitti-500">
            <span>Harvesters near Kanke · 3 acres wheat · rain in 16 h</span>
            <Tag tone="sim">snapshot · simulated providers</Tag>
          </div>
          <ul>
            {CANDIDATES.map((c, i) => {
              const show = n > i;
              const settled = n >= 5;
              return (
                <li key={c.id} className={`grid grid-cols-[1fr_auto] items-center gap-3 border-b border-paper-200 px-5 py-3.5 transition duration-500 last:border-0 ${show ? 'opacity-100' : 'opacity-0'} ${settled && c.pick ? 'bg-hara-100' : ''} ${settled && c.busy ? 'bg-paper-100' : ''}`}>
                  <div className="min-w-0">
                    <p className={`text-[17px] font-semibold ${settled && c.busy ? 'text-mitti-500 line-through decoration-2' : ''}`}>{c.name} <span className="text-[14px] lg:text-[16px] font-normal text-mitti-500">· {c.from} · {c.km} km</span></p>
                    <p className="text-[14px] lg:text-[16px] text-mitti-500">arrives {c.eta} · done {c.done} · <span className={c.busy ? 'font-semibold text-kumkum-600' : c.pick ? 'font-semibold text-hara-700' : ''}>{c.note}</span></p>
                  </div>
                  <div className="text-right">
                    {c.cost ? <p className="text-[17px] font-semibold">₹{c.cost.toLocaleString('en-IN')}</p> : <X size={18} className="ml-auto text-kumkum-600" aria-label="skipped" />}
                    {settled && c.pick && <span className="bk-chip mt-1 inline-flex items-center gap-1 rounded-full bg-hara-600 px-2.5 py-0.5 text-[12px] lg:text-[14px] lg:text-[16px] font-bold text-white"><Check size={13} /> chosen</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        {n >= 6 && (
          <div className="bk-chip mt-4 rounded-[22px] bg-white p-4 ring-1 ring-paper-200">
            <p className="text-[13px] lg:text-[15px] font-semibold text-mitti-500">Said out loud, and shown on the card</p>
            <p className="mt-1 text-[18px] font-medium" lang="hi">Ramesh Mahto को चुना: समय पर पहुंचेंगे, सबसे नज़दीक (3 km), अभी ऐप पर उपलब्ध। 1 और अभी दूसरे किसान के काम पर हैं।</p>
          </div>
        )}
        {n >= 7 && (
          <div className="bk-chip mt-3 rounded-[22px] bg-genda-100 p-4">
            <p className="text-[15px] font-semibold">At “हां, कन्फर्म कर दो” it checks again.</p>
            <p className="text-[15px] text-mitti-600">If Ramesh was booked by another farmer a moment earlier, Sunil hears “माफ़ कीजिए… मैंने नई योजना बनाई है” and a new plan. Never a double booking. Tested with eight farmers and a Kisan Mitra confirming at the same instant.</p>
          </div>
        )}
        <button type="button" onClick={replay} className="mt-4 rounded-full bg-white px-4 py-2 text-[14px] lg:text-[16px] font-semibold ring-1 ring-paper-200 hover:ring-hara-500">↺ Replay</button>
      </div>

      <div className="space-y-5">
        <p className="text-[19px] leading-relaxed text-mitti-600">Every candidate is scored by the same four questions, in this order:</p>
        <ol className="space-y-3">
          {[
            ['Can they finish before the rain?', 'Arrival = time until free + travel; finish = arrival + acres ÷ machine speed.'],
            ['Are they online right now?', 'An open Seva Saathi app means a real person can answer within seconds.'],
            ['Who arrives first?', 'Once the deadline is safe, earlier beats cheaper in a race against rain.'],
            ['Who is cheapest?', 'The last tie-breaker, never the first.'],
          ].map(([q, a], i) => (
            <li key={q} className="grid grid-cols-[2.2rem_1fr] gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-hara-600 text-[15px] font-bold text-white">{i + 1}</span>
              <span><span className="block text-[17px] font-semibold">{q}</span><span className="text-[15px] text-mitti-500">{a}</span></span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2 pt-2">
          {['Deadline-aware', 'Explains its choice', 'No double booking', 'Re-checks at “yes”', 'Confirmed by voice', 'No AI key needed'].map((t) => <Tag key={t} tone="live">{t}</Tag>)}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- chapter 5: when things go wrong
const WRONG = [
  { t: '6:08 PM', who: 'ramesh', say: 'हां, आ रहा हूं', note: 'Ramesh accepts by voice on the Seva Saathi app.' },
  { t: '6:08 PM', who: 'sunil', say: 'Ramesh Mahto ने आपका काम स्वीकार कर लिया है। वे लगभग 40 मिनट में पहुंचेंगे।', note: 'Sunil hears it at once, out loud.' },
  { t: '7:02 PM', who: 'ramesh', say: 'माफ़ कीजिए, मशीन खराब हो गई, नहीं आ पाऊंगा', note: 'The machine breaks. Ramesh taps “नहीं आ पाऊंगा”.' },
  { t: '7:02 PM', who: 'sunil', say: 'सूचना: Ramesh Mahto ने बुकिंग रद्द कर दी। बैकअप मिला: Anil Munda का हार्वेस्टर, 99 मिनट में, खर्च 7,200 रुपये। क्या मैं इसे बुक करूं?', note: 'The next best harvester, with its price, before anything changes.' },
  { t: '7:03 PM', who: 'farmer', say: 'हां, बैकअप भेज दो', note: 'Sunil confirms by voice. Anil Munda is booked.' },
];

function WrongDemo({ start, reduced }) {
  const [step, setStep] = useState(reduced ? WRONG.length : 0);
  useEffect(() => { if (start && !reduced) { const id = setTimeout(() => setStep(1), 500); return () => clearTimeout(id); } return undefined; }, [start, reduced]);
  const done = step >= WRONG.length;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
      <div>
        <ol className="space-y-3" aria-live="polite">
          {WRONG.slice(0, step).map((w, i) => (
            <li key={i} className={`bk-chip flex gap-3 ${w.who === 'farmer' ? 'flex-row-reverse text-right' : ''}`}>
              <div className="shrink-0">{w.who === 'ramesh' ? <FarmerFigure size={46} {...RAMESH} /> : <FarmerFigure size={46} />}</div>
              <div className="min-w-0">
                <p className="text-[12px] lg:text-[14px] lg:text-[16px] font-semibold text-paper-50/60">{w.t} · {w.who === 'ramesh' ? 'Ramesh (Seva Saathi)' : w.who === 'sunil' ? 'Bolo Kisan to Sunil' : 'Sunil'}</p>
                <p className={`mt-1 inline-block rounded-2xl px-4 py-2.5 text-[16px] leading-snug ${w.who === 'farmer' ? 'bg-genda-500 text-mitti-700' : 'bg-white text-mitti-700'}`} lang="hi">{w.say}</p>
                <p className="mt-1 text-[13px] lg:text-[15px] text-paper-50/70">{w.note}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-2">
          {!done && <button type="button" onClick={() => setStep((s) => s + 1)} className="rounded-full bg-genda-500 px-5 py-3 text-[16px] font-semibold text-mitti-700 hover:bg-genda-400">{step === 0 ? 'Start' : 'Next →'}</button>}
          {step > 0 && <button type="button" onClick={() => setStep(0)} className="rounded-full bg-white/10 px-4 py-3 text-[15px] font-semibold hover:bg-white/20">↺ Restart</button>}
        </div>
        <p className="mt-4 text-[13px] lg:text-[15px] text-paper-50/60">An illustration of the real two-sided flow (tested end to end in <code>engine.test.js</code> and in a three-browser run). Times follow the engine's estimates.</p>
      </div>

      <figure className={`relative overflow-hidden rounded-[30px] transition duration-1000 ${done ? 'opacity-100' : 'opacity-40'}`}>
        <Landscape mood="night" sacks={done} className="h-full min-h-[320px] w-full" />
        <div className="absolute inset-x-0 top-0 p-5">
          <p className="text-[13px] lg:text-[15px] font-semibold text-paper-50/80">11:30 PM · Kanke</p>
          <p className="mt-1 max-w-xs text-[22px] font-semibold leading-tight text-paper-50">{done ? 'The wheat is cut and covered before midnight.' : 'Waiting for a harvester…'}</p>
        </div>
        {done && <span className="bk-chip absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[14px] lg:text-[16px] font-semibold text-mitti-700"><Tractor size={16} className="text-hara-700" /> Anil Munda's harvester, under headlights</span>}
        <figcaption className="absolute bottom-4 right-4"><Tag tone="sim">illustration · fictional outcome</Tag></figcaption>
      </figure>
    </div>
  );
}

// ---------------------------------------------------------------- chapter 6: the day
const DAY = [
  { t: '11 AM', h: 'Nobody can fool him', convo: [['them', '📩 “आपका PM-Kisan खाता बंद होगा। OTP बताइए।”'], ['me', 'यह मैसेज सही है?'], ['them', 'यह धोखा है। कुछ भी न बताएं, न पैसे भेजें। OTP, पिन या पासवर्ड मांगा जा रहा है। बैंक और सरकार यह कभी नहीं मांगते। धोखा हो जाए तो 1930 पर फ़ोन करें।'], ['me', 'व्यापारी गेहूं का 2000 रुपये क्विंटल दे रहा है, सही है?'], ['them', 'सावधान: गेहूं का सरकारी समर्थन मूल्य (MSP, रबी 2026-27) ₹2,585 प्रति क्विंटल है। व्यापारी ₹2,000 दे रहा है, यानी ₹585 प्रति क्विंटल कम।']], preview: { title: 'Fraud + fair-price check', lines: ['Red card with 1930 for scam signs', 'MSP from official CCEA announcements', 'Works offline, no AI key'] } },
  { t: '2 PM', h: 'Meena helps many families', convo: [['me', 'सुनीता देवी, 2 एकड़ गेहूं, 4 मज़दूर। बिरसा जी, पीएम-किसान की किस्त नहीं आई।'], ['them', '2 किसानों की बुकिंग तैयार, पुष्टि बाकी। बिरसा जी की अर्ज़ी तैयार: सेवा में, जिला कृषि अधिकारी…'], ['them', 'पीएम-किसान: पात्र परिवारों को साल में ₹6,000, तीन किस्तों में। हेल्पलाइन 155261।']], preview: { title: 'Kisan Mitra desk', lines: ['One dictation, a booking per farmer', 'Applications in proper format', 'Confirms only after each farmer says yes'] } },
  { t: '5 PM', h: 'The day’s accounts, by voice', convo: [['me', 'दो क्विंटल धान चार हज़ार दो सौ में बेचा, खाद बारह सौ का खरीदा'], ['them', 'लिख लिया: बिक्री ₹4,200, खाद ₹1,200। कुल कमाई ₹4,200, खर्च ₹1,200, बचत ₹3,000।']], preview: { title: 'Hisaab (account book)', lines: ['Spoken amounts understood', '“गलत है” undoes the last entry', 'Stays in his session, deletable'] } },
  { t: '8 PM', h: 'A game after dinner', convo: [['them', '🥔 आलू को इंग्लिश में क्या कहते हैं?'], ['me', 'पोटैटो'], ['them', 'शाबाश! +10 XP, 5 दिन लगातार 🔥']], preview: { title: 'Seekho (learn)', lines: ['English or Hindi from his own language', 'Words for the bank, mandi, doctor', 'Quizzes on spray safety and schemes'] } },
];

function DayTimeline() {
  const [i, setI] = useState(0);
  const d = DAY[i];
  return (
    <div>
      <div role="tablist" aria-label="Times of day" className="relative grid grid-cols-4 gap-1 rounded-full bg-white p-1 ring-1 ring-paper-200">
        {DAY.map((x, k) => (
          <button key={x.t} role="tab" type="button" aria-selected={k === i} aria-controls="day-panel" onClick={() => setI(k)}
            className={`rounded-full px-2 py-2.5 text-[15px] font-semibold transition sm:text-[17px] ${k === i ? 'bg-hara-600 text-white' : 'text-mitti-600 hover:bg-paper-100'}`}>{x.t}</button>
        ))}
      </div>
      <div id="day-panel" role="tabpanel" key={d.t} className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h3 className="text-[1.7rem] font-semibold leading-tight">{d.h}</h3>
          <div className="mt-5 space-y-3">
            {d.convo.map(([who, text], k) => (
              <div key={k} className="bk-chip" style={{ animationDelay: `${k * 0.12}s` }}><Bubble me={who === 'me'}><span lang="hi">{text}</span></Bubble></div>
            ))}
          </div>
        </div>
        <aside className="self-start rounded-[26px] bg-white p-5 ring-1 ring-paper-200">
          <p className="text-[13px] lg:text-[15px] font-semibold text-mitti-500">In the app</p>
          <p className="mt-1 text-[20px] font-semibold">{d.preview.title}</p>
          <ul className="mt-3 space-y-2 text-[15px] text-mitti-600">
            {d.preview.lines.map((l) => <li key={l} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-hara-700" />{l}</li>)}
          </ul>
        </aside>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- chapter 7: ecosystem
function Network() {
  return (
    <svg viewBox="0 0 640 360" className="h-auto w-full" role="img" aria-labelledby="net-t">
      <title id="net-t">Farmers, Seva Saathis and Kisan Mitras connected through the Bolo Kisan engine</title>
      {[[120, 80], [80, 180], [120, 280], [520, 90], [560, 200], [520, 290]].map(([x, y], i) => (
        <line key={i} x1="320" y1="180" x2={x} y2={y} stroke="#a9c39a" strokeWidth="2" strokeDasharray={i > 2 ? '0' : '5 6'} />
      ))}
      <line x1="320" y1="180" x2="320" y2="40" stroke="#d5a54a" strokeWidth="2" />
      <circle cx="320" cy="180" r="66" fill="#faf8ef" />
      <text x="320" y="174" textAnchor="middle" fontSize="20" fontWeight="600" fill="#204B35">Bolo Kisan</text>
      <text x="320" y="196" textAnchor="middle" fontSize="12.5" fill="#493D30">one engine</text>
      <text x="320" y="212" textAnchor="middle" fontSize="12.5" fill="#493D30">10 languages</text>
      {[[120, 80, 'Farmer'], [80, 180, 'Farmer'], [120, 280, 'Farmer']].map(([x, y, t], i) => (
        <g key={i}><circle cx={x} cy={y} r="34" fill="#d5a54a" /><text x={x} y={y + 5} textAnchor="middle" fontSize="13" fontWeight="600" fill="#2a231b">{t}</text></g>
      ))}
      {[[520, 90, 'Harvester'], [560, 200, 'Tractor'], [520, 290, 'Labour team']].map(([x, y, t], i) => (
        <g key={i}><circle cx={x} cy={y} r="38" fill="#a9c39a" /><text x={x} y={y + 5} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="#1b2a24">{t}</text></g>
      ))}
      <g><rect x="250" y="12" width="140" height="40" rx="20" fill="#7a6cb8" /><text x="320" y="37" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff">Kisan Mitra</text></g>
      <text x="40" y="345" fontSize="12" fill="#faf8ef" opacity=".75">Farmers speak or Meena speaks for them</text>
      <text x="600" y="345" textAnchor="end" fontSize="12" fill="#faf8ef" opacity=".75">Seva Saathis answer jobs by voice</text>
    </svg>
  );
}

function Evidence() {
  const items = [
    ['Architecture', 'React + Vite client, Node + Express server, sessions stored as JSON. Understanding (nlu.js), dialogue (dialog.js), ranking (matcher.js), conflict checks (busyProviders + re-check at “yes”), live jobs (live.js). Wispr Flow: desktop/phone dictation into the speaking bar, or the built-in Wispr Flow mic through its API. Details: docs/EVIDENCE.md.'],
    ['Fallbacks', 'No AI key: the whole rescue still works. No Wispr Flow key: device speech recognition. Mic blocked: says so and offers typing or Wispr Flow. Network drop: status line plus “send again”. Provider declines, withdraws or is taken: next best backup by voice. Outside the 5 pilot villages: example providers, said out loud.'],
    ['Tests', `${FACTS.tests} automated tests pass (npm test, 12 Dec 2026), including simultaneous confirmations, every cancel prompt in all 10 languages, distress and emergencies in 10 languages, and the Wispr Flow label check. Browser runs on phone and laptop. 38 off-script requests and 13 safety questions, first-run failures published (docs/OFFSCRIPT.md).`],
    ['Simulated vs real', 'Real: language understanding, dialogue, ranking, conflict checks, backup logic, live jobs between open devices, Wispr Flow API transcription (with a key), live weather. Simulated: the 20 pilot providers, their prices and phones, travel progress (1 demo second = 1 minute), and every booking (no payment, no SMS).'],
    ['Data kept', 'The app never saves audio; your browser or Wispr Flow turns speech into text. The conversation text and small previews of the last few photos (up to 40 KB) are kept on the server until “मेरा डेटा मिटाओ” deletes them. The impact page counts usage without names or numbers.'],
    ['Languages', `${FACTS.languages} Indian languages are understood directly with no key. ${FACTS.more} more Wispr Flow languages work through optional translation, which needs an AI key and a device that can speak that language. The newest translations are not yet reviewed by native speakers.`],
    ['Facts and sources', 'Wheat MSP ₹2,585/quintal for Rabi marketing season 2026-27 (CCEA, 1 Oct 2025; ₹2,610 from April 2027). PM-Kisan: ₹6,000 a year in three instalments, helpline 155261. Fraud 1930, ambulance 108, emergency 112. Checked 12 Dec 2026.'],
    ['Known limitations', 'Real microphone and Wispr Flow dictation not yet tested on the stage laptop; Docker not verified in the build environment; one server process (several would need a shared lock); a job too big for one machine is reported but not split; livestock questions not covered. Full list: docs/EVIDENCE.md §6.'],
  ];
  return (
    <div className="divide-y divide-white/15 rounded-[26px] bg-white/5 ring-1 ring-white/15">
      {items.map(([h, t]) => (
        <details key={h} className="group px-5 py-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-[17px] font-semibold marker:hidden">
            {h}<ChevronDown size={20} className="shrink-0 transition group-open:rotate-180" aria-hidden />
          </summary>
          <p className="pb-4 text-[15px] leading-relaxed text-paper-50/80">{t}</p>
        </details>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- page
export default function Story() {
  useEffect(() => { document.title = 'Bolo Kisan · One village. One day. Three people. One voice.'; }, []);
  const reduced = useReducedMotion();
  const { progress, active } = useScrollState();
  const s3 = useRef(null); const s3in = useInView(s3, 0.3);
  const s4 = useRef(null); const s4in = useInView(s4, 0.3);
  const s5 = useRef(null); const s5in = useInView(s5, 0.3);

  return (
    <div className="bg-paper-100 text-mitti-700">
      <a href="#people" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">Skip to the story</a>

      {/* sticky chapter bar + progress */}
      <nav aria-label="Chapters" className="sticky top-0 z-30 border-b border-paper-200/70 bg-paper-100/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
          <a href="/" className="flex shrink-0 items-center gap-2 font-semibold"><Mark size={26} /><span className="hidden sm:inline">Bolo Kisan</span></a>
          <ol className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto [scrollbar-width:none] sm:gap-1">
            {CHAPTERS.map((c, i) => (
              <li key={c.id} className="shrink-0">
                <a href={`#${c.id}`} aria-current={active === c.id ? 'step' : undefined}
                  className={`block rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition sm:px-3 ${active === c.id ? 'bg-hara-600 text-white' : 'text-mitti-500 hover:bg-white hover:text-mitti-700'}`}>
                  <span className="tabular-nums">{i + 1}</span>{active === c.id && <span className="hidden md:inline"> · {c.title}</span>}
                </a>
              </li>
            ))}
          </ol>
          <Narrator active={active} />
          <a href="/start" className="hidden shrink-0 rounded-full bg-hara-600 px-3.5 py-1.5 text-[14px] font-semibold text-white hover:bg-hara-700 sm:inline-block">Try it</a>
        </div>
        <div className="h-[3px] bg-paper-200"><div className="bk-progress h-full bg-genda-500" style={{ transform: `scaleX(${progress})` }} /></div>
      </nav>

      {/* hero */}
      <header className="relative isolate overflow-hidden bg-[#f6ead2]">
        <Landscape mood="dusk" className="absolute inset-0 -z-10 h-full w-full" />
        <div className="mx-auto flex min-h-[calc(100svh-52px)] max-w-6xl flex-col justify-between px-5 pb-10 pt-14 sm:px-8 sm:pt-20">
          <div>
            <p className="bk-line text-[15px] font-semibold text-hara-700" style={{ '--d': '0s' }}>बोलो किसान · Bolo Kisan</p>
            <h1 className="bk-line mt-3 max-w-4xl text-balance text-[2.9rem] font-semibold leading-[0.98] tracking-tight text-mitti-700 sm:text-[5.2rem]" style={{ '--d': '.15s' }}>
              One village. One day. Three people. One voice.
            </h1>
            <div className="mt-8 max-w-xl space-y-1 text-[1.35rem] font-medium leading-snug text-mitti-700 sm:text-[1.65rem]">
              <p className="bk-line" style={{ '--d': '.9s' }}>Four months of hard work.</p>
              <p className="bk-line" style={{ '--d': '1.6s' }}>One night to save it.</p>
              <p className="bk-line text-hara-700" style={{ '--d': '2.4s' }}>What if one sentence could change everything?</p>
            </div>
          </div>
          <div className="bk-line mt-10 flex flex-wrap items-center gap-3" style={{ '--d': '3s' }}>
            <a href="#people" className="rounded-full bg-hara-600 px-6 py-3.5 text-[17px] font-semibold text-white shadow-lg shadow-hara-900/15 hover:bg-hara-700">Watch the story ↓</a>
            <a href="/start" className="rounded-full bg-white/85 px-6 py-3.5 text-[17px] font-semibold ring-1 ring-paper-200 hover:ring-hara-500">Try the app</a>
            <p className="w-full rounded-full bg-paper-100/85 px-3 py-1 text-[14px] lg:text-[16px] text-mitti-700 sm:w-auto">About 3 minutes · a story with fictional people, and the real product</p>
          </div>
        </div>
      </header>

      {/* 1 */}
      <Chapter id="people" n={1} title="Three people, one village in Jharkhand.">
        <div className="grid gap-10 md:grid-cols-3">
          {[
            { who: 'Sunil', role: 'Farmer', fig: <FarmerFigure size={190} />, line: 'Two acres of wheat in Kanke. Speaks Hindi, mixes in English, types slowly.' },
            { who: 'Ramesh Mahto', role: 'Seva Saathi · harvester owner', fig: <FarmerFigure size={190} {...RAMESH} />, line: 'Owns a combine harvester. Wants work close to home, answers jobs by voice.' },
            { who: 'Meena', role: 'Kisan Mitra · village helper', fig: <MitraFigure size={190} />, line: 'Helps forty families with bookings, applications and schemes.' },
          ].map((p, i) => (
            <figure key={p.who} className="bk-reveal grid grid-cols-[7.5rem_1fr] items-end gap-4 md:block" style={{ '--d': `${0.15 + i * 0.12}s` }}>
              <div className="grid h-40 place-items-end justify-center overflow-hidden rounded-[22px] bg-gradient-to-b from-[#eef3ea] to-[#dfe8d5] md:h-64 md:rounded-[28px] [&>svg]:h-[150px] [&>svg]:w-auto md:[&>svg]:h-[240px]">{p.fig}</div>
              <figcaption className="md:mt-4">
                <p className="text-[1.6rem] font-semibold leading-tight">{p.who}</p>
                <p className="text-[15px] font-semibold text-hara-700">{p.role}</p>
                <p className="mt-2 text-[17px] leading-relaxed text-mitti-600">{p.line}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="bk-reveal mt-10 text-[14px] lg:text-[16px] text-mitti-500" style={{ '--d': '.5s' }}>Sunil, Ramesh and Meena are story characters. The app, its logic and its screens are real.</p>
      </Chapter>

      {/* 2 */}
      <section id="rain" aria-labelledby="rain-h" className="relative isolate scroll-mt-14 overflow-hidden text-paper-50">
        <Landscape mood="storm" rain className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-mitti-700/70 via-mitti-700/40 to-mitti-700/80" />
        <div className="mx-auto max-w-5xl px-5 py-24 sm:px-8 sm:py-32">
          <p className="text-[15px] font-semibold text-paper-50/75">Chapter 2 of 7</p>
          <h2 id="rain-h" className="mt-2 max-w-3xl text-balance text-[2.2rem] font-semibold leading-[1.05] tracking-tight sm:text-[3.4rem]">The race against rain.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[['2 acres', 'of standing wheat'], ['4 months', 'of work in the field'], ['16 hours', 'until the rain, to find a harvester']].map(([big, small], k) => (
              <div key={big} className={`rounded-[24px] p-5 ring-1 backdrop-blur-sm ${k === 2 ? 'bg-kumkum-600/85 ring-kumkum-600' : 'bg-white/10 ring-white/20'}`}>
                <p className="text-[2.6rem] font-semibold leading-none sm:text-[3.2rem]">{big}</p>
                <p className="mt-2 text-[17px] text-paper-50/85">{small}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-[auto_1fr] md:items-start">
            <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-mitti-700 shadow-lg">
              <span className="relative grid h-11 w-11 place-items-center rounded-full bg-kumkum-100"><span className="absolute inset-0 animate-ping rounded-full bg-kumkum-600/25 motion-reduce:hidden" aria-hidden /><CloudRain size={24} className="relative text-kumkum-600" aria-hidden /></span>
              <div><p className="text-[12px] lg:text-[14px] lg:text-[16px] font-bold text-kumkum-600">6:00 PM · forecast</p><p className="text-[18px] font-semibold" lang="hi">कल सुबह 10 बजे से भारी बारिश</p></div>
            </div>
            <div className="space-y-3 text-[19px] leading-relaxed text-paper-50/90">
              <p>The harvester owners are in the next villages, not in his phone book.</p>
              <p>Every app he knows wants typing, English and a form. The middleman wants a cut.</p>
              <p className="text-[22px] font-semibold text-paper-50">He has sixteen hours, and he knows how to talk.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3 */}
      <Chapter id="sentence" n={3} title="One sentence changes everything." wide>
        <div ref={s3}>
          <p className="bk-reveal mb-8 max-w-3xl text-[19px] leading-relaxed text-mitti-600">Two different jobs, done by two different things. <b className="text-lilac-600">Wispr Flow</b> turns how he talks into clean text. <b className="text-hara-700">Bolo Kisan</b> turns that text into a request it can act on, with its own rules, and checks with him before doing anything.</p>
          <SentenceDemo start={s3in} reduced={reduced} />
          <LiveRun />
        </div>
      </Chapter>

      {/* 4 */}
      <Chapter id="engine" n={4} title="The intelligence behind the rescue." tone="sage" wide>
        <div ref={s4}><MatchLedger start={s4in} reduced={reduced} /></div>
      </Chapter>

      {/* 5 */}
      <Chapter id="wrong" n={5} title="When things go wrong, it says so, and fixes it." tone="earth" wide>
        <div ref={s5}><WrongDemo start={s5in} reduced={reduced} /></div>
      </Chapter>

      {/* 6 */}
      <Chapter id="day" n={6} title="Life beyond the harvest.">
        <DayTimeline />
      </Chapter>

      {/* 7 */}
      <Chapter id="ecosystem" n={7} title="From one farmer to a village." tone="forest" wide>
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <Network />
          <div className="space-y-4 text-[18px] leading-relaxed text-paper-50/90">
            <p>Each side makes the other stronger. Every machine owner who opens the Seva Saathi app makes the next farmer's rescue faster. Every Kisan Mitra brings families who will never install an app.</p>
            <p className="text-[16px] text-paper-50/75"><b className="text-paper-50">How it could grow (a proposal, not yet done):</b> one Kisan Mitra per village cluster; providers from custom hiring centres and FPOs; a district pilot in the next wheat harvest, then AgriStack and Bhashini integration.</p>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            [FACTS.languages, 'Indian languages understood directly'],
            [FACTS.tests, 'automated tests passing today'],
            [FACTS.roles, 'connected roles: farmer, Seva Saathi, Kisan Mitra'],
            ['0', 'AI keys needed for the core rescue'],
          ].map(([n, t]) => (
            <div key={t} className="rounded-[24px] bg-white/10 p-5 ring-1 ring-white/15">
              <p className="text-[2.8rem] font-semibold leading-none tabular-nums text-genda-500">{n}</p>
              <p className="mt-2 text-[15px] text-paper-50/85">{t}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] lg:text-[15px] text-paper-50/65">Prototype evidence, verified against the repository on 12 Dec 2026. No real farmers have used it yet; no real harvest has been saved by it yet.</p>

        <div className="mt-12">
          <p className="mb-3 text-[15px] font-semibold text-paper-50/80">Technical evidence</p>
          <Evidence />
        </div>

        <div className="mt-20 text-center">
          <p className="mx-auto max-w-3xl text-balance text-[2.2rem] font-semibold leading-[1.1] sm:text-[3.4rem]">Technology should learn their language.</p>
          <p className="mx-auto mt-2 max-w-3xl text-balance text-[2.2rem] font-semibold leading-[1.1] text-genda-500 sm:text-[3.4rem]">Not the other way around.</p>
          <div className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-3">
            <a href="/start" className="rounded-full bg-genda-500 px-6 py-3.5 text-[17px] font-semibold text-mitti-700 hover:bg-genda-400">Experience as a farmer</a>
            <a href="/?role=provider" className="rounded-full bg-white px-6 py-3.5 text-[17px] font-semibold text-hara-800 hover:bg-paper-100">Experience as a service provider</a>
            <a href="/?role=mitra" className="rounded-full bg-white px-6 py-3.5 text-[17px] font-semibold text-hara-800 hover:bg-paper-100">Experience as a Kisan Mitra</a>
          </div>
          <p className="mt-6 text-[16px]"><a href={VIDEO} className="font-semibold text-paper-50 underline underline-offset-4">Watch the demo</a><span className="mx-3 text-paper-50/50">·</span><a href={GITHUB} className="font-semibold text-paper-50 underline underline-offset-4">View on GitHub</a></p>
          <p className="mx-auto mt-10 max-w-2xl text-[13px] lg:text-[15px] text-paper-50/60"><ShieldAlert size={14} className="mr-1 inline" aria-hidden />Characters, bookings and the harvest are fictional. Providers, prices and bookings in the app are simulated. Illustrative dictation is marked as such; in the app, only text that Wispr Flow really transcribed carries the Wispr Flow badge.</p>
        </div>
      </Chapter>

    </div>
  );
}
