// The hero: a rangoli drawn around the mic. It draws itself once when the page
// loads; while listening, the rings turn slowly and the lotus breathes.
const C = 150;

function lotusPath(n, r1, r2, spread) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const p = (ang, r) => [C + Math.cos(ang) * r, C + Math.sin(ang) * r].map((v) => v.toFixed(1)).join(' ');
    d += `M ${p(a - spread, r1)} Q ${p(a - spread * 0.6, r2 * 0.92)} ${p(a, r2)} Q ${p(a + spread * 0.6, r2 * 0.92)} ${p(a + spread, r1)} `;
  }
  return d;
}

const DOTS = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  return { x: C + Math.cos(a) * 140, y: C + Math.sin(a) * 140, big: i % 4 === 0 };
});
const PETALS = Array.from({ length: 16 }, (_, i) => (i / 16) * 360);

export default function RangoliMic({ listening, interim, onClick, label, disabled }) {
  return (
    <div className={`rangoli relative mx-auto h-[280px] w-[280px] sm:h-[320px] sm:w-[320px] ${listening ? 'listening' : ''}`}>
      <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <g className="ring-outer">
          {DOTS.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={d.big ? 4.2 : 2.2} fill={d.big ? '#f4a300' : '#1e2a6e'} fillOpacity={d.big ? 1 : 0.35}
              className="petal" style={{ animationDelay: `${0.9 + (i % 8) * 0.04}s` }} />
          ))}
        </g>
        <circle cx={C} cy={C} r="126" fill="none" stroke="#1e2a6e" strokeOpacity=".25" strokeWidth="1.5" className="rangoli-draw" pathLength="400" />
        <g className="ring-inner">
          {PETALS.map((deg, i) => (
            <g key={deg} transform={`rotate(${deg} ${C} ${C})`}>
              <ellipse cx={C} cy={C - 112} rx="6" ry="13" fill={i % 2 ? '#ffc145' : '#f4a300'}
                className="petal" style={{ animationDelay: `${0.6 + i * 0.03}s` }} />
            </g>
          ))}
        </g>
        <g className="bloom">
          <path d={lotusPath(8, 74, 100, 0.32)} fill="#fff1d1" stroke="#f4a300" strokeWidth="2" className="rangoli-draw d2" pathLength="400" />
          <path d={lotusPath(8, 74, 92, 0.2).replace(/M/g, 'M')} fill="none" stroke="#1e2a6e" strokeOpacity=".35" strokeWidth="1.2"
            transform={`rotate(22.5 ${C} ${C})`} className="rangoli-draw d3" pathLength="400" />
        </g>
      </svg>

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={listening}
        className={`absolute left-1/2 top-1/2 grid h-32 w-32 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full shadow-2xl transition active:scale-95 disabled:opacity-50 sm:h-36 sm:w-36 ${
          listening ? 'bg-kumkum-600 text-paper-50 shadow-kumkum-600/30' : 'bg-neel-700 text-genda-400 shadow-neel-900/30 hover:bg-neel-600'
        }`}
      >
        {listening ? (
          <span className="wave scale-150" aria-hidden><span /><span /><span /><span /><span /><span /><span /></span>
        ) : (
          <svg viewBox="0 0 24 24" className="h-14 w-14" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
        )}
      </button>
      {listening && interim && <span className="sr-only" aria-live="polite">{interim}</span>}
    </div>
  );
}
