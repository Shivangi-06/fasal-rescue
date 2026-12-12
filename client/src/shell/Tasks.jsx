import { Wheat, Volume2, ChevronRight, Mic, RotateCcw } from 'lucide-react';
import { words } from './words.js';

/** My Tasks: the rescue that is running (if any) and the recent questions and answers. */
export default function Tasks({ session, lang, onOpenRescue, onHome, onReplay, onReset }) {
  const w = words(lang);
  const running = session.stage && session.stage !== 'start';
  const pairs = [];
  const tr = session.transcript || [];
  for (let i = 1; i < tr.length; i++) {
    if (tr[i].role === 'user' && tr[i + 1]?.role === 'assistant') pairs.push([tr[i], tr[i + 1]]);
  }
  const recent = pairs.slice(-8).reverse();
  return (
    <div className="mx-auto w-full max-w-2xl">
      <h1 className="font-display text-[2rem] font-semibold text-mitti-700">{w.tasksTitle}</h1>

      <h2 className="mt-6 text-[15px] font-semibold text-mitti-500">{w.active}</h2>
      {running ? (
        <button type="button" onClick={onOpenRescue} className="mt-2 flex w-full items-center gap-4 rounded-[24px] bg-hara-600 p-4 text-left text-white shadow-sm">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15"><Wheat size={24} strokeWidth={1.75} aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[18px] font-semibold">{w.stage[session.stage] || w.stage.collecting}</span>
            <span className="block text-[14px] text-white/80">{session.booking?.id ? `${session.booking.id} · ` : ''}{[session.request?.crop, session.request?.acres ? `${session.request.acres} ${lang === 'en' ? 'acres' : 'एकड़'}` : null].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[15px] font-semibold text-hara-700">{w.open}<ChevronRight size={16} aria-hidden /></span>
        </button>
      ) : (
        <div className="mt-2 rounded-[24px] bg-white p-5 ring-1 ring-paper-200">
          <p className="text-[16px] text-mitti-600">{w.none}</p>
          <button type="button" onClick={onHome} className="mt-3 inline-flex items-center gap-2 rounded-full bg-hara-600 px-5 py-2.5 text-[16px] font-semibold text-white"><Mic size={18} aria-hidden />{w.ask}</button>
        </div>
      )}

      <h2 className="mt-8 text-[15px] font-semibold text-mitti-500">{w.recent}</h2>
      {recent.length ? (
        <ul className="mt-2 divide-y divide-paper-200 overflow-hidden rounded-[24px] bg-white ring-1 ring-paper-200">
          {recent.map(([q, a]) => (
            <li key={q.at} className="flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-mitti-500">{w.you}</p>
                <p className="text-[16px] font-semibold text-mitti-700">“{q.text}”</p>
                <p className="mt-1 line-clamp-2 text-[15px] text-mitti-600">{a.text}</p>
              </div>
              <button type="button" onClick={() => onReplay(a.text)} aria-label={w.replay} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper-100 text-hara-700 hover:bg-hara-100"><Volume2 size={18} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 rounded-[24px] bg-white p-5 text-[16px] text-mitti-500 ring-1 ring-paper-200">{w.noRecent}</p>}

      {(running || recent.length > 0) && (
        <button type="button" onClick={onReset} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[15px] font-semibold text-mitti-700 ring-1 ring-paper-200 hover:ring-hara-500"><RotateCcw size={16} aria-hidden />{w.fresh}</button>
      )}
      <p className="mt-6 text-[13px] text-mitti-500">{w.demo}</p>
    </div>
  );
}
