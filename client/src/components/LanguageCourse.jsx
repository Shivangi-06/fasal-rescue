// Learn English or Hindi from your own language, as games, with the words a farmer
// needs at the mandi, bank, government office and doctor. Five games: meet the new word,
// pick the word, listen and pick, match the pairs, and say it out loud.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UNITS, UI, NATIVE, lessonsOf, ui } from '../learn/words.js';
import { api } from '../api.js';
import { Volume2, Snail, X, Mic, Heart, Flame, Zap, Sparkles, Star, Trophy, Medal, HeartCrack, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import { UNIT_ICON } from '../ui/icons.jsx';
import { translit } from '../learn/translit.js';
import { GOAL, addXp, progress, saveStars, starsFor } from '../learn/progress.js';
import { FarmerFigure } from './Farmer.jsx';

const XP = 10;
const HEARTS = 3;
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

// ---------------------------------------------------------------- words, in this learner's terms
function wordView(w, learner, target, pack = {}) {
  const text = target === 'en' ? w.en : w.hi;
  const native = NATIVE.includes(learner);
  // beyond the app's 10 languages the meaning comes from the AI-made pack (English if there is none)
  const meaning = learner === 'hi' ? w.hi : learner === 'en' ? w.en : native ? w.tr[learner] : pack[w.id] || w.en;
  let say = null;
  if (target === 'en') say = learner === 'hi' || learner === 'mr' ? w.enSay : learner === 'en' || !native ? null : translit(w.enSay, learner);
  else say = learner === 'en' || !native ? w.hiRoman : learner === 'mr' ? null : translit(w.hi, learner);
  return { id: w.id, pic: w.pic, text, meaning, say };
}

function buildSteps(lesson, learner, target, pack) {
  const all = UNITS.flatMap((u) => u.words);
  const view = (w) => wordView(w, learner, target, pack);
  const others = (w) => {
    const same = lesson.unit.words.filter((x) => x.id !== w.id);
    const pool = same.length >= 3 ? same : [...same, ...all.filter((x) => x.id !== w.id && !same.includes(x))];
    return shuffle(pool).slice(0, 3).map(view);
  };
  const steps = [];
  for (const w of lesson.words) {
    steps.push({ type: 'intro', w: view(w) });
    steps.push({ type: 'pick', w: view(w), opts: shuffle([view(w), ...others(w)]) });
  }
  if (lesson.words.length >= 3) steps.push({ type: 'match', words: lesson.words.map(view) });
  for (const w of shuffle(lesson.words).slice(0, 3)) steps.push({ type: 'listen', w: view(w), opts: shuffle([view(w), ...others(w)]) });
  if (Recognition) for (const w of shuffle(lesson.words).slice(0, 2)) steps.push({ type: 'speak', w: view(w) });
  return steps;
}

// ---------------------------------------------------------------- sound
function useVoice(target) {
  const bcp = target === 'en' ? 'en-IN' : 'hi-IN';
  return useCallback((text, slow = false) => {
    const synth = window.speechSynthesis;
    if (!synth || !text) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = bcp;
    const v = synth.getVoices().find((x) => x.lang?.toLowerCase().replace('_', '-') === bcp.toLowerCase()) || synth.getVoices().find((x) => x.lang?.toLowerCase().startsWith(bcp.slice(0, 2)));
    if (v) u.voice = v;
    u.rate = slow ? 0.6 : 0.9;
    synth.speak(u);
  }, [bcp]);
}
let audio = null;
function chime(right) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const notes = right ? [660, 880] : [220, 180];
    notes.forEach((f, i) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = right ? 'sine' : 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, audio.currentTime + i * 0.12);
      g.gain.exponentialRampToValueAtTime(right ? 0.18 : 0.06, audio.currentTime + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + i * 0.12 + 0.18);
      o.connect(g).connect(audio.destination);
      o.start(audio.currentTime + i * 0.12);
      o.stop(audio.currentTime + i * 0.12 + 0.2);
    });
  } catch { /* no audio */ }
}

