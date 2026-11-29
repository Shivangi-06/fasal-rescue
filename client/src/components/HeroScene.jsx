// Living farm backdrop for the home hero: morning sun, drifting clouds, a khet with
// furrows and swaying wheat, a farmer cutting the crop, another tying sheaves, a woman
// carrying grain across the field and a tractor on the far road. Soft and low-contrast
// so the tagline and the mic stay in front. Decorative only (aria-hidden).

const VP = { x: 720, y: 318 }; // where the furrows meet
const HORIZON = 336;

function Stalk({ x, y, s, d = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="hs-sway" style={{ animationDelay: `${d}s` }}>
        <path d="M0 0 C-1 -12 1 -24 0 -34" stroke="#9db596" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M0 -14 C-7 -18 -10 -22 -11 -27" stroke="#b5c8ae" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {[0, 1, 2, 3].map((k) => (
          <g key={k}>
            <ellipse cx={-2.4} cy={-37 - k * 4.6} rx="2.2" ry="3.4" fill="#e6bf6e" transform={`rotate(-22 -2.4 ${-37 - k * 4.6})`} />
            <ellipse cx={2.4} cy={-38 - k * 4.6} rx="2.2" ry="3.4" fill="#edcb83" transform={`rotate(22 2.4 ${-38 - k * 4.6})`} />
          </g>
        ))}
      </g>
    </g>
  );
}

function Row({ y, s, from, to, gap, d = 0 }) {
  const n = Math.floor((to - from) / gap) + 1;
  return Array.from({ length: n }, (_, i) => <Stalk key={i} x={from + i * gap} y={y} s={s} d={d + (i % 5) * 0.4} />);
}

/** Farmer bent over, cutting wheat with a sickle (faces right). Origin = feet. */
function Harvester({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="8" cy="2" rx="22" ry="3.5" fill="#e8dcbc" />
      {/* legs + dhoti */}
      <path d="M-2 0 L2 -26 M14 0 L8 -26" stroke="#fdfaf3" strokeWidth="8" strokeLinecap="round" />
      <path d="M-2 0 L2 -26 M14 0 L8 -26" stroke="#d8c9a6" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      {/* back arm resting on knee */}
      <path d="M18 -44 L16 -28" stroke="#9c6a48" strokeWidth="4" strokeLinecap="round" />
      {/* bent torso */}
      <path d="M4 -28 Q10 -48 26 -50" stroke="#7f9c79" strokeWidth="15" strokeLinecap="round" fill="none" />
      {/* head + pagdi */}
      <circle cx="35" cy="-50" r="7" fill="#a8714d" />
      <path d="M28 -54 Q35 -63 43 -54 Z" fill="#d9a441" />
      <path d="M28 -54 Q25 -50 27 -46" stroke="#d9a441" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* cutting arm with sickle */}
      <g transform="translate(26 -46)">
        <g className="hs-cut">
          <path d="M0 0 L10 18" stroke="#a8714d" strokeWidth="4" strokeLinecap="round" />
          <path d="M10 18 L14 22" stroke="#8a5a3c" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 22 Q26 20 24 8" stroke="#8c857c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      </g>
      {/* the patch of wheat being cut */}
      <Stalk x={58} y={0} s={0.9} d={0.2} />
      <Stalk x={68} y={1} s={0.8} d={0.6} />
    </g>
  );
}

