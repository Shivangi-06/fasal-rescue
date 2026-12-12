// Live rescue map — a Swiggy/Zomato-style "on the way" view.
// Drawn as SVG (no map tiles, no API key, works offline). Each booked provider
// starts from its village and travels along a road curve to the farmer's field.
// Positions are animated client-side from the booking's startedAt / ETA, using the
// same demo clock as the server (1 second = 1 minute, travel capped at 90 s).
import { useEffect, useMemo, useState } from 'react';
import { ICONS } from '../i18n.js';

const SEC_PER_MIN = 1;
const MAX_TRAVEL = 90;
const W = 360;
const H = 250;
const FARM = { x: 180, y: 138 };
// where arrived vehicles park around the field (kept clear of the farm label below it)
const PARK = [[-40, -14], [40, -14], [0, -40], [-62, 14], [62, 14], [-30, -48], [30, -48]];

const MAP_UI = {
  en: { live: 'Live', farm: 'Your farm', arriving: (n) => `Arriving in ${n} min`, reached: 'Reached your farm', preparing: 'Getting ready', allHere: 'Everyone has reached your farm', min: 'min', onWay: 'on the way' },
  hi: { live: 'लाइव', farm: 'आपका खेत', arriving: (n) => `${n} मिनट में पहुंचेंगे`, reached: 'खेत पर पहुंच गए', preparing: 'तैयार हो रहे हैं', allHere: 'सब आपके खेत पर पहुंच गए', min: 'मिनट', onWay: 'रास्ते में' },
  mr: { live: 'लाइव्ह', farm: 'तुमचे शेत', arriving: (n) => `${n} मिनिटांत पोहोचतील`, reached: 'शेतावर पोहोचले', preparing: 'तयारी सुरू', allHere: 'सर्वजण तुमच्या शेतावर पोहोचले', min: 'मि', onWay: 'वाटेत' },
  bn: { live: 'লাইভ', farm: 'আপনার খেত', arriving: (n) => `${n} মিনিটে পৌঁছাবে`, reached: 'খেতে পৌঁছেছে', preparing: 'প্রস্তুত হচ্ছে', allHere: 'সবাই আপনার খেতে পৌঁছেছে', min: 'মি', onWay: 'পথে' },
  ta: { live: 'நேரலை', farm: 'உங்கள் வயல்', arriving: (n) => `${n} நிமிடத்தில் வரும்`, reached: 'வயலை அடைந்தது', preparing: 'தயாராகிறது', allHere: 'அனைவரும் உங்கள் வயலை அடைந்தனர்', min: 'நிமி', onWay: 'வழியில்' },
  te: { live: 'లైవ్', farm: 'మీ పొలం', arriving: (n) => `${n} నిమిషాల్లో వస్తుంది`, reached: 'పొలానికి చేరింది', preparing: 'సిద్ధమవుతోంది', allHere: 'అందరూ మీ పొలానికి చేరారు', min: 'ని', onWay: 'దారిలో' },
  kn: { live: 'ಲೈವ್', farm: 'ನಿಮ್ಮ ಹೊಲ', arriving: (n) => `${n} ನಿಮಿಷದಲ್ಲಿ ಬರುತ್ತದೆ`, reached: 'ಹೊಲ ತಲುಪಿದೆ', preparing: 'ಸಿದ್ಧವಾಗುತ್ತಿದೆ', allHere: 'ಎಲ್ಲರೂ ನಿಮ್ಮ ಹೊಲ ತಲುಪಿದ್ದಾರೆ', min: 'ನಿ', onWay: 'ದಾರಿಯಲ್ಲಿ' },
  gu: { live: 'લાઇવ', farm: 'તમારું ખેતર', arriving: (n) => `${n} મિનિટમાં પહોંચશે`, reached: 'ખેતરે પહોંચ્યા', preparing: 'તૈયારી ચાલુ', allHere: 'બધા તમારા ખેતરે પહોંચી ગયા', min: 'મિ', onWay: 'રસ્તામાં' },
  pa: { live: 'ਲਾਈਵ', farm: 'ਤੁਹਾਡਾ ਖੇਤ', arriving: (n) => `${n} ਮਿੰਟ ਵਿੱਚ ਪਹੁੰਚੇਗਾ`, reached: 'ਖੇਤ ਪਹੁੰਚ ਗਏ', preparing: 'ਤਿਆਰੀ ਹੋ ਰਹੀ ਹੈ', allHere: 'ਸਾਰੇ ਤੁਹਾਡੇ ਖੇਤ ਪਹੁੰਚ ਗਏ', min: 'ਮਿੰ', onWay: 'ਰਾਹ ਵਿੱਚ' },
  or: { live: 'ଲାଇଭ', farm: 'ଆପଣଙ୍କ ଜମି', arriving: (n) => `${n} ମିନିଟରେ ପହଞ୍ଚିବ`, reached: 'ଜମିରେ ପହଞ୍ଚିଲା', preparing: 'ପ୍ରସ୍ତୁତ ହେଉଛି', allHere: 'ସମସ୍ତେ ଆପଣଙ୍କ ଜମିରେ ପହଞ୍ଚିଲେ', min: 'ମି', onWay: 'ବାଟରେ' },
};

