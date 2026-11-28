import { ICONS } from '../i18n.js';
import { lbl, villageLabel, deadlineLabel, urgency, placeLabel } from '../labels.js';

function Field({ icon, label, value, state, t }) {
  const styles = {
    done: 'border-forest-100 bg-white',
    asking: 'border-sun-500 bg-sun-100 ring-4 ring-sun-500/20',
    missing: 'border-dashed border-cream-200 bg-cream-50/60 opacity-70',
  }[state];
  return (
    <div className={`rise rounded-2xl border-2 p-4 transition ${styles}`}>
      <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-earth-700">
        <span className="text-xl" aria-hidden>{icon}</span>
        {label}
        {state === 'done' && <span className="ml-auto text-forest-600" aria-label="ok">✓</span>}
      </div>
      <p className={`text-lg font-bold ${state === 'done' ? 'text-forest-800' : 'text-earth-600'}`}>
        {state === 'done' ? value : state === 'asking' ? t.asking : t.missing}
      </p>
    </div>
  );
}

/** Tap-to-answer chips for the question being asked. Each chip sends words the app understands. */
function QuickReplies({ field, meta, lang, t, send, busy, onLocation }) {
  const L = (group, id) => lbl(meta, group, id, lang);
  let chips = [];
  if (field === 'crop') chips = ['paddy', 'wheat', 'maize', 'cotton', 'sugarcane', 'vegetables'].map((id) => ({ label: `${L('crops', id)}`, say: L('crops', id) }));
  if (field === 'resources') {
    chips = ['harvester', 'tractor', 'transport'].map((id) => ({ label: `${ICONS[id]} ${L('machines', id)}`, say: L('machines', id) }));
    const lw = meta?.labels?.labourWord?.[lang] ?? 'labourers';
    chips.push({ label: `👷 ${lw}`, say: lw });
  }
  if (field === 'labour') chips = [2, 3, 5, 8, 10].map((n) => ({ label: String(n), say: String(n) }));
  if (field === 'farmSize') chips = [1, 2, 3, 5].map((n) => ({ label: `${n} ${L('units', 'acre')}`, say: `${n} ${L('units', 'acre')}` }));
  if (field === 'deadline') chips = ['today', 'tomorrow', 'dayafter'].map((id) => ({ label: L('deadline', id), say: L('deadline', id) }));
  if (field === 'village') chips = (meta?.villages || []).map((v) => ({ label: villageLabel(meta, v.id, lang), say: v.en }));
  if (!chips.length && field !== 'village') return null;
  return (
    <div className="rise rounded-3xl border-2 border-sun-500/60 bg-white p-4">
      <p className="mb-3 text-sm font-semibold text-earth-700">👆 {t.tapOrSay}</p>
      <div className="flex flex-wrap gap-2">
        {field === 'village' && (
          <button disabled={busy} onClick={onLocation} className="rounded-full bg-forest-700 px-4 py-2.5 text-base font-bold text-cream-50 shadow hover:bg-forest-600 disabled:opacity-50">
            📍 {t.useLocation}
          </button>
        )}
        {chips.map((c) => (
          <button
            key={c.label}
            disabled={busy}
            onClick={() => send(c.say)}
            className="rounded-full border-2 border-forest-100 bg-cream-50 px-4 py-2.5 text-base font-semibold text-forest-800 transition hover:border-forest-500 hover:bg-forest-100 disabled:opacity-50"
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Assessment({ session, meta, t, lang, send, busy, onMic, onLocation }) {
  const r = session.request;
  const pending = session.pendingField;
  const resources = [
    ...r.machinery.map((m) => `${ICONS[m] || '🚜'} ${lbl(meta, 'machines', m, lang)}`),
    ...(r.labour > 0 ? [`👷 ${r.labour} ${t.workers}`] : []),
  ].join(' · ');
  const area = r.farmSize
    ? `${r.farmSize.value} ${lbl(meta, 'units', r.farmSize.unit, lang)}${r.farmSize.unit !== 'acre' ? ` (≈${r.farmSize.acres} ${lbl(meta, 'units', 'acre', lang)})` : ''}`
    : null;

  const fields = [
    { key: 'crop', value: r.crop && lbl(meta, 'crops', r.crop, lang) },
    { key: 'emergency', value: r.emergency && lbl(meta, 'emergencies', r.emergency, lang), optional: true },
    { key: 'resources', value: resources || null, pendingKeys: ['resources', 'labour'] },
    { key: 'village', value: placeLabel(meta, r, lang, t) },
    { key: 'farmSize', value: area },
    { key: 'deadline', value: deadlineLabel(meta, r.deadline, lang) },
  ];
  const urg = urgency(r);
  const review = session.stage === 'review';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-forest-800">{t.assessment}</h2>
          <p className="text-earth-700">{t.assessmentSub}</p>
        </div>
        {urg && (
          <span className={`ml-auto rounded-full px-4 py-1.5 text-sm font-bold ${urg === 'high' ? 'bg-alert-600 text-cream-50' : 'bg-sun-500 text-forest-900'}`}>
            {urg === 'high' ? '🔴 ' + t.urgencyHigh : '🟠 ' + t.urgencyMed}
          </span>
        )}
      </div>

      {!review && pending && <QuickReplies field={pending} meta={meta} lang={lang} t={t} send={send} busy={busy} onLocation={onLocation} />}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map((f) => {
          const asking = (f.pendingKeys || [f.key]).includes(pending);
          const state = f.value ? 'done' : asking ? 'asking' : 'missing';
          if (f.optional && !f.value) return null;
          return <Field key={f.key} icon={ICONS[f.key]} label={t.fields[f.key]} value={f.value} state={state} t={t} />;
        })}
      </div>

      {review && (
        <div className="rise rounded-3xl border-2 border-forest-600 bg-forest-100/60 p-5">
          <p className="mb-4 text-earth-700">💡 {t.correctionHint}</p>
          <div className="flex flex-wrap gap-3">
            <button disabled={busy} onClick={() => send(t.confirmYes)} className="h-14 flex-1 rounded-2xl bg-forest-700 px-6 text-lg font-bold text-cream-50 shadow-lg transition hover:bg-forest-600 disabled:opacity-50">
              ✓ {t.confirmYes}
            </button>
            <button disabled={busy} onClick={onMic} className="h-14 flex-1 rounded-2xl border-2 border-forest-700 bg-white px-6 text-lg font-bold text-forest-800 transition hover:bg-cream-50">
              🎙️ {t.change}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
