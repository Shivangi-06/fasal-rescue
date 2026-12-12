// Fasal Rescue Saathi: the partner app for harvester owners and labour-group leaders.
// Open /provider on a second phone (or /provider?id=P01). While it is open the provider is
// "online": farmers' bookings that pick them arrive here as a real job offer, read aloud in
// Hindi. The provider answers by voice ("haan, aa raha hoon" / "nahi") or with a button, and
// the farmer's live map and voice update within a couple of seconds.
import { useCallback, useEffect, useRef, useState } from 'react';
import { partner } from '../api.js';
import { speak, stopSpeaking, useSpeechRecognition } from '../voice.js';
import Mark from '../components/Mark.jsx';

const ICON = { harvester: '🌾', reaper: '✂️', tractor: '🚜', thresher: '⚙️', transport: '🛻', labour: '👷' };
const TYPE_HI = { harvester: 'हार्वेस्टर', reaper: 'रीपर', tractor: 'ट्रैक्टर', thresher: 'थ्रेशर', transport: 'ढुलाई', labour: 'मज़दूर समूह' };
const SAY = {
  accepted: 'बहुत बढ़िया! किसान को बता दिया है। सुरक्षित पहुंचिए।',
  declined: 'ठीक है। किसान के लिए दूसरा साथी ढूंढ रहे हैं।',
  withdrawn: 'ठीक है, किसान को तुरंत बता दिया है। उनके लिए दूसरा साथी ढूंढ रहे हैं।',
  unclear: 'माफ़ कीजिए, हां या नहीं बोलिए।',
};
const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.15);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.16);
    });
  } catch { /* no audio: fine */ }
}

