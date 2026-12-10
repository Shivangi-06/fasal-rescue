// Seekho, Duolingo style: a path of lessons, XP, a daily goal, a streak, hearts, and a
// celebration at the end of each lesson. Every answer can be tapped or spoken.
// Lifetime XP and the streak live on this phone (localStorage); the lesson itself runs on the server.
import { useEffect, useState } from 'react';
import { GOAL, addXp, progress } from '../learn/progress.js';
import { ui } from '../learn/words.js';
import LanguageCourse from './LanguageCourse.jsx';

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
      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[16px] font-bold ${streak ? 'bg-genda-100 text-mitti-700' : 'bg-paper-100 text-mitti-500'}`} title={t.streak}>🔥 {streak} <span className="text-[13px] font-semibold">{t.streak}</span></span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1.5 text-[16px] font-bold text-mitti-700">⚡ {xp} XP</span>
      {hearts != null && <span className="inline-flex items-center rounded-full bg-kumkum-100 px-3 py-1.5 text-[16px] font-bold" aria-label={`${hearts} ❤️`}>{[0, 1, 2].map((i) => <span key={i} className={i < hearts ? '' : 'opacity-25 grayscale'}>❤️</span>)}</span>}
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
          <div className={`rounded-2xl px-4 py-3 text-white ${['bg-hara-600', 'bg-sky-600', 'bg-lilac-600'][ui % 3]}`}>
            <p className="text-[13px] font-semibold opacity-90">{ui + 1}</p>
            <p className="text-xl font-bold">{u.title}</p>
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
                    className={`grid h-20 w-20 place-items-center rounded-full border-b-[6px] text-4xl shadow-md transition active:translate-y-1 active:border-b-2 ${l.done ? 'border-genda-600 bg-genda-400' : isNext ? 'border-hara-800 bg-hara-600 ring-8 ring-hara-100' : 'border-paper-300 bg-white'}`}>
                    <span aria-hidden>{l.done ? '⭐' : l.icon}</span>
                  </button>
                  <span className="mt-1 max-w-[11rem] text-center text-[15px] font-semibold leading-tight text-mitti-700">{l.title}</span>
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
        <span className="text-2xl" aria-hidden>{c.lesson.icon}</span>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-paper-200" role="progressbar" aria-valuenow={q.n - 1} aria-valuemax={q.of}>
          <div className="h-full rounded-full bg-hara-500 transition-all duration-500" style={{ width: `${Math.max(6, done * 100)}%` }} />
        </div>
        <span className="text-[14px] font-bold tabular-nums text-mitti-500">{q.n}/{q.of}</span>
      </div>
      {q.show && (
        <p className="mt-4 rounded-3xl border-2 border-paper-200 bg-white py-7 text-center font-display text-6xl font-bold tracking-tight text-mitti-700 sm:text-8xl">{q.show}</p>
      )}
      <div className="mt-4 flex items-start gap-3">
        {onSpeak && <button type="button" onClick={() => onSpeak(q.text)} className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-b-4 border-sky-700 bg-sky-500 text-xl text-white active:translate-y-0.5 active:border-b-2" aria-label={t.listen}>🔊</button>}
        <p className="text-2xl font-bold leading-snug text-mitti-700">{q.text}</p>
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
    <div className={`rise mb-4 flex items-center gap-3 rounded-2xl p-4 ${l.right ? 'bg-hara-100 text-hara-800' : 'bg-kumkum-100 text-kumkum-600'}`} role="status">
      <span className="text-4xl" aria-hidden>{l.right ? '✅' : '❌'}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold">{l.right ? t.right : `${t.wrong}: ${l.pic ? `${l.pic} ` : ''}${l.answer}`}</p>
        {l.right && c.combo >= 2 && <p className="text-[15px] font-semibold">🔥 {c.combo} {t.inRow}</p>}
        {c.failed && <p className="text-[15px] font-semibold">💔 {t.hearts}</p>}
      </div>
      {c.gained > 0 && <span className="rounded-full bg-white px-3 py-1 text-lg font-bold text-hara-700">+{c.gained} XP</span>}
    </div>
  );
}

function Done({ c, t, onLesson }) {
  const next = c.lessons.find((x) => x.id === c.next);
  return (
    <div className="relative overflow-hidden rounded-3xl bg-genda-100 p-6 text-center">
      <div className="confetti pointer-events-none absolute inset-0" aria-hidden>
        {['🎉', '⭐', '🌾', '✨', '🎊', '⭐', '🌾', '✨'].map((e, i) => <span key={i} style={{ left: `${8 + i * 12}%`, animationDelay: `${i * 90}ms` }}>{e}</span>)}
      </div>
      <p className="text-6xl" aria-hidden>{c.perfect ? '🏆' : '🏅'}</p>
      <p className="mt-2 text-3xl font-bold text-mitti-700">{t.done}</p>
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
          className={`flex items-center gap-4 rounded-3xl border-b-[6px] p-4 text-left text-white shadow-md transition hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 ${tg === 'en' ? 'border-sky-700 bg-sky-600' : 'border-genda-600 bg-genda-500'}`}>
          <span className="text-5xl" aria-hidden>{tg === 'en' ? '🇬🇧' : '🇮🇳'}</span>
          <span className="min-w-0">
            <span className="block text-2xl font-bold">{ui(tg === 'en' ? 'learnEn' : 'learnHi', lang)}</span>
            <span className="block text-[15px] opacity-90">{ui('sub', lang)}</span>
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