// spoken answers: close enough counts ("tomato" heard as "tomatoes")
const clean = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[़ँ]/g, '').normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
function close(heard, want) {
  const a = clean(heard);
  const b = clean(want);
  if (!a) return false;
  if (a.includes(b)) return true;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return 1 - d[a.length][b.length] / Math.max(a.length, b.length) >= 0.7;
}

// ---------------------------------------------------------------- pieces
const Pic = ({ w, big = false }) => (w.pic ? <span className={big ? 'text-7xl sm:text-8xl' : 'text-4xl'} aria-hidden>{w.pic}</span> : null);
const Btn = ({ children, onClick, tone = 'hara', disabled, className = '' }) => (
  <button type="button" onClick={onClick} disabled={disabled}
    className={`rounded-2xl border-b-[5px] px-6 py-4 text-xl font-bold transition active:translate-y-0.5 active:border-b-2 disabled:opacity-40 ${tone === 'hara' ? 'border-hara-800 bg-hara-600 text-white' : tone === 'red' ? 'border-kumkum-600 bg-kumkum-600 text-white' : 'border-paper-300 bg-white text-mitti-700'} ${className}`}>{children}</button>
);
const SpeakBtn = ({ onClick, label, slow }) => (
  <button type="button" onClick={onClick} aria-label={label} className={`grid place-items-center rounded-2xl border-b-4 text-white active:translate-y-0.5 active:border-b-2 ${slow ? 'h-12 w-12 border-genda-600 bg-genda-500' : 'h-16 w-16 border-sky-700 bg-sky-500'}`}>{slow ? <Snail size={22} aria-hidden /> : <Volume2 size={28} aria-hidden />}</button>
);

function Intro({ s, L, voice }) {
  useEffect(() => { voice(s.w.text); }, [s, voice]);
  return (
    <div className="text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-lilac-100 px-3 py-1 text-[14px] font-semibold text-lilac-600"><Sparkles size={14} aria-hidden /> {L('newWord')}</span>
      <div className="mt-4"><Pic w={s.w} big /></div>
      <p className="mt-3 font-display text-5xl font-bold text-mitti-700">{s.w.text}</p>
      {s.w.say && <p className="mt-2 text-lg text-mitti-600">{L('say')}: <b>{s.w.say}</b></p>}
      <p className="mt-1 text-xl text-mitti-600">{L('means')}: <b>{s.w.meaning}</b></p>
      <div className="mt-4 flex justify-center gap-3"><SpeakBtn onClick={() => voice(s.w.text)} label="Listen" /><SpeakBtn slow onClick={() => voice(s.w.text, true)} label="Listen slowly" /></div>
    </div>
  );
}

function Pick({ s, L, onAnswer, locked }) {
  return (
    <div>
      <p className="text-xl font-semibold text-mitti-700">{L('pick')}</p>
      <div className="mt-4 flex items-center gap-4 rounded-3xl bg-paper-100 p-4"><Pic w={s.w} /><p className="text-2xl font-bold">{s.w.meaning}</p></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {s.opts.map((o) => (
          <button key={o.id} type="button" disabled={locked} onClick={() => onAnswer(o.id === s.w.id, s.w.text)}
            className="rounded-2xl border-2 border-b-[5px] border-paper-200 bg-white p-4 text-left text-2xl font-bold text-mitti-700 transition hover:border-hara-500 hover:bg-hara-100 active:translate-y-0.5">{o.text}</button>
        ))}
      </div>
    </div>
  );
}

