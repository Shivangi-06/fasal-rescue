/** Fasal Rescue mark: a sound wave whose bars are ears of grain (voice + harvest). */
export default function Mark({ size = 40 }) {
  const bars = [14, 22, 30, 22, 14];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="16" fill="#e4ede2" />
      {bars.map((h, i) => {
        const x = 10 + i * 7;
        const top = 38 - h;
        return (
          <g key={i}>
            <rect x={x - 1.25} y={top + 4} width="2.5" height={h - 4} rx="1.25" fill="#5e7f63" />
            <ellipse cx={x} cy={top + 2} rx="2.6" ry="4" fill="#d9a441" />
          </g>
        );
      })}
    </svg>
  );
}
