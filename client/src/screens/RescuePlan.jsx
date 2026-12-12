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
    <div className={`rise rounded-2xl border-2 bg-white p-4 shadow-sm ${tone === 'muted' ? 'border-paper-200 opacity-60' : tone === 'backup' ? 'border-genda-500' : 'border-hara-100'}`}>
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-paper-100 text-2xl" aria-hidden>
          {item.type === 'labour' ? '👷' : ICONS[item.type]}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold leading-tight text-hara-800">{title}</p>
          <p className="truncate text-sm text-mitti-700">
            <span className="mr-3">{item.name}</span>{from && <span className="mr-3">📍 {from}</span>}<span className="mr-3">{item.distanceKm} {t.km} {from ? '' : t.away}</span><span>⭐ {item.rating}</span>
          </p>
          <p className="text-xs text-mitti-700/70">📞 {item.phone} (sim.)</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-hara-800">{inr(item.cost)}</p>
          <p className="text-xs text-mitti-700">{item.type === 'labour' ? `${item.workers} × ${item.days} ${t.days}` : `${item.basis?.qty} ${unit}`}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-hara-100 px-3 py-1 font-semibold text-hara-800">⏱️ {item.etaMinutes} {t.minutes}</span>
        {item.workHours > 0 && !['cancelled', 'dropped'].includes(item.status) && (
          <span className="rounded-full bg-paper-100 px-3 py-1 font-semibold text-mitti-700">{(DW[lang] || DW.en).finish} {fmtHours(item.etaMinutes / 60 + item.workHours, lang, t)}</span>
        )}
        {!['cancelled', 'dropped'].includes(item.status) && (
          <span className={`rounded-full px-3 py-1 font-semibold ${item.meetsDeadline ? 'bg-hara-100 text-hara-700' : 'bg-kumkum-100 text-kumkum-600'}`}>
            {item.meetsDeadline ? `✓ ${t.meets}` : `⚠ ${t.late}`}
          </span>
        )}
        {children}
      </div>
      {item.why && !['cancelled', 'dropped'].includes(item.status) && <WhyChosen why={item.why} km={item.distanceKm} lang={lang} />}
    </div>
  );
}