/** Farmer standing, tying a sheaf; the sheaf bobs as it is lifted. Origin = feet. */
function Binder({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="2" rx="18" ry="3" fill="#e8dcbc" />
      <path d="M-5 0 L-3 -26 M5 0 L3 -26" stroke="#fdfaf3" strokeWidth="8" strokeLinecap="round" />
      <path d="M-5 0 L-3 -26 M5 0 L3 -26" stroke="#d8c9a6" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      <rect x="-9" y="-56" width="18" height="32" rx="8" fill="#e9b8a6" />
      <circle cx="0" cy="-63" r="7" fill="#9c6a48" />
      <path d="M-8 -66 Q0 -75 8 -66 Z" fill="#f6f1e6" stroke="#d8c9a6" strokeWidth="1" />
      {/* arms + sheaf held at the chest */}
      <g className="hs-lift">
        <path d="M-7 -48 L-14 -36 M7 -48 L-2 -34" stroke="#9c6a48" strokeWidth="4" strokeLinecap="round" />
        <g transform="translate(-10 -30) rotate(-12)">
          {[-6, -3, 0, 3, 6].map((dx) => <path key={dx} d={`M${dx * 0.4} 10 L${dx} -18`} stroke="#c9a24f" strokeWidth="2" strokeLinecap="round" />)}
          {[-6, -3, 0, 3, 6].map((dx) => <ellipse key={`h${dx}`} cx={dx} cy={-21} rx="2" ry="4" fill="#e6bf6e" />)}
          <rect x="-5" y="-4" width="10" height="3" rx="1.5" fill="#8a5a3c" />
        </g>
      </g>
      {/* finished sheaves beside */}
      {[26, 38].map((sx) => (
        <g key={sx} transform={`translate(${sx} 0)`}>
          {[-4, -2, 0, 2, 4].map((dx) => <path key={dx} d={`M${dx * 0.5} 0 L${dx} -22`} stroke="#c9a24f" strokeWidth="2" strokeLinecap="round" />)}
          {[-4, -2, 0, 2, 4].map((dx) => <ellipse key={`h${dx}`} cx={dx} cy={-25} rx="1.8" ry="3.6" fill="#e6bf6e" />)}
          <rect x="-4" y="-10" width="8" height="2.5" rx="1.2" fill="#8a5a3c" />
        </g>
      ))}
    </g>
  );
}

/** Woman walking with a basket of grain on her head (faces right). Origin = feet. */
function Walker() {
  return (
    <g className="hs-walk">
      <g transform="translate(0 430)">
        <g className="hs-step">
          <path d="M-3 0 L-1 -14 M5 0 L2 -14" stroke="#9c6a48" strokeWidth="3" strokeLinecap="round" />
          <path d="M-10 -10 Q0 -50 10 -10 Z" fill="#d98a74" />
          <path d="M-3 -44 Q8 -36 9 -14" stroke="#c8553d" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="0" cy="-50" r="6" fill="#9c6a48" />
          <path d="M5 -44 L9 -56" stroke="#9c6a48" strokeWidth="3" strokeLinecap="round" />
          <path d="M-12 -57 H12 L8 -66 H-8 Z" fill="#c9a24f" />
          <ellipse cx="0" cy="-67" rx="9" ry="3.5" fill="#e6bf6e" />
        </g>
      </g>
    </g>
  );
}

function Tractor() {
  return (
    <g className="hs-tractor">
      <g transform={`translate(0 ${HORIZON - 3}) scale(.55)`}>
        <rect x="-2" y="-22" width="26" height="12" rx="3" fill="#7f9c79" />
        <rect x="14" y="-34" width="12" height="14" rx="2" fill="#5e7f63" />
        <rect x="16" y="-32" width="8" height="7" rx="1" fill="#dce8ef" />
        <rect x="2" y="-30" width="3" height="9" rx="1.5" fill="#5f5a54" />
        <circle cx="20" cy="-8" r="9" fill="#5f5a54" />
        <circle cx="0" cy="-5" r="5.5" fill="#5f5a54" />
        <circle className="hs-dust" cx="34" cy="-6" r="4" fill="#eee8df" />
      </g>
    </g>
  );
}

function Cloud({ className, y, s }) {
  return (
    <g className={className}>
      <g transform={`translate(0 ${y}) scale(${s})`} fill="#fff">
        <ellipse cx="0" cy="0" rx="34" ry="14" />
        <ellipse cx="-18" cy="-6" rx="18" ry="13" />
        <ellipse cx="14" cy="-12" rx="20" ry="16" />
      </g>
    </g>
  );
}

