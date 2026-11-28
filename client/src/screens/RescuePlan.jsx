import { ICONS, NO_PHRASE } from '../i18n.js';
import { lbl, inr } from '../labels.js';

const UNIT = {
  acre: ['एकड़', 'acre'], hour: ['घंटे', 'hr'], trip: ['चक्कर', 'trip'], worker_day: ['मजदूर-दिन', 'worker-day'], job: ['काम', 'job'],
};

export function ProviderCard({ item, meta, t, lang, children, tone = 'default' }) {
  const from = item.fromVillageName ? (item.fromVillageName[lang] ?? (lang === 'mr' ? item.fromVillageName.hi : item.fromVillageName.en)) : null;
  const title = item.type === 'labour' ? `${item.workers} ${t.workers}` : lbl(meta, 'machines', item.type, lang);
  const unit = item.basis?.unit === 'acre' ? lbl(meta, 'units', 'acre', lang) : UNIT[item.basis?.unit]?.[lang === 'hi' || lang === 'mr' ? 0 : 1] ?? '';
  return (
    <div className={`rise rounded-2xl border-2 bg-white p-4 shadow-sm ${tone === 'muted' ? 'border-paper-200 opacity-60' : tone === 'backup' ? 'border-genda-500' : 'border-neel-100'}`}>
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-paper-100 text-2xl" aria-hidden>
          {item.type === 'labour' ? '👷' : ICONS[item.type]}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold leading-tight text-neel-800">{title}</p>
          <p className="truncate text-sm text-mitti-700">
            <span className="mr-3">{item.name}</span>{from && <span className="mr-3">📍 {from}</span>}<span className="mr-3">{item.distanceKm} {t.km} {from ? '' : t.away}</span><span>⭐ {item.rating}</span>
          </p>
          <p className="text-xs text-mitti-700/70">📞 {item.phone} (sim.)</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-neel-800">{inr(item.cost)}</p>
          <p className="text-xs text-mitti-700">{item.type === 'labour' ? `${item.workers} × ${item.days} ${t.days}` : `${item.basis?.qty} ${unit}`}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-neel-100 px-3 py-1 font-semibold text-neel-800">⏱️ {item.etaMinutes} {t.minutes}</span>
        {!['cancelled', 'dropped'].includes(item.status) && (
          <span className={`rounded-full px-3 py-1 font-semibold ${item.meetsDeadline ? 'bg-neel-100 text-neel-700' : 'bg-kumkum-100 text-kumkum-600'}`}>
            {item.meetsDeadline ? `✓ ${t.meets}` : `⚠ ${t.late}`}
          </span>
        )}
        {children}
      </div>
    </div>
  );
}

export default function RescuePlan({ session, meta, t, lang, send, busy }) {
  const plan = session.plan;
  if (!plan) return null;
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-3xl font-bold text-neel-800">{t.plan}</h2>
        <p className="text-mitti-700">{t.planSub}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-neel-700 p-4 text-paper-50">
          <p className="text-sm opacity-80">{t.total}</p>
          <p className="font-display text-3xl font-bold">{inr(plan.totalCost)}</p>
        </div>
        <div className="rounded-2xl bg-mitti-600 p-4 text-paper-50">
          <p className="text-sm opacity-80">{t.firstArrival}</p>
          <p className="font-display text-3xl font-bold">{plan.firstArrivalMinutes ?? '—'} <span className="text-lg">{t.minutes}</span></p>
        </div>
      </div>

      <div className="space-y-3">
        {plan.items.map((i) => <ProviderCard key={i.providerId} item={i} meta={meta} t={t} lang={lang} />)}
      </div>

      {plan.unfulfilled.length > 0 && (
        <div className="rounded-2xl bg-kumkum-100 p-4 text-kumkum-600">
          <p className="font-bold">⚠ {t.unfulfilled}</p>
          <ul className="list-inside list-disc text-sm">
            {plan.unfulfilled.map((u) => (
              <li key={u.type}>{u.type === 'labour' ? `${u.shortfall} ${t.workers}` : lbl(meta, 'machines', u.type, lang)}</li>
            ))}
          </ul>
        </div>
      )}

      {plan.feasible && (
        <div className="sticky bottom-28 flex flex-wrap gap-3 rounded-3xl bg-paper-50/90 p-2 backdrop-blur">
          <button disabled={busy} onClick={() => send(t.confirmBooking)} className="h-16 flex-[2] rounded-2xl bg-neel-700 px-6 text-xl font-bold text-paper-50 shadow-xl transition hover:bg-neel-600 disabled:opacity-50">
            ✓ {t.confirmBooking}
          </button>
          <button disabled={busy} onClick={() => send(NO_PHRASE[lang] || NO_PHRASE.en)} className="h-16 flex-1 rounded-2xl border-2 border-neel-700 bg-white px-4 text-lg font-bold text-neel-800">
            ✎ {t.changePlan}
          </button>
        </div>
      )}
    </div>
  );
}