function SignIn({ onPick, onSwitchRole }) {
  const [roster, setRoster] = useState([]);
  useEffect(() => { partner.roster().then((r) => setRoster(r.providers)).catch(() => {}); }, []);
  const groups = [
    ['मशीन वाले साथी', 'Machine owners', roster.filter((p) => p.type !== 'labour')],
    ['मज़दूर समूह', 'Labour groups', roster.filter((p) => p.type === 'labour')],
  ];
  return (
    <div className="mx-auto max-w-md px-4 pb-16 pt-8">
      <div className="flex items-center gap-3">
        <Mark />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl text-mitti-700">सेवा साथी · Seva Saathi</h1>
          <p className="text-[15px] text-mitti-500">Bolo Kisan for machine owners and labour groups</p>
        </div>
        {onSwitchRole && <button type="button" onClick={onSwitchRole} className="shrink-0 rounded-full px-3 py-1.5 text-[14px] font-semibold text-mitti-600 ring-1 ring-paper-200">← वापस</button>}
      </div>
      <p className="mt-6 text-lg text-mitti-700">आप कौन हैं? अपना नाम चुनिए।</p>
      <p className="text-[15px] text-mitti-500">Pick who you are. While this app is open, farmers’ jobs come straight to you.</p>
      {groups.map(([hi, en, list]) => (
        <section key={en} className="mt-6">
          <h2 className="text-[15px] font-semibold text-mitti-600">{hi} · {en}</h2>
          <ul className="mt-2 space-y-2">
            {list.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onPick(p.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-paper-200 transition hover:ring-hara-600 active:scale-[.99]">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-hara-100 text-2xl" aria-hidden>{ICON[p.type]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-semibold text-mitti-700">{p.name}</span>
                    <span className="block text-[14px] text-mitti-500">{TYPE_HI[p.type]}{p.workers ? ` · ${p.workers} लोग` : ''} · {p.villageName}</span>
                  </span>
                  {p.online && <span className="rounded-full bg-hara-100 px-2 py-0.5 text-xs font-semibold text-hara-700">online</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// Answer through Wispr Flow (the Android bubble or keyboard types here): sent by itself
function WisprAnswer({ onSend, disabled }) {
  const [v, setV] = useState('');
  const timer = useRef(null);
  const go = (text) => { clearTimeout(timer.current); if (text.trim()) { onSend(text.trim()); setV(''); } };
  return (
    <div className="mt-3 flex items-center gap-2 rounded-2xl bg-lilac-100 p-2">
      <span className="pl-2 text-lg" aria-hidden>🟣</span>
      <input value={v} disabled={disabled} aria-label="Wispr Flow से जवाब"
        onChange={(e) => { const next = e.target.value; const burst = next.length - v.length >= 4; setV(next); clearTimeout(timer.current); if (burst) timer.current = setTimeout(() => go(next), 1200); }}
        onKeyDown={(e) => e.key === 'Enter' && go(v)}
        placeholder="Wispr Flow से बोलिए: “हां, आ रहा हूं”"
        className="h-11 min-w-0 flex-1 rounded-xl bg-white px-3 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-lilac-600" />
    </div>
  );
}

function JobCard({ job, onAnswer, busy, listening, heard }) {
  const offered = job.status === 'offered';
  const tone = offered ? 'bg-white ring-2 ring-genda-500 shadow-xl' : job.status === 'accepted' ? 'bg-hara-100 ring-1 ring-hara-100' : 'bg-paper-200/60 ring-1 ring-paper-200';
  return (
    <article className={`rise rounded-[28px] p-5 ${tone}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[14px] font-semibold text-kumkum-600">{offered ? 'नया काम!' : job.status === 'accepted' ? 'आपने स्वीकार किया ✓' : 'यह काम बंद हो गया'}</p>
          <h2 className="mt-1 text-[26px] font-semibold leading-tight text-mitti-700">📍 {job.place}</h2>
        </div>
        <p className="rounded-2xl bg-genda-100 px-3 py-2 text-right">
          <span className="block text-[12px] text-mitti-600">कमाई</span>
          <span className="block text-2xl font-bold text-mitti-700">{inr(job.cost)}</span>
        </p>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-[16px] text-mitti-700">
        <li className="rounded-xl bg-paper-100 px-3 py-2">🌾 {job.acres ? `${job.acres} एकड़ ` : ''}{job.crop}</li>
        <li className="rounded-xl bg-paper-100 px-3 py-2">{ICON[job.type] || '🛠️'} {job.need}</li>
        <li className="rounded-xl bg-paper-100 px-3 py-2">⏰ {job.deadline || '—'}</li>
        <li className="rounded-xl bg-paper-100 px-3 py-2">🛣️ {job.distanceKm} km · {job.etaMinutes} मिनट</li>
      </ul>

      {offered && (
        <>
          <div className="mt-5 flex gap-3">
            <button type="button" disabled={busy} onClick={() => onAnswer(job, { action: 'accept' })} className="h-16 flex-[2] rounded-2xl bg-hara-600 text-xl font-bold text-white shadow-lg transition active:scale-95 disabled:opacity-50">✓ हां, आ रहा हूं</button>
            <button type="button" disabled={busy} onClick={() => onAnswer(job, { action: 'decline' })} className="h-16 flex-1 rounded-2xl border-2 border-mitti-500 bg-white text-xl font-bold text-mitti-700 transition active:scale-95 disabled:opacity-50">✕ नहीं</button>
          </div>
          <WisprAnswer onSend={(text) => onAnswer(job, { text })} disabled={busy} />
          <p className={`mt-3 min-h-[1.5em] text-center text-[16px] ${listening ? 'font-semibold text-kumkum-600' : 'text-mitti-500'}`} aria-live="polite">
            {listening ? `🎙️ सुन रहे हैं… ${heard || 'हां या नहीं बोलिए'}` : heard ? `“${heard}”` : 'बोलकर भी जवाब दे सकते हैं: “हां, आ रहा हूं” या “नहीं”'}
          </p>
        </>
      )}
      {job.status === 'accepted' && (
        <>
          <p className="mt-4 text-[16px] font-semibold text-hara-700">🚜 रास्ते में · किसान को बता दिया गया है। लगभग {job.etaMinutes} मिनट में पहुंचना है।</p>
          <button type="button" disabled={busy} onClick={() => onAnswer(job, { action: 'withdraw' })} className="mt-3 h-12 w-full rounded-2xl border-2 border-kumkum-600 bg-white text-[17px] font-bold text-kumkum-600 transition active:scale-95 disabled:opacity-50">✕ नहीं आ पाऊंगा (मशीन खराब / कोई मजबूरी)</button>
          <p className="mt-1 text-center text-[14px] text-mitti-500">किसान को तुरंत बताया जाएगा और दूसरा साथी ढूंढा जाएगा।</p>
        </>
      )}
    </article>
  );
}

export default function ProviderApp({ onSwitchRole }) {
  const params = new URLSearchParams(window.location.search);
  const [pid, setPid] = useState(params.get('id') || localStorage.getItem('fr:partner') || '');
  const [me, setMe] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState('');
  const [handsFree, setHandsFree] = useState(true);
  const [error, setError] = useState('');
  const announced = useRef(new Set());
  const current = useRef(null);

  const answer = useCallback(async (job, body) => {
    setBusy(true);
    try {
      const r = await partner.answer(pid, job.jobId, body);
      setJobs(r.jobs);
      if (r.result === 'accepted' || r.result === 'declined' || r.result === 'withdrawn') {
        current.current = null;
        speak(SAY[r.result], 'hi', 'hi-IN');
      } else if (r.result === 'unclear') {
        speak(SAY.unclear, 'hi', 'hi-IN', { onEnd: () => handsFreeRef.current && rec.start() }); // eslint-disable-line no-use-before-define
      }
    } catch {
      setError('सर्वर से जुड़ नहीं पाए। फिर कोशिश करें।');
    } finally {
      setBusy(false);
    }
  }, [pid]); // eslint-disable-line react-hooks/exhaustive-deps

  const rec = useSpeechRecognition({
    speechLang: 'hi-IN',
    onFinal: (text) => {
      setHeard(text);
      if (current.current) answer(current.current, { text });
    },
    onError: () => {},
  });
  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;

  useEffect(() => {
    if (!pid) return;
    localStorage.setItem('fr:partner', pid);
    partner.roster().then((r) => setMe(r.providers.find((p) => p.id === pid) || null)).catch(() => {});
    let stop = false;
    const tick = async () => {
      try {
        const r = await partner.jobs(pid);
        if (stop) return;
        setError('');
        setJobs(r.jobs);
        const fresh = r.jobs.find((j) => j.status === 'offered' && !announced.current.has(j.jobId));
        if (fresh) {
          announced.current.add(fresh.jobId);
          current.current = fresh;
          setHeard('');
          navigator.vibrate?.([250, 120, 250]);
          beep();
          setTimeout(() => {
            const spoke = speak(fresh.prompt, 'hi', 'hi-IN', { onEnd: () => handsFreeRef.current && rec.start() });
            if (!spoke && handsFreeRef.current) rec.start();
          }, 450);
        }
      } catch {
        if (!stop) setError('सर्वर से जुड़ नहीं पाए…');
      }
    };
    tick();
    const id = setInterval(tick, 1500);
    return () => { stop = true; clearInterval(id); stopSpeaking(); };
  }, [pid]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pid) return <SignIn onPick={setPid} onSwitchRole={onSwitchRole} />;

  const earned = jobs.filter((j) => j.status === 'accepted').reduce((s, j) => s + (j.cost || 0), 0);
  const offered = jobs.filter((j) => j.status === 'offered');
  const rest = jobs.filter((j) => j.status !== 'offered');

  return (
    <div className="mx-auto max-w-md px-4 pb-16 pt-6">
      <header className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-hara-100 text-3xl" aria-hidden>{ICON[me?.type] || '🌾'}</span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold text-mitti-700">{me?.name || pid}</h1>
          <p className="text-[14px] text-mitti-500">सेवा साथी · {me ? `${TYPE_HI[me.type]} · ${me.villageName}` : ''}</p>
        </div>
        <button type="button" onClick={() => { localStorage.removeItem('fr:partner'); setPid(''); setJobs([]); }} className="rounded-full px-3 py-1.5 text-[13px] text-mitti-500 ring-1 ring-paper-200">बदलें</button>
        {onSwitchRole && <button type="button" onClick={onSwitchRole} className="rounded-full px-3 py-1.5 text-[13px] text-mitti-500 ring-1 ring-paper-200" title="भूमिका बदलें">👤</button>}
      </header>

      <div className="mt-5 flex items-center justify-between rounded-3xl bg-mitti-700 px-5 py-4 text-white">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3.5 w-3.5"><span className="pulse-ring absolute inset-0 rounded-full bg-hara-100" /><span className="relative h-3.5 w-3.5 rounded-full bg-hara-100" /></span>
          <div>
            <p className="text-[17px] font-semibold">{error ? 'ऑफ़लाइन' : 'ऑनलाइन'}</p>
            <p className="text-[13px] text-paper-200">{error || (offered.length ? 'एक नया काम आपका इंतज़ार कर रहा है' : 'काम का इंतज़ार… यह ऐप खुला रखें')}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[12px] text-paper-200">आज की कमाई (डेमो)</p>
          <p className="text-xl font-bold text-genda-500">{inr(earned)}</p>
        </div>
      </div>

      <label className="mt-3 flex items-center justify-end gap-2 text-[14px] text-mitti-600">
        <input type="checkbox" checked={handsFree} onChange={(e) => setHandsFree(e.target.checked)} className="h-4 w-4 accent-hara-600" />
        बिना हाथ लगाए जवाब (काम आते ही सुनें)
      </label>

      <div className="mt-4 space-y-4">
        {offered.map((j) => <JobCard key={j.jobId} job={j} onAnswer={answer} busy={busy} listening={rec.listening && current.current?.jobId === j.jobId} heard={rec.interim || heard} />)}
        {!offered.length && !rest.length && (
          <div className="rounded-[28px] border-2 border-dashed border-paper-200 p-8 text-center">
            <p className="text-5xl" aria-hidden>🌾</p>
            <p className="mt-3 text-lg text-mitti-700">अभी कोई काम नहीं।</p>
            <p className="text-[15px] text-mitti-500">जब कोई किसान आपके पास मदद मांगेगा, काम यहां आएगा और फोन बोलकर बताएगा।</p>
          </div>
        )}
        {rest.map((j) => <JobCard key={j.jobId} job={j} onAnswer={answer} busy={busy} listening={false} heard="" />)}
      </div>
      <p className="mt-8 text-center text-[13px] text-mitti-500">डेमो: किसान, काम, कमाई और फ़ोन नंबर सिमुलेटेड हैं। कोई असली भुगतान या बुकिंग नहीं होती। · Demo: farmers, jobs, earnings and phone numbers are simulated; no real payment or booking.</p>
    </div>
  );
}
