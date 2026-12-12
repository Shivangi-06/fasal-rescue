import { House, ListChecks, Camera, UserRound } from 'lucide-react';
import { nav } from './words.js';

const ICONS = [House, ListChecks, Camera, UserRound];
const IDS = ['home', 'tasks', 'camera', 'profile'];

/** Four big, labelled targets. Camera opens the photo sheet; the others switch tabs. */
export default function BottomNav({ lang, tab, onTab, badge = false }) {
  const labels = nav(lang);
  return (
    <nav aria-label="Bolo Kisan" className="fixed inset-x-0 bottom-0 z-30 border-t border-paper-200 bg-paper-100/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:inset-x-auto md:bottom-4 md:left-1/2 md:w-[30rem] md:-translate-x-1/2 md:rounded-full md:border md:shadow-lg lg:inset-y-0 lg:left-0 lg:w-24 lg:translate-x-0 lg:rounded-none lg:border-0 lg:border-r lg:bg-paper-50 lg:pb-0 lg:shadow-none">
      <ul className="mx-auto grid max-w-lg grid-cols-4 lg:mt-24 lg:grid-cols-1 lg:gap-3">
        {IDS.map((id, i) => {
          const Icon = ICONS[i];
          const on = tab === id;
          return (
            <li key={id}>
              <button type="button" onClick={() => onTab(id)} aria-current={on ? 'page' : undefined}
                className={`relative flex w-full flex-col items-center gap-0.5 py-2.5 text-[13px] font-semibold transition md:py-2 lg:py-3 lg:text-[14px] ${on ? 'text-hara-600' : 'text-mitti-500 hover:text-mitti-700'}`}>
                <span className={`grid h-8 w-14 place-items-center rounded-full transition ${on ? 'bg-hara-100' : ''}`}>
                  <Icon size={22} strokeWidth={on ? 2.2 : 1.75} aria-hidden />
                </span>
                {labels[i]}
                {id === 'tasks' && badge && <span className="absolute right-[30%] top-2 h-2.5 w-2.5 rounded-full bg-genda-500 ring-2 ring-paper-100" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
