// Seekho, play and learn: a path of lessons, XP, a daily goal, a streak, hearts, and a
// celebration at the end of each lesson. Every answer can be tapped or spoken.
// Lifetime XP and the streak live on this phone (localStorage); the lesson itself runs on the server.
import { useEffect, useState } from 'react';
import { GOAL, addXp, progress } from '../learn/progress.js';
import { ui } from '../learn/words.js';
import LanguageCourse from './LanguageCourse.jsx';
import { Flame, Zap, Heart, Languages, Volume2, Star, Trophy, Medal, CheckCircle2, XCircle } from 'lucide-react';
import { LESSON_ICON } from '../ui/icons.jsx';

/** XP from each server answer is added once (the stamp); the course adds its own. */
function useProgress(card) {
  const [p, setP] = useState(progress);
  useEffect(() => {
    const on = () => setP(progress());
    window.addEventListener('fr:learn', on);
    return () => window.removeEventListener('fr:learn', on);
  }, []);
  useEffect(() => {
    if (card?.gained && card.stamp) setP(addXp(card.gained, card.stamp));
  }, [card?.stamp, card?.gained]);
  return p;
}

const TXT = {
  hi: { streak: 'दिन लगातार', goal: 'आज का लक्ष्य', start: 'शुरू करें', again: 'फिर से', right: 'बिल्कुल सही!', wrong: 'सही जवाब', inRow: 'लगातार सही', done: 'पाठ पूरा!', perfect: 'एक भी गलती नहीं!', accuracy: 'सही जवाब', next: 'अगला पाठ', hearts: 'दिल ख़त्म! फिर से कोशिश करें', listen: 'सुनिए', tap: 'दबाइए या बोलिए', path: 'सीखने का रास्ता', all: 'सारे पाठ पूरे! 🏆' },
  en: { streak: 'day streak', goal: "Today's goal", start: 'Start', again: 'Again', right: 'Exactly right!', wrong: 'Right answer', inRow: 'in a row', done: 'Lesson complete!', perfect: 'Not a single mistake!', accuracy: 'Accuracy', next: 'Next lesson', hearts: 'Out of hearts! Try again', listen: 'Listen', tap: 'Tap or say it', path: 'Your learning path', all: 'All lessons done! 🏆' },
};

