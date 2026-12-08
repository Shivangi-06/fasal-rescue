import { ProviderCard } from './RescuePlan.jsx';
import { inr } from '../labels.js';
import AskAnything from '../components/AskAnything.jsx';
import LiveMap from '../components/LiveMap.jsx';

const STEPS = ['requested', 'accepted', 'en_route', 'arrived'];

// a real provider on the partner app (live mode)
const LIVE = {
  en: ['Live partner', 'Waiting for their answer…'], hi: ['लाइव साथी', 'उनके जवाब का इंतज़ार…'], mr: ['लाइव्ह साथी', 'त्यांच्या उत्तराची वाट…'],
  bn: ['লাইভ সাথী', 'ওঁর উত্তরের অপেক্ষা…'], ta: ['நேரலை கூட்டாளர்', 'அவரது பதிலுக்காகக் காத்திருக்கிறோம்…'], te: ['లైవ్ భాగస్వామి', 'వారి సమాధానం కోసం ఎదురుచూస్తున్నాం…'],
  kn: ['ಲೈವ್ ಪಾಲುದಾರ', 'ಅವರ ಉತ್ತರಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದೇವೆ…'], gu: ['લાઇવ સાથી', 'તેમના જવાબની રાહ…'], pa: ['ਲਾਈਵ ਸਾਥੀ', 'ਉਨ੍ਹਾਂ ਦੇ ਜਵਾਬ ਦੀ ਉਡੀਕ…'], or: ['ଲାଇଭ୍ ସାଥୀ', 'ତାଙ୍କ ଉତ୍ତରକୁ ଅପେକ୍ଷା…'],
};

function Progress({ item, t }) {
  if (['cancelled', 'dropped'].includes(item.status)) {
    return <span className="rounded-full bg-kumkum-100 px-3 py-1 font-bold text-kumkum-600">✕ {t.statuses[item.status]}</span>;
  }
  const idx = STEPS.indexOf(item.status);
  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between text-xs">
        {STEPS.map((s, i) => (
          <span key={s} className={i <= idx ? 'font-bold text-hara-700' : 'text-mitti-700/60'}>{t.statuses[s]}</span>
        ))}
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-paper-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-hara-500 to-hara-700 transition-all duration-700"
          style={{ width: `${item.status === 'arrived' ? 100 : item.status === 'en_route' ? 50 + item.progress * 45 : idx * 22 + 5}%` }}
        />
      </div>
    </div>
  );
}

export default function Tracker({ session, meta, t, lang, send, busy, onCancelDemo, onReset }) {
  const b = session.booking;
  if (!b) return null;
  const pending = session.stage === 'backup_pending' ? session.pendingBackup : null;
  const active = b.items.filter((i) => !['cancelled', 'dropped'].includes(i.status));
  const arrived = active.filter((i) => i.status === 'arrived').length;
  const total = active.reduce((s, i) => s + i.cost, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-hara-800">{t.tracker}</h2>
          <p className="text-mitti-700">{t.bookingNo} <span className="font-bold">{b.id}</span> {b.items.some((i) => i.live) ? <span className="ml-1 rounded bg-kumkum-600 px-1.5 text-xs font-bold text-white">LIVE</span> : <span className="ml-1 rounded bg-genda-100 px-1.5 text-xs font-bold text-mitti-700">DEMO</span>}</p>
        </div>
        <div className="ml-auto text-right">
          <p className="font-display text-3xl font-bold text-hara-700">{arrived}/{active.length}</p>
          <p className="text-sm text-mitti-700">{t.statuses.arrived}</p>
          <p className="text-sm font-semibold text-hara-800">{inr(total)}</p>
        </div>
      </div>
      <LiveMap items={b.items} lang={lang} />
      <p className="text-xs text-mitti-700/80">⏩ {t.timeNote}</p>

      {pending && (
        <div className="rise rounded-3xl border-2 border-genda-500 bg-genda-100 p-4" role="alertdialog" aria-label={t.backupTitle}>
          <p className="mb-3 text-lg font-bold text-mitti-700">🔁 {t.backupTitle}</p>
          <ProviderCard item={pending.backup} meta={meta} t={t} lang={lang} tone="backup" />
          <div className="mt-3 flex gap-3">
            <button disabled={busy} onClick={() => send(t.acceptBackup)} className="h-14 flex-[2] rounded-2xl bg-hara-700 text-lg font-bold text-paper-50 shadow-lg hover:bg-hara-600">✓ {t.acceptBackup}</button>
            <button disabled={busy} onClick={() => send(t.declineBackup)} className="h-14 flex-1 rounded-2xl border-2 border-hara-700 bg-white text-lg font-bold text-hara-800">{t.declineBackup}</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {b.items.map((i, idx) => (
          <ProviderCard key={`${i.providerId}-${idx}`} item={i} meta={meta} t={t} lang={lang} tone={['cancelled', 'dropped'].includes(i.status) ? 'muted' : i.isBackup ? 'backup' : 'default'}>
            {i.isBackup && <span className="rounded-full bg-genda-500 px-3 py-1 text-xs font-bold text-hara-900">{t.backup}</span>}
            {i.live && <span className="flex items-center gap-1.5 rounded-full bg-kumkum-600 px-3 py-1 text-xs font-bold text-white"><span className="h-2 w-2 rounded-full bg-white" />{(LIVE[lang] || LIVE.en)[0]}</span>}
            {i.live && !i.acceptedAt && !['cancelled', 'dropped'].includes(i.status) && <p className="w-full animate-pulse text-sm font-semibold text-kumkum-600">{(LIVE[lang] || LIVE.en)[1]}</p>}
            <Progress item={i} t={t} />
          </ProviderCard>
        ))}
      </div>

      <div className="rounded-3xl border-2 border-paper-200 bg-paper-50 p-4">
        <AskAnything meta={meta} lang={lang} send={send} busy={busy} />
      </div>

      <div className="flex flex-wrap gap-3">
        <button onClick={onCancelDemo} disabled={!!pending || !active.length} className="rounded-2xl border-2 border-dashed border-kumkum-600 px-4 py-3 font-bold text-kumkum-600 transition hover:bg-kumkum-100 disabled:opacity-40">
          ⚠ {t.simulateCancel}
        </button>
        <button onClick={onReset} className="rounded-2xl bg-paper-200 px-4 py-3 font-bold text-hara-800 hover:bg-paper-50">↺ {t.newRequest}</button>
      </div>
    </div>
  );
}
