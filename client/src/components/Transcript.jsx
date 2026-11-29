import { useEffect, useRef } from 'react';

export default function Transcript({ transcript, t }) {
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcript.length]);

  return (
    <aside className="flex max-h-[70vh] flex-col rounded-3xl border border-paper-200 bg-paper-50/80 p-4 lg:sticky lg:top-4 lg:self-start">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-mitti-700">
        <span aria-hidden>💬</span> {t.transcript}
      </h2>
      <ol className="flex-1 space-y-2.5 overflow-y-auto pr-1" aria-live="polite">
        {transcript.map((m, i) => (
          <li key={`${m.at}-${i}`} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <p
              className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${
                m.role === 'user' ? 'rounded-br-md bg-mitti-600 text-paper-50' : 'rounded-bl-md bg-white text-hara-900 shadow-sm'
              } ${m.pending ? 'opacity-60' : ''}`}
            >
              {m.photo && <img src={m.photo} alt="" className="mb-1.5 h-28 w-28 rounded-xl object-cover" />}
              {m.photo && m.text === '📷' ? null : m.text}
            </p>
          </li>
        ))}
        <li ref={end} />
      </ol>
    </aside>
  );
}