function Stats({ xp, streak, todayXp, hearts, t }) {
  const pct = Math.min(100, Math.round((todayXp / GOAL) * 100));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[15px] font-semibold ${streak ? 'bg-genda-100 text-genda-600' : 'bg-paper-100 text-mitti-500'}`} title={t.streak}><Flame size={16} aria-hidden /> {streak} <span className="text-[12px] font-medium text-mitti-600">{t.streak}</span></span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1.5 text-[15px] font-semibold text-sky-700"><Zap size={16} aria-hidden /> {xp} XP</span>
      {hearts != null && <span className="inline-flex items-center gap-0.5 rounded-full bg-kumkum-100 px-3 py-1.5 text-kumkum-600" aria-label={`${hearts} hearts`}>{[0, 1, 2].map((i) => <Heart key={i} size={16} fill={i < hearts ? 'currentColor' : 'none'} className={i < hearts ? '' : 'opacity-40'} aria-hidden />)}</span>}
      <span className="ml-auto flex min-w-[9rem] flex-1 items-center gap-2 sm:flex-none" title={t.goal}>
        <span className="text-[13px] font-semibold text-mitti-500">{t.goal}</span>
        <span className="h-3 flex-1 overflow-hidden rounded-full bg-paper-200 sm:w-28"><span className="block h-full rounded-full bg-genda-400 transition-all duration-500" style={{ width: `${pct}%` }} /></span>
        <span className="text-[13px] font-bold tabular-nums text-mitti-600">{Math.min(todayXp, GOAL)}/{GOAL}</span>
      </span>
    </div>
  );
}

const OFFSETS = [0, 56, 84, 56, 0, -56, -84, -56];

function Path({ c, t, onLesson }) {
  return (
    <div className="mt-4">
      <p className="sr-only">{t.path}</p>
      {c.units.map((u, ui) => (
        <section key={u.title} className="mb-4">
          <div className={`flex items-baseline gap-2 rounded-2xl px-4 py-2.5 text-white ${['bg-hara-600', 'bg-sky-600', 'bg-lilac-600'][ui % 3]}`}>
            <p className="text-[12px] font-semibold opacity-80">{ui + 1}</p>
            <p className="text-[17px] font-semibold">{u.title}</p>
          </div>
          <ol className="mt-3 flex flex-col items-center gap-3">
            {u.ids.map((id) => {
              const l = c.lessons.find((x) => x.id === id);
              const i = c.lessons.indexOf(l);
              const isNext = c.next === id;
              return (
                <li key={id} style={{ transform: `translateX(${OFFSETS[i % OFFSETS.length]}px)` }} className="flex flex-col items-center">
                  {isNext && <span className="mb-1 animate-bounce rounded-xl bg-white px-3 py-1 text-[14px] font-bold text-hara-700 shadow ring-1 ring-paper-200 motion-reduce:animate-none">{t.start}</span>}
                  <button type="button" onClick={() => onLesson(l.title)} aria-label={`${l.title}${l.done ? ' ✓' : ''}`}
                    className={`grid h-16 w-16 place-items-center rounded-full border-b-[5px] shadow-sm transition active:translate-y-1 active:border-b-2 ${l.done ? 'border-genda-600 bg-genda-400 text-white' : isNext ? 'border-hara-800 bg-hara-600 text-white ring-8 ring-hara-100' : 'border-paper-300 bg-white text-mitti-600'}`}>
                    {(() => { const I = l.done ? Star : LESSON_ICON[l.id]; return I ? <I size={26} strokeWidth={1.75} fill={l.done ? 'currentColor' : 'none'} aria-hidden /> : <span aria-hidden>{l.icon}</span>; })()}
                  </button>
                  <span className="mt-1 max-w-[11rem] text-center text-[14px] font-medium leading-tight text-mitti-700">{l.title}</span>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      {!c.next && <p className="rounded-2xl bg-genda-100 p-4 text-center text-xl font-bold">{t.all}</p>}
    </div>
  );
}

function Question({ c, t, onAnswer, onSpeak }) {
  const q = c.q;
  const done = (q.n - 1) / q.of;
  return (
    <div>
      <div className="flex items-center gap-3">
        {(() => { const I = LESSON_ICON[c.lesson.id]; return I ? <I size={22} strokeWidth={1.75} className="text-mitti-600" aria-hidden /> : <span aria-hidden>{c.lesson.icon}</span>; })()}
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-paper-200" role="progressbar" aria-valuenow={q.n - 1} aria-valuemax={q.of}>
          <div className="g-bar h-full rounded-full bg-hara-500 transition-all duration-500" style={{ width: `${Math.max(6, done * 100)}%` }} />
        </div>
        <span className="text-[14px] font-bold tabular-nums text-mitti-500">{q.n}/{q.of}</span>
      </div>
      {q.show && (
        <p className="mt-4 rounded-3xl border-2 border-paper-200 bg-white py-7 text-center font-display text-6xl font-bold tracking-tight text-mitti-700 sm:text-8xl">{q.show}</p>
      )}
      <div className="mt-4 flex items-start gap-3">
        {onSpeak && <button type="button" onClick={() => onSpeak(q.text)} className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-b-4 border-sky-700 bg-sky-500 text-white active:translate-y-0.5 active:border-b-2" aria-label={t.listen}><Volume2 size={22} aria-hidden /></button>}
        <p className="text-xl font-semibold leading-snug text-mitti-700">{q.text}</p>
      </div>
      <p className="mt-1 text-[14px] text-mitti-500">{t.tap}</p>
      <div className={`mt-3 grid gap-3 ${q.pics ? 'grid-cols-3' : 'sm:grid-cols-3'}`}>
        {q.opts.map((o, i) => (
          <button key={o} type="button" onClick={() => onAnswer(o)} aria-label={o}
            className={`rounded-2xl border-2 border-b-[5px] border-paper-200 bg-white font-bold text-mitti-700 transition hover:border-hara-500 hover:bg-hara-100 active:translate-y-0.5 active:border-b-2 ${q.pics ? 'grid aspect-square place-items-center text-6xl sm:text-7xl' : 'flex items-center gap-3 p-4 text-left text-xl'}`}>
            {q.pics ? <span aria-hidden>{q.pics[i]}</span> : (<><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-paper-200 text-lg text-mitti-500">{i + 1}</span>{o}</>)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Feedback({ c, t }) {
  const l = c.last;
  if (!l || c.finished) return null;
  return (
    <div key={c.q?.n ?? 0} className={`mb-4 flex items-center gap-3 rounded-2xl p-4 ${l.right ? 'g-hop bg-hara-100 text-hara-800' : 'g-shake bg-kumkum-100 text-kumkum-600'}`} role="status">
      {l.right ? <CheckCircle2 size={34} className="shrink-0" aria-hidden /> : <XCircle size={34} className="shrink-0" aria-hidden />}
      <div className="min-w-0 flex-1">
        <p className="text-lg font-semibold">{l.right ? t.right : `${t.wrong}: ${l.pic ? `${l.pic} ` : ''}${l.answer}`}</p>
        {l.right && c.combo >= 2 && <p className="text-[15px] font-semibold"><span className="g-flame inline-block">🔥</span> {c.combo} {t.inRow}</p>}
        {c.failed && <p className="text-[15px] font-semibold">💔 {t.hearts}</p>}
      </div>
      {c.gained > 0 && <span className="g-xp rounded-full bg-white px-3 py-1 text-lg font-bold text-genda-600">+{c.gained} XP</span>}
    </div>
  );
}

function Done({ c, t, onLesson }) {
  const next = c.lessons.find((x) => x.id === c.next);
  return (
    <div className="relative overflow-hidden rounded-3xl bg-genda-100 p-6 text-center">
      <div className="confetti pointer-events-none absolute inset-0" aria-hidden>
        {['🎉', '⭐', '🌾', '✨', '🎊', '🥕', '🌽', '⭐', '🎉', '✨', '🌾', '🍅', '🎊', '⭐', '🥔', '✨'].map((e, i) => <span key={i} style={{ left: `${3 + i * 6}%`, animationDelay: `${(i % 8) * 110}ms` }}>{e}</span>)}
      </div>
      <span className="g-trophy mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-genda-600 shadow-sm" aria-hidden>{c.perfect ? <Trophy size={32} strokeWidth={1.75} /> : <Medal size={32} strokeWidth={1.75} />}</span>
      <p className="mt-3 text-2xl font-semibold text-mitti-700">{t.done}</p>
      {c.perfect && <p className="text-lg font-semibold text-hara-700">{t.perfect}</p>}
      <p className="mt-1 text-[17px] text-mitti-600">{c.badge}</p>
      <div className="mt-4 flex justify-center gap-3">
        <span className="rounded-2xl bg-white px-4 py-3"><span className="block text-[13px] font-semibold text-mitti-500">XP</span><span className="font-display text-3xl font-bold text-genda-600">+{c.gained}</span></span>
        <span className="rounded-2xl bg-white px-4 py-3"><span className="block text-[13px] font-semibold text-mitti-500">{t.accuracy}</span><span className="font-display text-3xl font-bold text-hara-700">{c.accuracy}%</span></span>
      </div>
      {next && (
        <button type="button" onClick={() => onLesson(next.title)} className="mt-5 w-full rounded-2xl border-b-[5px] border-hara-800 bg-hara-600 px-6 py-4 text-xl font-bold text-white active:translate-y-0.5 active:border-b-2 sm:w-auto">
          {t.next}: {next.icon} {next.title}
        </button>
      )}
    </div>
  );
}

// Learn English or Hindi from your own language: two big doors above the farm lessons
function CourseDoors({ lang, onOpen }) {
  const doors = lang === 'en' ? ['hi'] : lang === 'hi' ? ['en'] : ['en', 'hi'];
  return (
    <div className={`mt-4 grid gap-3 ${doors.length > 1 ? 'sm:grid-cols-2' : ''}`}>
      {doors.map((tg) => (
        <button key={tg} type="button" onClick={() => onOpen(tg)}
          className={`flex items-center gap-3 rounded-2xl border-b-4 p-3.5 text-left text-white shadow-sm transition hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 ${tg === 'en' ? 'border-sky-700 bg-sky-600' : 'border-genda-600 bg-genda-500'}`}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/20" aria-hidden><Languages size={22} strokeWidth={1.75} /></span>
          <span className="min-w-0">
            <span className="block text-[18px] font-semibold leading-tight">{ui(tg === 'en' ? 'learnEn' : 'learnHi', lang)} <span className="text-[13px] font-medium opacity-80">{tg === 'en' ? 'A·B·C' : 'अ·आ·इ'}</span></span>
            <span className="block truncate text-[13px] opacity-90">{ui('sub', lang)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export default function SeekhoCard({ c, lang, userLang = lang, onAnswer, onLesson, onSpeak }) {
  const t = lang === 'en' ? TXT.en : TXT.hi;
  const prog = useProgress(c);
  const inLesson = !!c.q && !c.finished;
  const [course, setCourse] = useState(null);
  // "मुझे इंग्लिश सिखाओ" by voice opens the course straight away
  useEffect(() => { if (c.course) setCourse(c.course); }, [c.course, c.stamp]);
  return (
    <div>
      {course && <LanguageCourse learner={userLang} target={course} onClose={() => setCourse(null)} />}
      <Stats {...prog} hearts={inLesson ? c.hearts : null} t={t} />
      {!inLesson && !c.finished && <CourseDoors lang={userLang} onOpen={setCourse} />}
      <div className="mt-4">
        <Feedback c={c} t={t} />
        {c.finished ? <Done c={c} t={t} onLesson={onLesson} /> : inLesson ? <Question c={c} t={t} onAnswer={onAnswer} onSpeak={onSpeak} /> : null}
      </div>
      {!inLesson && <Path c={c} t={t} onLesson={onLesson} />}
    </div>
  );
}