export default function HeroScene({ className = '' }) {
  const furrows = [-400, -200, 0, 160, 320, 480, 640, 800, 960, 1120, 1280, 1440, 1640, 1840];
  return (
    <svg viewBox="0 0 1440 600" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="hs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#faf7f2" />
          <stop offset="1" stopColor="#fbf1d9" />
        </linearGradient>
        <radialGradient id="hs-sun" cx="1170" cy="170" r="190" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f9e2a4" stopOpacity=".85" />
          <stop offset="1" stopColor="#f9e2a4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hs-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".78" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="hs-mask"><rect width="1440" height="600" fill="url(#hs-fade)" /></mask>
      </defs>

      <g mask="url(#hs-mask)">
        <rect width="1440" height="600" fill="url(#hs-sky)" />

        {/* sun */}
        <circle cx="1170" cy="170" r="190" fill="url(#hs-sun)" />
        <g className="hs-sunrise">
          <g className="hs-rays">
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} x="1167.5" y="98" width="5" height="18" rx="2.5" fill="#efcf86" transform={`rotate(${i * 30} 1170 170)`} />
            ))}
          </g>
          <circle cx="1170" cy="170" r="44" fill="#f6dc9c" />
          <circle cx="1170" cy="170" r="34" fill="#edc067" />
        </g>

        <Cloud className="hs-cloud" y={120} s={1.1} />
        <Cloud className="hs-cloud c2" y={210} s={0.8} />

        {/* birds */}
        <path className="hs-bird" d="M0 0 q6 -6 12 0 q6 -6 12 0" stroke="#a39b90" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path className="hs-bird b2" d="M0 0 q5 -5 10 0 q5 -5 10 0" stroke="#a39b90" strokeWidth="1.8" fill="none" strokeLinecap="round" />

        {/* hills */}
        <path d="M0 330 C140 270 300 290 430 318 S700 280 860 312 S1190 268 1440 318 V350 H0 Z" fill="#e4ede2" />
        <path d="M0 336 C180 312 360 334 520 330 S860 306 1040 328 S1300 318 1440 334 V360 H0 Z" fill="#d5e3d1" />
        {/* trees on the horizon */}
        {[[150, 322], [262, 326], [1010, 320], [1300, 326]].map(([tx, ty]) => (
          <g key={tx}><rect x={tx - 1.5} y={ty - 2} width="3" height="12" fill="#a99a84" /><circle cx={tx} cy={ty - 10} r="12" fill="#c3d6be" /><circle cx={tx + 8} cy={ty - 4} r="8" fill="#b4cbae" /></g>
        ))}

        {/* the khet */}
        <path d={`M0 ${HORIZON} H1440 V600 H0 Z`} fill="#f6ecd3" />
        {/* field patches in perspective */}
        <path d={`M0 ${HORIZON + 8} L520 ${HORIZON + 4} L360 470 L0 500 Z`} fill="#efe3c2" />
        <path d={`M920 ${HORIZON + 4} L1440 ${HORIZON + 8} L1440 490 L1080 470 Z`} fill="#e7eedf" />
        {furrows.map((fx) => (
          <line key={fx} x1={fx} y1="600" x2={VP.x + (fx - VP.x) * 0.06} y2={HORIZON} stroke="#e8d7aa" strokeWidth="2.5" strokeLinecap="round" />
        ))}
        {/* far road */}
        <path d={`M0 ${HORIZON - 1} H1440`} stroke="#ece2cb" strokeWidth="4" />

        <Tractor />

        {/* crop rows, back to front */}
        <Row y={360} s={0.32} from={40} to={1400} gap={22} />
        <Row y={392} s={0.42} from={20} to={1420} gap={30} d={0.3} />

        {/* people at work */}
        <Binder x={1105} y={440} s={1.05} />
        <Walker />
        <Harvester x={250} y={470} s={1.15} />

        <Row y={520} s={0.6} from={-10} to={1450} gap={46} d={0.6} />
      </g>
    </svg>
  );
}