// the plan's own numbers, in plain words: how the choice was made
const DW = {
  hi: { free: 'सब खाली', deadline: 'समय-सीमा', checked: 'जांचे गए', busy: 'दूसरे काम पर', finish: 'पूरा होगा', inTime: 'समय पर', late: 'समय-सीमा के बाद', h: 'घंटे', none: 'कोई नहीं' },
  en: { free: 'all free', deadline: 'Deadline', checked: 'Providers checked', busy: 'busy elsewhere', finish: 'Done in', inTime: 'in time', late: 'after the deadline', h: 'h', none: 'none' },
  bn: { free: 'সবাই খালি', deadline: 'সময়সীমা', checked: 'যাচাই করা হয়েছে', busy: 'অন্য কাজে', finish: 'শেষ হবে', inTime: 'সময়মতো', late: 'সময়সীমার পরে', h: 'ঘণ্টা', none: 'কেউ না' },
  mr: { free: 'सर्व मोकळे', deadline: 'मुदत', checked: 'तपासले', busy: 'दुसऱ्या कामावर', finish: 'पूर्ण होईल', inTime: 'वेळेत', late: 'मुदतीनंतर', h: 'तास', none: 'कोणी नाही' },
  ta: { free: 'அனைவரும் கிடைப்பர்', deadline: 'காலக்கெடு', checked: 'சரிபார்த்தவர்கள்', busy: 'வேறு வேலையில்', finish: 'முடியும்', inTime: 'நேரத்தில்', late: 'காலக்கெடுவுக்குப் பின்', h: 'மணி', none: 'யாரும் இல்லை' },
  te: { free: 'అందరూ ఖాళీ', deadline: 'గడువు', checked: 'పరిశీలించినవారు', busy: 'వేరే పనిలో', finish: 'పూర్తి', inTime: 'సమయానికి', late: 'గడువు తర్వాత', h: 'గం', none: 'ఎవరూ లేరు' },
  kn: { free: 'ಎಲ್ಲರೂ ಲಭ್ಯ', deadline: 'ಗಡುವು', checked: 'ಪರಿಶೀಲಿಸಿದವರು', busy: 'ಬೇರೆ ಕೆಲಸದಲ್ಲಿ', finish: 'ಮುಗಿಯುತ್ತದೆ', inTime: 'ಸಮಯಕ್ಕೆ', late: 'ಗಡುವಿನ ನಂತರ', h: 'ಗಂ', none: 'ಯಾರೂ ಇಲ್ಲ' },
  gu: { free: 'બધા ખાલી', deadline: 'સમયમર્યાદા', checked: 'તપાસ્યા', busy: 'બીજા કામમાં', finish: 'પૂરું થશે', inTime: 'સમયસર', late: 'સમય પછી', h: 'કલાક', none: 'કોઈ નહીં' },
  pa: { free: 'ਸਭ ਖਾਲੀ', deadline: 'ਸਮਾਂ-ਸੀਮਾ', checked: 'ਜਾਂਚੇ ਗਏ', busy: 'ਹੋਰ ਕੰਮ ਤੇ', finish: 'ਪੂਰਾ ਹੋਵੇਗਾ', inTime: 'ਸਮੇਂ ਤੇ', late: 'ਸਮਾਂ-ਸੀਮਾ ਤੋਂ ਬਾਅਦ', h: 'ਘੰਟੇ', none: 'ਕੋਈ ਨਹੀਂ' },
  or: { free: 'ସମସ୍ତେ ଖାଲି', deadline: 'ସମୟସୀମା', checked: 'ଯାଞ୍ଚ କରାଗଲା', busy: 'ଅନ୍ୟ କାମରେ', finish: 'ଶେଷ ହେବ', inTime: 'ସମୟରେ', late: 'ସମୟସୀମା ପରେ', h: 'ଘଣ୍ଟା', none: 'କେହି ନାହିଁ' },
};
function fmtHours(h, lang, t) {
  const w = DW[lang] || DW.en;
  if (h < 1) return `~${Math.max(5, Math.round(h * 60 / 5) * 5)} ${t.minutes}`;
  return `~${h < 10 ? Math.round(h * 2) / 2 : Math.round(h)} ${w.h}`;
}
/** Deadline, how many providers were weighed (and how many were busy), and when everything finishes. */
function Decision({ plan, request, meta, lang, t }) {
  const w = DW[lang] || DW.en;
  const live = plan.items.filter((i) => !['cancelled', 'dropped'].includes(i.status));
  const busyByType = {};
  for (const i of live) if (i.why) busyByType[i.type] = Math.max(busyByType[i.type] || 0, i.why.busy || 0);
  const busy = Object.values(busyByType).reduce((a, b) => a + b, 0);
  const machines = live.filter((i) => i.workHours > 0);
  const finish = machines.length ? Math.max(...machines.map((i) => i.etaMinutes / 60 + i.workHours)) : (plan.allArrivedMinutes ?? 0) / 60;
  const onTime = live.every((i) => i.meetsDeadline !== false);
  const dl = request?.deadline;
  const dlText = dl ? (dl.id === 'days' || dl.id === 'hours' ? `${dl.value} ${lbl(meta, 'deadline', dl.id, lang).replace('{n}', '').trim()}` : lbl(meta, 'deadline', dl.id, lang)) : '—';
  const cell = 'rounded-2xl bg-white p-3 ring-1 ring-paper-200';
  return (
    <div className="grid grid-cols-3 gap-2 text-center">
      <div className={cell}>
        <p className="text-[13px] text-mitti-500">{w.deadline}</p>
        <p className="mt-0.5 text-[17px] font-bold text-hara-800">{dlText}</p>
        {dl?.hours && <p className="text-[13px] text-mitti-500">{dl.hours} {w.h}</p>}
      </div>
      <div className={cell}>
        <p className="text-[13px] text-mitti-500">{w.checked}</p>
        <p className="mt-0.5 text-[17px] font-bold text-hara-800">{plan.providersConsidered ?? '—'}</p>
        <p className="text-[13px] text-mitti-500">{busy ? `${busy} ${w.busy}` : w.free}</p>
      </div>
      <div className={`${cell} ${onTime ? '' : 'bg-kumkum-100 ring-kumkum-100'}`}>
        <p className="text-[13px] text-mitti-500">{w.finish}</p>
        <p className={`mt-0.5 text-[17px] font-bold ${onTime ? 'text-hara-800' : 'text-kumkum-600'}`}>{fmtHours(finish, lang, t)}</p>
        <p className={`text-[13px] ${onTime ? 'text-hara-700' : 'text-kumkum-600'}`}>{onTime ? `✓ ${w.inTime}` : `⚠ ${w.late}`}</p>
      </div>
    </div>
  );
}