function Listen({ s, L, onAnswer, locked, voice }) {
  useEffect(() => { voice(s.w.text); }, [s, voice]);
  return (
    <div>
      <p className="text-xl font-semibold text-mitti-700">{L('listen')}</p>
      <div className="mt-4 flex justify-center gap-3"><SpeakBtn onClick={() => voice(s.w.text)} label="Listen" /><SpeakBtn slow onClick={() => voice(s.w.text, true)} label="Listen slowly" /></div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {s.opts.map((o) => (
          <button key={o.id} type="button" disabled={locked} onClick={() => onAnswer(o.id === s.w.id, `${s.w.text} = ${s.w.meaning}`)}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-b-[5px] border-paper-200 bg-white p-4 text-xl font-bold text-mitti-700 transition hover:border-hara-500 hover:bg-hara-100 active:translate-y-0.5">
            <Pic w={o} />{o.meaning}
          </button>
        ))}
      </div>
    </div>
  );
}

function Match({ s, L, onAnswer, voice }) {
  const left = useMemo(() => shuffle(s.words), [s]);
  const right = useMemo(() => shuffle(s.words), [s]);
  const [sel, setSel] = useState(null); // { side, id }
  const [done, setDone] = useState([]);
  const [bad, setBad] = useState(null);
  const tap = (side, w) => {
    if (done.includes(w.id)) return;
    if (side === 'r') voice(w.text);
    if (!sel || sel.side === side) return setSel({ side, id: w.id });
    if (sel.id === w.id) {
      const next = [...done, w.id];
      setDone(next);
      setSel(null);
      chime(true);
      if (next.length === s.words.length) setTimeout(() => onAnswer(true, null, true), 350);
    } else {
      setBad([sel.id, w.id, side]);
      chime(false);
      setSel(null);
      setTimeout(() => setBad(null), 500);
    }
  };
  const cls = (side, w) => {
    if (done.includes(w.id)) return 'border-hara-500 bg-hara-100 text-hara-700 opacity-60';
    if (bad && ((side === 'r') === (bad[2] === 'r') ? bad[1] === w.id : bad[0] === w.id)) return 'border-kumkum-600 bg-kumkum-100 animate-pulse';
    if (sel && sel.side === side && sel.id === w.id) return 'border-sky-500 bg-sky-100';
    return 'border-paper-200 bg-white hover:border-hara-500';
  };
  return (
    <div>
      <p className="text-xl font-semibold text-mitti-700">{L('match')}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="grid gap-2">{left.map((w) => <button key={w.id} type="button" onClick={() => tap('l', w)} className={`flex min-h-[3.75rem] items-center gap-2 rounded-2xl border-2 border-b-4 px-3 py-2 text-left text-lg font-bold ${cls('l', w)}`}>{w.pic && <span className="text-2xl" aria-hidden>{w.pic}</span>}{w.meaning}</button>)}</div>
        <div className="grid gap-2">{right.map((w) => <button key={w.id} type="button" onClick={() => tap('r', w)} className={`min-h-[3.75rem] rounded-2xl border-2 border-b-4 px-3 py-2 text-left text-lg font-bold ${cls('r', w)}`}>{w.text}</button>)}</div>
      </div>
    </div>
  );
}

