// The home hero: a farm at sunrise, drawn in SVG. Wheat sways, clouds drift,
// a tractor crosses the far field. While the mic listens, the sun glows brighter.
const W = 1200;
const H = 420;

// a row of wheat stalks along the front of the field
const STALKS = Array.from({ length: Math.ceil(W / 16) + 2 }, (_, i) => {
  const x = i * 16 - 8;
  const h = 46 + ((i * 37) % 26); // varied, deterministic heights
  return { x, h, delay: (i % 9) * 0.22 };
});

function Stalk({ x, h, delay }) {
  const base = H;
  const top = base - h;
  return (
    <g className="stalk" style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px ${base}px` }}>
      <path d={`M ${x} ${base} Q ${x + 2} ${top + h * 0.5} ${x} ${top + 10}`} stroke="#6b8f2a" strokeWidth="2.2" fill="none" />
      <path d={`M ${x} ${base - h * 0.35} q 10 -6 14 -18`} stroke="#7fa83a" strokeWidth="2" fill="none" />
      <path d={`M ${x} ${base - h * 0.55} q -9 -5 -12 -15`} stroke="#7fa83a" strokeWidth="2" fill="none" />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <ellipse cx={x - 2.6} cy={top + 8 + k * 6} rx="2.4" ry="4" fill="#e9a825" transform={`rotate(-22 ${x - 2.6} ${top + 8 + k * 6})`} />
          <ellipse cx={x + 2.6} cy={top + 8 + k * 6} rx="2.4" ry="4" fill="#f4c45a" transform={`rotate(22 ${x + 2.6} ${top + 8 + k * 6})`} />
        </g>
      ))}
      <ellipse cx={x} cy={top + 4} rx="2.2" ry="4.2" fill="#e9a825" />
    </g>
  );
}

export default function FieldScene({ listening }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fd6ec" />
          <stop offset="0.65" stopColor="#e3f4fa" />
          <stop offset="1" stopColor="#fdf3dc" />
        </linearGradient>
        <radialGradient id="glow">
          <stop offset="0" stopColor="#f4c45a" stopOpacity=".55" />
          <stop offset="1" stopColor="#f4c45a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#sky)" />

      {/* sun */}
      <circle cx="770" cy="236" r="110" fill="url(#glow)" className={listening ? 'sun-glow listening' : 'sun-glow'} />
      <circle cx="770" cy="236" r="42" fill="#f4c45a" />

      {/* clouds */}
      <g className="cloud" style={{ animationDuration: '70s' }}>
        <ellipse cx="420" cy="96" rx="60" ry="18" fill="#fff" opacity=".9" />
        <ellipse cx="460" cy="84" rx="38" ry="20" fill="#fff" opacity=".9" />
      </g>
      <g className="cloud" style={{ animationDuration: '95s', animationDelay: '-40s' }}>
        <ellipse cx="640" cy="60" rx="52" ry="14" fill="#fff" opacity=".8" />
        <ellipse cx="672" cy="50" rx="30" ry="15" fill="#fff" opacity=".8" />
      </g>

      {/* far hills and fields */}
      <path d={`M0 250 Q 180 200 360 236 T 720 226 T 1200 232 V ${H} H 0 Z`} fill="#b9dcae" />
      <path d={`M0 290 Q 240 250 520 278 T 1200 270 V ${H} H 0 Z`} fill="#8cc47a" />

      {/* tractor on the far field */}
      <g className="tractor">
        <g transform="translate(0 252)">
          <rect x="8" y="6" width="30" height="14" rx="3" fill="#d64545" />
          <rect x="26" y="-6" width="14" height="14" rx="2" fill="#d64545" />
          <rect x="29" y="-3" width="8" height="7" rx="1" fill="#e3f4fa" />
          <circle cx="16" cy="22" r="7" fill="#3b2a1e" />
          <circle cx="16" cy="22" r="3" fill="#e9a825" />
          <circle cx="36" cy="24" r="5" fill="#3b2a1e" />
          <rect x="12" y="-2" width="3" height="9" fill="#5c4433" />
        </g>
      </g>

      {/* near field with furrows */}
      <path d={`M0 330 Q 300 304 600 318 T 1200 312 V ${H} H 0 Z`} fill="#5ea84a" />
      {[0, 1, 2].map((k) => (
        <path key={k} d={`M0 ${350 + k * 18} Q 300 ${326 + k * 18} 600 ${340 + k * 18} T 1200 ${334 + k * 18}`} stroke="#4d943c" strokeWidth="3" fill="none" opacity=".6" />
      ))}

      {STALKS.map((s) => <Stalk key={s.x} {...s} />)}
    </svg>
  );
}
