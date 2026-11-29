/** Small swaying crops that frame the mic: wheat on one side, paddy on the other. */
function Wheat({ x, h, delay }) {
  const top = 100 - h;
  return (
    <g className="crop-sway" style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px 100px` }}>
      <path d={`M${x} 100 Q ${x + 2} ${top + h / 2} ${x} ${top + 8}`} stroke="#9aa86a" strokeWidth="2" fill="none" />
      <path d={`M${x} ${100 - h * 0.4} q 8 -4 11 -14`} stroke="#9aa86a" strokeWidth="1.8" fill="none" />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <ellipse cx={x - 2.4} cy={top + 8 + k * 5.5} rx="2.2" ry="3.6" fill="#d9a441" transform={`rotate(-22 ${x - 2.4} ${top + 8 + k * 5.5})`} />
          <ellipse cx={x + 2.4} cy={top + 8 + k * 5.5} rx="2.2" ry="3.6" fill="#e9c27a" transform={`rotate(22 ${x + 2.4} ${top + 8 + k * 5.5})`} />
        </g>
      ))}
      <ellipse cx={x} cy={top + 4} rx="2" ry="3.8" fill="#d9a441" />
    </g>
  );
}

function Paddy({ x, h, delay }) {
  const top = 100 - h;
  return (
    <g className="crop-sway" style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px 100px` }}>
      <path d={`M${x} 100 Q ${x - 1} ${top + h / 2} ${x + 2} ${top}`} stroke="#5e7f63" strokeWidth="2" fill="none" />
      <path d={`M${x} 100 Q ${x - 10} ${top + h * 0.5} ${x - 16} ${top + h * 0.3}`} stroke="#84a48a" strokeWidth="2" fill="none" />
      <path d={`M${x} 100 Q ${x + 10} ${top + h * 0.55} ${x + 15} ${top + h * 0.35}`} stroke="#84a48a" strokeWidth="2" fill="none" />
      {/* drooping panicle */}
      <path d={`M${x + 2} ${top} q 10 2 12 16`} stroke="#c9b25a" strokeWidth="1.6" fill="none" />
      {[0, 1, 2, 3, 4].map((k) => (
        <ellipse key={k} cx={x + 4 + k * 2.2} cy={top + 2 + k * 3.2} rx="1.8" ry="2.8" fill="#d9c070" />
      ))}
    </g>
  );
}

export default function Crops({ kind = 'wheat', className = '' }) {
  const items = kind === 'wheat'
    ? [{ x: 14, h: 62, d: 0 }, { x: 30, h: 80, d: 0.5 }, { x: 46, h: 56, d: 1 }]
    : [{ x: 18, h: 58, d: 0.3 }, { x: 36, h: 76, d: 0.8 }, { x: 52, h: 52, d: 1.3 }];
  return (
    <svg viewBox="0 0 72 100" className={className} aria-hidden="true">
      {items.map((it) => (kind === 'wheat'
        ? <Wheat key={it.x} x={it.x} h={it.h} delay={it.d} />
        : <Paddy key={it.x} x={it.x} h={it.h} delay={it.d} />))}
    </svg>
  );
}
