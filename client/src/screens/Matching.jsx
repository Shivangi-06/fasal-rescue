import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { ICONS } from '../i18n.js';
import { villageLabel } from '../labels.js';

export default function Matching({ t, meta, lang, session }) {
  const [providers, setProviders] = useState([]);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    api.network(session.id).then((n) => setProviders(n.providers)).catch(() => {});
  }, [session.id]);
  useEffect(() => {
    if (!providers.length) return;
    const id = setInterval(() => setShown((n) => Math.min(n + 2, providers.length)), 220);
    return () => clearInterval(id);
  }, [providers.length]);

  return (
    <div className="rise rounded-3xl bg-white p-6 shadow-xl shadow-forest-900/5">
      <h2 className="font-display text-3xl font-bold text-forest-800">{t.matching}…</h2>
      <p className="mb-5 text-earth-700">{t.matchingSub(providers.length || meta?.providerCount || 20)}</p>
      <div className="relative mb-5 h-2 overflow-hidden rounded-full bg-cream-200">
        <div className="sweep absolute inset-y-0 w-1/3 rounded-full bg-forest-500" />
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {providers.slice(0, shown).map((p) => (
          <li key={p.id} className="rise flex items-center gap-3 rounded-xl bg-cream-50 px-3 py-2 text-sm">
            <span className="text-xl" aria-hidden>{p.type === 'labour' ? '👷' : ICONS[p.type]}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
            <span className="text-earth-700">{p.village ? villageLabel(meta, p.village, lang) : `${p.distanceKm} ${t.km}`}</span>
            <span aria-hidden>{p.availableInHours == null ? '⛔' : '✅'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