function Speak({ s, L, onAnswer, onSkip, target, locked }) {
  const [state, setState] = useState('idle'); // idle | listening | retry
  const [heard, setHeard] = useState('');
  const tries = useRef(0);
  const listen = () => {
    if (!Recognition) return onSkip();
    const r = new Recognition();
    r.lang = target === 'en' ? 'en-IN' : 'hi-IN';
    r.maxAlternatives = 3;
    r.onresult = (e) => {
      const alts = Array.from(e.results[0]).map((x) => x.transcript);
      setHeard(alts[0]);
      const ok = alts.some((a) => close(a, s.w.text));
      tries.current += 1;
      if (ok) onAnswer(true, null);
      else if (tries.current >= 2) onAnswer(false, s.w.text);
      else { setState('retry'); chime(false); }
    };
    r.onerror = () => setState('idle');
    r.onend = () => setState((x) => (x === 'listening' ? 'idle' : x));
    setState('listening');
    r.start();
  };
  return (
    <div className="text-center">
      <p className="text-xl font-semibold text-mitti-700">{L('speak')}</p>
      <div className="mt-3"><Pic w={s.w} big /></div>
      <p className="mt-2 font-display text-4xl font-bold">{s.w.text}</p>
      {s.w.say && <p className="mt-1 text-lg text-mitti-600">{L('say')}: <b>{s.w.say}</b></p>}
      <p className="text-lg text-mitti-500">{L('means')}: {s.w.meaning}</p>
      <button type="button" disabled={locked || state === 'listening'} onClick={listen} aria-label={L('tapMic')}
        className={`mx-auto mt-5 grid h-24 w-24 place-items-center rounded-full border-b-[6px] border-hara-800 bg-hara-600 text-white shadow-lg transition active:translate-y-1 ${state === 'listening' ? 'animate-pulse ring-8 ring-hara-100' : ''}`}><Mic size={36} aria-hidden /></button>
      <p className="mt-2 text-[16px] font-semibold text-mitti-600">{L('tapMic')}</p>
      {heard && <p className={`mt-2 text-lg ${state === 'retry' ? 'text-kumkum-600' : 'text-mitti-600'}`}>{L('heard')}: “{heard}”</p>}
      <button type="button" onClick={onSkip} className="mt-4 text-[16px] font-semibold text-mitti-500 underline">{L('skip')}</button>
    </div>
  );
}