const WHY = {
  hi: { title: 'क्यों चुना', onTime: 'समय पर पहुंचेंगे', nearest: (km) => `सबसे नज़दीक (${km} km)`, cheapest: (n) => `${n} में सबसे सस्ता`, online: 'ऐप पर अभी उपलब्ध', rating: (r) => `रेटिंग ${r}`, busy: (n) => `${n} और अभी दूसरे किसान के काम पर`, of: (n) => `${n} प्रदाताओं में से` },
  en: { title: 'Why this one', onTime: 'arrives in time', nearest: (km) => `nearest (${km} km)`, cheapest: (n) => `cheapest of ${n}`, online: 'app open now', rating: (r) => `rated ${r}`, busy: (n) => `${n} busy on another farmer's job`, of: (n) => `out of ${n}` },
  bn: { title: 'কেন এটি', onTime: 'সময়মতো পৌঁছাবে', nearest: (km) => `সবচেয়ে কাছে (${km} km)`, cheapest: (n) => `${n}-এর মধ্যে সবচেয়ে সস্তা`, online: 'এখন অ্যাপে আছে', rating: (r) => `রেটিং ${r}`, busy: (n) => `${n} জন অন্য কৃষকের কাজে ব্যস্ত`, of: (n) => `${n} জনের মধ্যে` },
  mr: { title: 'हा का निवडला', onTime: 'वेळेत पोहोचेल', nearest: (km) => `सर्वात जवळ (${km} km)`, cheapest: (n) => `${n} मध्ये सर्वात स्वस्त`, online: 'आता ॲपवर उपलब्ध', rating: (r) => `रेटिंग ${r}`, busy: (n) => `${n} दुसऱ्या शेतकऱ्याच्या कामात`, of: (n) => `${n} पैकी` },
  ta: { title: 'ஏன் இது', onTime: 'நேரத்தில் வரும்', nearest: (km) => `மிக அருகில் (${km} km)`, cheapest: (n) => `${n} இல் மலிவானது`, online: 'இப்போது செயலியில் உள்ளார்', rating: (r) => `மதிப்பீடு ${r}`, busy: (n) => `${n} பேர் வேறு விவசாயி வேலையில்`, of: (n) => `${n} பேரில்` },
  te: { title: 'ఇది ఎందుకు', onTime: 'సమయానికి వస్తారు', nearest: (km) => `అతి దగ్గర (${km} km)`, cheapest: (n) => `${n}లో చౌకైనది`, online: 'ఇప్పుడు యాప్‌లో ఉన్నారు', rating: (r) => `రేటింగ్ ${r}`, busy: (n) => `${n} మంది వేరే రైతు పనిలో`, of: (n) => `${n} మందిలో` },
  kn: { title: 'ಇದೇ ಯಾಕೆ', onTime: 'ಸಮಯಕ್ಕೆ ಬರುತ್ತಾರೆ', nearest: (km) => `ಅತಿ ಹತ್ತಿರ (${km} km)`, cheapest: (n) => `${n} ರಲ್ಲಿ ಅಗ್ಗ`, online: 'ಈಗ ಆ್ಯಪ್‌ನಲ್ಲಿ ಇದ್ದಾರೆ', rating: (r) => `ರೇಟಿಂಗ್ ${r}`, busy: (n) => `${n} ಜನ ಬೇರೆ ರೈತನ ಕೆಲಸದಲ್ಲಿ`, of: (n) => `${n} ಜನರಲ್ಲಿ` },
  gu: { title: 'આ કેમ', onTime: 'સમયસર પહોંચશે', nearest: (km) => `સૌથી નજીક (${km} km)`, cheapest: (n) => `${n} માં સૌથી સસ્તું`, online: 'અત્યારે એપ પર છે', rating: (r) => `રેટિંગ ${r}`, busy: (n) => `${n} બીજા ખેડૂતના કામમાં`, of: (n) => `${n} માંથી` },
  pa: { title: 'ਇਹ ਕਿਉਂ', onTime: 'ਸਮੇਂ ਸਿਰ ਪਹੁੰਚੇਗਾ', nearest: (km) => `ਸਭ ਤੋਂ ਨੇੜੇ (${km} km)`, cheapest: (n) => `${n} ਵਿੱਚੋਂ ਸਭ ਤੋਂ ਸਸਤਾ`, online: 'ਹੁਣ ਐਪ ਉੱਤੇ ਹੈ', rating: (r) => `ਰੇਟਿੰਗ ${r}`, busy: (n) => `${n} ਹੋਰ ਕਿਸਾਨ ਦੇ ਕੰਮ ਵਿੱਚ`, of: (n) => `${n} ਵਿੱਚੋਂ` },
  or: { title: 'ଏହା କାହିଁକି', onTime: 'ସମୟରେ ପହଞ୍ଚିବେ', nearest: (km) => `ସବୁଠୁ ପାଖ (${km} km)`, cheapest: (n) => `${n} ମଧ୍ୟରୁ ଶସ୍ତା`, online: 'ଏବେ ଆପ୍‌ରେ ଅଛନ୍ତି', rating: (r) => `ରେଟିଂ ${r}`, busy: (n) => `${n} ଜଣ ଅନ୍ୟ ଚାଷୀଙ୍କ କାମରେ`, of: (n) => `${n} ଜଣଙ୍କ ମଧ୍ୟରୁ` },
};
/** The ranking's own reasons, in plain words: so the farmer can trust the pick. */
function WhyChosen({ why, km, lang }) {
  const w = WHY[lang] || WHY.hi;
  const r = [];
  if (why.onTime) r.push(w.onTime);
  if (why.nearest) r.push(w.nearest(km));
  if (why.cheapest && why.considered > 1) r.push(w.cheapest(why.considered));
  if (why.online) r.push(w.online);
  if (why.rating) r.push(w.rating(why.rating));
  return (
    <p className="mt-3 rounded-xl bg-paper-100 px-3 py-2 text-[14px] text-mitti-600">
      <span className="font-semibold text-hara-700">{w.title}:</span> {r.join(' · ')}{why.considered > 1 ? ` · ${w.of(why.considered)}` : ''}
      {why.busy > 0 && <span className="block text-[13px] text-mitti-500">{w.busy(why.busy)}</span>}
    </p>
  );
}