function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}

/** Same rules as server/src/dialog.js itemStatus, computed locally so markers glide smoothly. */
export function liveState(item, now = Date.now()) {
  if (['cancelled', 'dropped'].includes(item.status)) return { status: item.status, p: 0 };
  if (item.status === 'arrived') return { status: 'arrived', p: 1 };
  if (item.live && !item.acceptedAt) return { status: 'requested', p: 0 }; // a real provider is deciding
  const s = (now - item.startedAt) / 1000;
  const travel = Math.max(1, Math.min(item.etaMinutes * SEC_PER_MIN, MAX_TRAVEL));
  if (s < 3) return { status: 'requested', p: 0 };
  if (s < 6) return { status: 'accepted', p: 0 };
  if (s < 6 + travel) return { status: 'en_route', p: Math.min(0.99, (s - 6) / travel) };
  return { status: 'arrived', p: 1 };
}

function minutesLeft(item, p) {
  return Math.max(1, Math.ceil(item.etaMinutes * (1 - p)));
}

// quadratic bezier helpers
const qp = (a, c, b, t) => ({
  x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t ** 2 * b.x,
  y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t ** 2 * b.y,
});
/** Sub-curve from t to 1 (de Casteljau), for the remaining part of the route. */
function tail(a, c, b, t) {
  const c2 = { x: (1 - t) * c.x + t * b.x, y: (1 - t) * c.y + t * b.y };
  return { a: qp(a, c, b, t), c: c2, b };
}
const d = (r) => `M${r.a.x.toFixed(1)},${r.a.y.toFixed(1)} Q${r.c.x.toFixed(1)},${r.c.y.toFixed(1)} ${r.b.x.toFixed(1)},${r.b.y.toFixed(1)}`;

function routes(items) {
  const n = items.length || 1;
  const offset = hash(items.map((i) => i.providerId).join()) * Math.PI * 2;
  return items.map((it, i) => {
    const ang = offset + (i / n) * Math.PI * 2 + (hash(it.providerId) - 0.5) * 0.5;
    const r = 70 + Math.min(it.distanceKm || 5, 30) / 30 * 45;
    const a = {
      x: Math.min(W - 26, Math.max(26, FARM.x + Math.cos(ang) * r * 1.35)),
      y: Math.min(H - 26, Math.max(26, FARM.y + Math.sin(ang) * r * 0.85)),
    };
    // bend the road a little, like a real village road
    const mx = (a.x + FARM.x) / 2;
    const my = (a.y + FARM.y) / 2;
    const bend = (hash(it.providerId + 'b') > 0.5 ? 1 : -1) * 0.28;
    const c = { x: mx - (FARM.y - a.y) * bend, y: my + (FARM.x - a.x) * bend };
    return { a, c, b: FARM };
  });
}