// ---------------------------------------------------------------- one lesson
function Lesson({ lesson, learner, target, pack, onExit, onDone }) {
  const L = (k) => pack['ui.' + k] || ui(k, learner);
  const voice = useVoice(target);
  const [steps, setSteps] = useState(() => buildSteps(lesson, learner, target, pack));
  const [i, setI] = useState(0);
  const [hearts, setHearts] = useState(HEARTS);
  const [fb, setFb] = useState(null); // { right, answer }
  const [score, setScore] = useState({ xp: 0, right: 0, wrong: 0, combo: 0 });
  const [out, setOut] = useState(false);
  const step = steps[i];

  const answer = useCallback((right, answer) => {
    chime(right);
    setFb({ right, answer });
    setScore((p) => ({ xp: p.xp + (right ? XP : 0), right: p.right + (right ? 1 : 0), wrong: p.wrong + (right ? 0 : 1), combo: right ? p.combo + 1 : 0 }));
    if (right) addXp(XP);
    else setHearts((h) => { if (h - 1 <= 0) setTimeout(() => setOut(true), 600); return h - 1; });
  }, []);
  const finish = () => {
    const bonus = score.wrong === 0 ? 20 : 10;
    const stars = score.wrong === 0 ? 3 : score.wrong <= 2 ? 2 : 1;
    addXp(bonus);
    saveStars(target, lesson.key, stars);
    onDone({ stars, xp: score.xp + bonus, accuracy: Math.round((score.right / Math.max(1, score.right + score.wrong)) * 100) });
  };
  const next = () => {
    setFb(null);
    if (i + 1 >= steps.length) finish();
    else setI(i + 1);
  };
  // no mic or a noisy place: drop the speaking games from here on, no penalty
  const skipSpeak = () => {
    const rest = steps.filter((x, k) => k < i || x.type !== 'speak');
    setSteps(rest);
    if (i >= rest.length) finish();
  };
  const restart = () => { setSteps(buildSteps(lesson, learner, target, pack)); setI(0); setHearts(HEARTS); setFb(null); setOut(false); setScore({ xp: 0, right: 0, wrong: 0, combo: 0 }); };

  if (out) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-center">
        <div><HeartCrack size={56} strokeWidth={1.5} className="mx-auto text-kumkum-600" aria-hidden /><p className="mt-3 text-xl font-semibold">{L('noHearts')}</p><Btn className="mt-6" onClick={restart}><span className="inline-flex items-center gap-2"><RotateCcw size={20} aria-hidden /> {L('start')}</span></Btn></div>
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onExit} className="grid h-11 w-11 place-items-center rounded-full text-mitti-500 hover:bg-paper-100" aria-label="Close"><X size={24} aria-hidden /></button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-paper-200"><div className="g-bar h-full rounded-full bg-hara-500 transition-all duration-500" style={{ width: `${Math.max(4, (i / steps.length) * 100)}%` }} /></div>
        <span key={hearts} className="g-heart inline-flex items-center gap-1 text-lg font-semibold text-kumkum-600" aria-label={`${hearts} hearts`}><Heart size={20} fill="currentColor" aria-hidden /> {hearts}</span>
      </div>
      {score.combo >= 3 && !fb && <p key={score.combo} className="g-pop mt-2 flex items-center justify-center gap-1 text-[16px] font-bold text-genda-600"><Flame size={18} className="g-flame" aria-hidden /> {score.combo} ✓✓✓</p>}
      <div className={`flex-1 py-6 ${fb ? (fb.right ? 'g-hop' : 'g-shake') : ''}`}>
        {step.type === 'intro' && <Intro s={step} L={L} voice={voice} />}
        {step.type === 'pick' && <Pick s={step} L={L} onAnswer={answer} locked={!!fb} />}
        {step.type === 'listen' && <Listen s={step} L={L} onAnswer={answer} locked={!!fb} voice={voice} />}
        {step.type === 'match' && <Match key={i} s={step} L={L} onAnswer={answer} voice={voice} />}
        {step.type === 'speak' && <Speak key={i} s={step} L={L} onAnswer={answer} onSkip={skipSpeak} target={target} locked={!!fb} />}
      </div>
      {step.type === 'intro' && !fb && <Btn className="w-full" onClick={next}>{L('next')}</Btn>}
      {fb && (
        <div className={`g-up sticky bottom-0 -mx-5 -mb-5 mt-2 rounded-t-3xl p-5 sm:-mx-8 sm:-mb-8 ${fb.right ? 'bg-hara-100' : 'bg-kumkum-100'}`} role="status">
          <p className={`flex items-center gap-2 text-xl font-semibold ${fb.right ? 'text-hara-800' : 'text-kumkum-600'}`}>{fb.right ? <CheckCircle2 size={26} aria-hidden /> : <XCircle size={26} aria-hidden />}{fb.right ? L('right') : `${L('wrong')}:`}{fb.right && <span className="g-xp ml-2 rounded-full bg-white px-3 py-0.5 text-lg text-genda-600">+{XP} XP</span>}</p>
          {!fb.right && fb.answer && <p className="mt-1 text-xl font-semibold text-mitti-700">{fb.answer}</p>}
          <Btn className="mt-4 w-full" tone={fb.right ? 'hara' : 'red'} onClick={next}>{L('next')}</Btn>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- the course
/** For a language beyond the app's 10: the AI translates the course once (cached on the server). */
function usePack(learner) {
  const [pack, setPack] = useState(NATIVE.includes(learner) ? {} : null);
  useEffect(() => {
    if (NATIVE.includes(learner)) return;
    const items = {};
    for (const u of UNITS) { items[`unit.${u.id}`] = u.name.en; for (const w of u.words) items[w.id] = w.en; }
    for (const [k, v] of Object.entries(UI)) items[`ui.${k}`] = v.en;
    api.translate(learner, items).then((r) => setPack(r.items || {})).catch(() => setPack({}));
  }, [learner]);
  return pack;
}

export default function LanguageCourse({ learner: who, target: first, onClose }) {
  const learner = who === 'en-GB' ? 'en' : who;
  const pack = usePack(learner);
  const L = (k) => pack?.['ui.' + k] || ui(k, learner);
  const unitName = (u) => u.name[learner] ?? pack?.[`unit.${u.id}`] ?? u.name.en;
  const targets = learner === 'en' ? ['hi'] : learner === 'hi' ? ['en'] : ['en', 'hi'];
  const [target, setTarget] = useState(targets.includes(first) ? first : targets[0]);
  const [lesson, setLesson] = useState(null);
  const [done, setDone] = useState(null);
  const [stars, setStars] = useState(() => starsFor(target));
  const [p, setP] = useState(progress);
  useEffect(() => { setStars(starsFor(target)); }, [target, lesson, done]);
  useEffect(() => { const on = () => setP(progress()); window.addEventListener('fr:learn', on); return () => window.removeEventListener('fr:learn', on); }, []);
  useEffect(() => { const k = (e) => e.key === 'Escape' && (lesson ? setLesson(null) : onClose()); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [lesson, onClose]);

  const all = UNITS.flatMap((u) => lessonsOf(u));
  const nextKey = all.find((x) => !stars[x.key])?.key;
  const title = target === 'en' ? L('learnEn') : L('learnHi');

  // rendered on <body>: inside an animated card a "fixed" screen would be trapped in the card
  return createPortal(
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-paper-50" role="dialog" aria-modal="true" aria-label={title}>
      <div className="mx-auto flex min-h-full max-w-2xl flex-col px-5 py-5 sm:px-8 sm:py-8">
        {!pack ? (
          <div className="grid flex-1 place-items-center" role="status"><div className="eq text-hara-600"><span /><span /><span /><span /></div></div>
        ) : lesson ? (
          <Lesson key={lesson.key + target} lesson={lesson} learner={learner} target={target} pack={pack} onExit={() => setLesson(null)} onDone={(r) => { setLesson(null); setDone(r); }} />
        ) : done ? (
          <div className="relative grid flex-1 place-items-center overflow-hidden text-center">
            <div className="confetti pointer-events-none absolute inset-0" aria-hidden>{['🎉', '⭐', '🌾', '✨', '🎊', '🥕', '🌽', '⭐', '🎉', '✨', '🌾', '🍅', '🎊', '⭐', '🥔', '✨'].map((e, k) => <span key={k} style={{ left: `${3 + k * 6}%`, animationDelay: `${(k % 8) * 110}ms`, fontSize: k % 3 ? undefined : '2rem' }}>{e}</span>)}</div>
            <div>
              <div className="mb-2 flex items-end justify-center gap-2" aria-hidden>
                <FarmerFigure size={70} />
                <p className="ob-pop mb-6 rounded-2xl rounded-bl-md bg-white px-3 py-1.5 text-[17px] font-bold text-hara-800 shadow-sm ring-1 ring-paper-200" style={{ animationDelay: '.6s' }}>{done.stars === 3 ? 'शाबाश! 👏' : 'बढ़िया! 👍'}</p>
              </div>
              <span className="g-trophy mx-auto grid h-20 w-20 place-items-center rounded-full bg-genda-100 text-genda-600" aria-hidden>{done.stars === 3 ? <Trophy size={40} strokeWidth={1.5} /> : <Medal size={40} strokeWidth={1.5} />}</span>
              <p className="mt-3 text-2xl font-semibold">{L('done')}</p>
              <p className="mt-2 flex justify-center gap-1 text-genda-500" aria-label={`${done.stars} stars`}>{[0, 1, 2].map((k) => <Star key={k} size={36} className="g-star" style={{ animationDelay: `${0.4 + k * 0.25}s` }} fill={k < done.stars ? 'currentColor' : 'none'} strokeWidth={1.5} aria-hidden />)}</p>
              <div className="mt-5 flex justify-center gap-3">
                <span className="rounded-2xl bg-white px-5 py-3 ring-1 ring-paper-200"><span className="block text-[13px] font-semibold text-mitti-500">XP</span><span className="font-display text-3xl font-bold text-genda-600">+{done.xp}</span></span>
                <span className="rounded-2xl bg-white px-5 py-3 ring-1 ring-paper-200"><span className="block text-[13px] font-semibold text-mitti-500">%</span><span className="font-display text-3xl font-bold text-hara-700">{done.accuracy}%</span></span>
              </div>
              <Btn className="mt-6" onClick={() => setDone(null)}>{L('next')}</Btn>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full text-mitti-500 hover:bg-paper-100" aria-label="Close"><X size={24} aria-hidden /></button>
              <div className="min-w-0 flex-1"><p className="text-xl font-semibold text-mitti-700">{title}</p><p className="text-[14px] text-mitti-500">{L('sub')}</p></div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-genda-100 px-3 py-1.5 text-[15px] font-semibold text-genda-600"><Flame size={16} aria-hidden /> {p.streak}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1.5 text-[15px] font-semibold text-sky-700"><Zap size={16} aria-hidden /> {p.xp} XP</span>
              <span className="flex min-w-[8rem] flex-1 items-center gap-2"><span className="h-3 flex-1 overflow-hidden rounded-full bg-paper-200"><span className="block h-full rounded-full bg-genda-400" style={{ width: `${Math.min(100, (p.todayXp / GOAL) * 100)}%` }} /></span><span className="text-[13px] font-bold tabular-nums">{Math.min(p.todayXp, GOAL)}/{GOAL}</span></span>
            </div>
            {targets.length > 1 && (
              <div className="mt-4" role="group" aria-label={L('choose')}>
                <p className="mb-2 text-[15px] font-semibold text-mitti-500">{L('choose')}</p>
                <div className="flex gap-2">{targets.map((tg) => <button key={tg} type="button" onClick={() => setTarget(tg)} aria-pressed={tg === target} className={`flex-1 rounded-2xl border-2 border-b-4 px-4 py-3 text-lg font-bold ${tg === target ? 'border-hara-600 bg-hara-100 text-hara-800' : 'border-paper-200 bg-white'}`}>{tg === 'en' ? 'English' : 'हिंदी'}</button>)}</div>
              </div>
            )}
            {UNITS.map((u, ui2) => (
              <section key={u.id} className="mt-6">
                <div className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-white ${['bg-hara-600', 'bg-sky-600', 'bg-lilac-600'][ui2 % 3]}`}>{(() => { const I = UNIT_ICON[u.id]; return I ? <I size={18} aria-hidden /> : null; })()}<p className="text-[17px] font-semibold">{unitName(u)}</p></div>
                <ol className="mt-3 flex flex-wrap justify-center gap-6">
                  {lessonsOf(u).map((ls, k) => {
                    const st = stars[ls.key] || 0;
                    const isNext = ls.key === nextKey;
                    return (
                      <li key={ls.key} className="flex flex-col items-center">
                        {isNext && <span className="mb-1 animate-bounce rounded-xl bg-white px-3 py-1 text-[14px] font-bold text-hara-700 shadow ring-1 ring-paper-200 motion-reduce:animate-none">{L('start')}</span>}
                        <button type="button" onClick={() => setLesson(ls)} aria-label={`${unitName(u)} ${k + 1}`}
                          className={`grid h-16 w-16 place-items-center rounded-full border-b-[5px] shadow-sm transition active:translate-y-1 active:border-b-2 ${st ? 'border-genda-600 bg-genda-400 text-white' : isNext ? 'border-hara-800 bg-hara-600 text-white ring-8 ring-hara-100' : 'border-paper-300 bg-white text-mitti-600'}`}>
                          {(() => { const I = UNIT_ICON[u.id]; return I ? <I size={26} strokeWidth={1.75} aria-hidden /> : <span aria-hidden>{u.icon}</span>; })()}
                        </button>
                        <span className="mt-1 flex gap-0.5 text-genda-500" aria-label={`${st} stars`}>{[0, 1, 2].map((k) => <Star key={k} size={14} fill={k < st ? 'currentColor' : 'none'} aria-hidden />)}</span>
                        <span className="max-w-[9rem] text-center text-[14px] font-semibold text-mitti-600">{ls.words.map((w) => wordView(w, learner, target, pack).text).slice(0, 3).join(', ')}…</span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