export default function RescuePlan({ session, meta, t, lang, send, busy }) {
  const plan = session.plan;
  if (!plan) return null;
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-3xl font-bold text-hara-800">{t.plan}</h2>
        <p className="text-mitti-700">{t.planSub}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-hara-700 p-4 text-paper-50">
          <p className="text-sm opacity-80">{t.total}</p>
          <p className="font-display text-3xl font-bold">{inr(plan.totalCost)}</p>
        </div>
        <div className="rounded-2xl bg-mitti-600 p-4 text-paper-50">
          <p className="text-sm opacity-80">{t.firstArrival}</p>
          <p className="font-display text-3xl font-bold">{plan.firstArrivalMinutes ?? '—'} <span className="text-lg">{t.minutes}</span></p>
        </div>
      </div>

      <Decision plan={plan} request={session.request} meta={meta} lang={lang} t={t} />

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
          <button disabled={busy} onClick={() => send(t.confirmBooking)} className="h-16 flex-[2] rounded-2xl bg-hara-700 px-6 text-xl font-bold text-paper-50 shadow-xl transition hover:bg-hara-600 disabled:opacity-50">
            ✓ {t.confirmBooking}
          </button>
          <button disabled={busy} onClick={() => send(NO_PHRASE[lang] || NO_PHRASE.en)} className="h-16 flex-1 rounded-2xl border-2 border-hara-700 bg-white px-4 text-lg font-bold text-hara-800">
            ✎ {t.changePlan}
          </button>
        </div>
      )}
    </div>
  );
}