function Backdrop() {
  return (
    <g aria-hidden>
      <rect x="-400" y="-40" width={W + 800} height={H + 80} fill="#f3efe6" />
      {/* extra fields beyond the frame, seen on wide screens */}
      {[[-190, 30, 150, 80, '#e4ede2'], [-150, 150, 120, 70, '#fbf1d6'], [400, 40, 130, 70, '#fbf1d6'], [420, 150, 150, 80, '#e4ede2'], [-320, 90, 100, 60, '#f6ddd3'], [560, 80, 110, 60, '#e7e1f2']].map(([x, y, w, h, f], i) => (
        <rect key={`o${i}`} x={x} y={y} width={w} height={h} rx="12" fill={f} />
      ))}
      {/* field patches */}
      {[
        [20, 18, 92, 56, '#e4ede2', -6], [250, 14, 96, 60, '#fbf1d6', 5], [14, 170, 84, 62, '#fbf1d6', 4],
        [262, 176, 86, 58, '#e4ede2', -4], [128, 196, 70, 42, '#f6ddd3', 3], [120, 8, 64, 40, '#e7e1f2', -3],
      ].map(([x, y, w, h, f, r], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="10" fill={f} transform={`rotate(${r} ${x + w / 2} ${y + h / 2})`} />
      ))}
      {/* crop rows in two fields */}
      {[0, 1, 2, 3].map((k) => <line key={k} x1={30} y1={30 + k * 11} x2={100} y2={24 + k * 11} stroke="#cfdccc" strokeWidth="2" strokeLinecap="round" />)}
      {[0, 1, 2, 3].map((k) => <line key={`b${k}`} x1={262} y1={26 + k * 12} x2={336} y2={32 + k * 12} stroke="#f1dfae" strokeWidth="2" strokeLinecap="round" />)}
      {/* river */}
      <path d="M-400,110 C-200,70 -60,104 -10,96 C60,80 90,120 150,108 S260,70 370,92 S600,120 760,96" fill="none" stroke="#dce8ef" strokeWidth="14" strokeLinecap="round" />
      {/* main roads */}
      <path d="M-400,140 L-10,150 C80,140 120,170 180,138 S300,120 370,140 L760,128" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      <path d="M200,-10 C190,60 170,90 180,138 S200,220 196,260" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      {/* trees */}
      {[[118, 70], [232, 172], [60, 128], [300, 100], [90, 222]].map(([x, y], i) => (
        <g key={i}><circle cx={x} cy={y} r="6" fill="#c9d9c4" /><circle cx={x + 5} cy={y + 3} r="4.5" fill="#b8cdb2" /></g>
      ))}
    </g>
  );
}

export default function LiveMap({ items, lang }) {
  const m = MAP_UI[lang] || MAP_UI.en;
  const shown = useMemo(() => items.filter((i) => !['cancelled', 'dropped'].includes(i.status)), [items]);
  const geo = useMemo(() => routes(shown), [shown.map((i) => i.providerId).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [now, setNow] = useState(Date.now());

  const states = shown.map((i) => liveState(i, now));
  const moving = states.some((s) => s.status !== 'arrived');
  useEffect(() => {
    if (!moving) return undefined;
    let raf;
    let last = 0;
    const tick = (t) => {
      if (t - last > 50) { setNow(Date.now()); last = t; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving]);

  if (!shown.length) return null;

  // headline card: the next one to arrive (Swiggy-style)
  const pending = shown
    .map((it, i) => ({ it, s: states[i] }))
    .filter((x) => x.s.status !== 'arrived')
    .sort((x, y) => (x.s.status === 'en_route' ? minutesLeft(x.it, x.s.p) : x.it.etaMinutes + 5) - (y.s.status === 'en_route' ? minutesLeft(y.it, y.s.p) : y.it.etaMinutes + 5));
  const next = pending[0];
  const icon = (it) => (it.type === 'labour' ? '👷' : ICONS[it.type] || '🚚');

  return (
    <section className="overflow-hidden rounded-[28px] border border-paper-200 bg-white shadow-sm" aria-label={m.farm}>
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-hara-100 text-2xl" aria-hidden>{next ? icon(next.it) : '🌾'}</span>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="truncate text-lg font-semibold leading-tight text-mitti-700">
            {next ? (next.s.status === 'en_route' ? m.arriving(minutesLeft(next.it, next.s.p)) : m.preparing) : m.allHere}
          </p>
          {next && <p className="truncate text-sm text-mitti-500">{next.it.name}</p>}
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-kumkum-600/10 px-2.5 py-1 text-xs font-semibold text-kumkum-600">
          <span className="relative flex h-2 w-2"><span className="pulse-ring absolute inset-0 rounded-full bg-kumkum-600" /><span className="relative h-2 w-2 rounded-full bg-kumkum-600" /></span>
          {m.live}
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="block h-[clamp(230px,64vw,300px)] w-full" style={{ overflow: 'hidden' }} role="img" aria-label={`${m.farm}: ${shown.length}`}>
        <Backdrop />

        {/* routes */}
        {shown.map((it, i) => {
          const g = geo[i];
          const s = states[i];
          if (!g) return null;
          const rest = tail(g.a, g.c, g.b, s.p);
          return (
            <g key={`r${it.providerId}`}>
              <path d={d(g)} fill="none" stroke="#d6cfc4" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
              {s.status !== 'arrived' && <path d={d(rest)} fill="none" stroke={it.isBackup ? '#D5A54A' : '#204B35'} strokeWidth="3.5" strokeLinecap="round" />}
              {/* origin dot */}
              <circle cx={g.a.x} cy={g.a.y} r="4" fill="#fff" stroke="#8c857c" strokeWidth="2" />
            </g>
          );
        })}

        {/* farm destination */}
        <g transform={`translate(${FARM.x} ${FARM.y})`}>
          <circle r="22" fill="#204B35" opacity=".18" className="pulse-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          <circle r="15" fill="#204B35" stroke="#fff" strokeWidth="3" />
          <text y="5" textAnchor="middle" fontSize="15">🌾</text>
          <g transform="translate(0 30)">
            <rect x="-34" y="-10" width="68" height="19" rx="9.5" fill="#493D30" />
            <text y="3.5" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="600">{m.farm}</text>
          </g>
        </g>

        {/* vehicles */}
        {shown
          .map((it, i) => ({ it, i, park: shown.slice(0, i).filter((_, k) => states[k].status === 'arrived').length }))
          .sort((x, y) => (states[x.i].status === 'arrived' ? 0 : 1) - (states[y.i].status === 'arrived' ? 0 : 1))
          .map(({ it, i, park }) => {
          const g = geo[i];
          const s = states[i];
          if (!g) return null;
          const arrived = s.status === 'arrived';
          // arrived markers fan out around the field instead of stacking
          const pos = arrived
            ? { x: FARM.x + PARK[park % PARK.length][0], y: FARM.y + PARK[park % PARK.length][1] }
            : qp(g.a, g.c, g.b, s.p);
          const label = arrived ? '✓' : s.status === 'en_route' ? `${minutesLeft(it, s.p)} ${m.min}` : '…';
          const chipW = Math.max(30, label.length * 6.4 + 14);
          return (
            <g key={`v${it.providerId}`} transform={`translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`}>
              {s.status !== 'en_route' && !arrived && <circle r="17" fill={it.isBackup ? '#D5A54A' : '#204B35'} opacity=".25" className="pulse-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />}
              <circle r="14" fill="#fff" stroke={arrived ? '#204B35' : it.isBackup ? '#D5A54A' : '#493D30'} strokeWidth="2" style={{ filter: 'drop-shadow(0 2px 3px rgba(43,43,43,.18))' }} />
              <text y="5" textAnchor="middle" fontSize="14">{icon(it)}</text>
              <g transform="translate(0 -24)">
                <rect x={-chipW / 2} y="-9" width={chipW} height="17" rx="8.5" fill={arrived ? '#204B35' : it.isBackup ? '#D5A54A' : '#493D30'} />
                <text y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">{label}</text>
              </g>
            </g>
          );
        })}
      </svg>

      {/* compact legend: one row per provider */}
      <ul className="divide-y divide-paper-200 border-t border-paper-200">
        {shown.map((it, i) => {
          const s = states[i];
          const arrived = s.status === 'arrived';
          const pct = arrived ? 100 : Math.round(s.p * 100);
          return (
            <li key={`l${it.providerId}`} className="flex items-center gap-3 px-4 py-2.5">
              <span className="text-xl" aria-hidden>{icon(it)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-mitti-700">{it.name}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-200">
                  <div className={`h-full rounded-full ${it.isBackup ? 'bg-genda-500' : 'bg-hara-600'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
              <span className={`shrink-0 text-sm font-semibold ${arrived ? 'text-hara-600' : 'text-mitti-600'}`}>
                {arrived ? `✓ ${m.reached}` : s.status === 'en_route' ? `${minutesLeft(it, s.p)} ${m.min}` : m.preparing}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
