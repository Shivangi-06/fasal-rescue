import { useEffect, useState } from 'react';
import { SAYINGS } from '../i18n.js';

/** Kisan Kaka: a friendly farmer in a pagdi who waves, blinks and shares a saying. */
export function FarmerFigure({ size = 120, turban = ['#d9a441', '#e9c27a'], gamcha = '#84a48a', kurta = '#f4ebdd', moustache = true }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 120 150" aria-hidden="true">
      {/* body: kurta with a sage gamcha */}
      <path d="M30 150 C30 112 42 96 60 96 C78 96 90 112 90 150 Z" fill={kurta} />
      <path d="M44 100 C52 112 54 128 50 150 L40 150 C42 128 40 112 44 100 Z" fill={gamcha} />
      {/* left arm resting */}
      <path d="M36 108 C28 120 28 134 32 146" stroke={kurta} strokeWidth="11" strokeLinecap="round" fill="none" />
      <circle cx="32" cy="146" r="5.5" fill="#c68b59" />
      {/* right arm waving */}
      <g className="farmer-wave" style={{ transformOrigin: '84px 106px' }}>
        <path d="M84 106 C96 98 102 86 104 72" stroke={kurta} strokeWidth="11" strokeLinecap="round" fill="none" />
        <circle cx="104" cy="68" r="6" fill="#c68b59" />
      </g>
      {/* neck + head */}
      <rect x="54" y="80" width="12" height="16" rx="5" fill="#b77a4b" />
      <circle cx="60" cy="64" r="22" fill="#c68b59" />
      {/* ears */}
      <circle cx="38.5" cy="66" r="4" fill="#b77a4b" />
      <circle cx="81.5" cy="66" r="4" fill="#b77a4b" />
      {/* pagdi (turban) */}
      <path d="M36 58 C36 36 84 36 84 58 C84 50 74 44 60 44 C46 44 36 50 36 58 Z" fill={turban[0]} />
      <path d="M34 56 C40 40 80 40 86 56 C82 52 70 49 60 49 C50 49 38 52 34 56 Z" fill={turban[1]} />
      <path d="M78 46 C90 44 94 54 88 62 C86 56 82 52 78 50 Z" fill={turban[0]} />
      {/* face */}
      <g className="farmer-blink" style={{ transformOrigin: '60px 64px' }}>
        <ellipse cx="52" cy="64" rx="2.4" ry="3" fill="#2b2b2b" />
        <ellipse cx="68" cy="64" rx="2.4" ry="3" fill="#2b2b2b" />
      </g>
      <path d="M49 58 q3 -2 6 0 M65 58 q3 -2 6 0" stroke="#2b2b2b" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".6" />
      {/* moustache + smile */}
      {moustache && <path d="M50 74 C55 70 59 72 60 74 C61 72 65 70 70 74 C66 76 62 75 60 74 C58 75 54 76 50 74 Z" fill="#3b2a1e" />}
      <path d="M54 79 q6 5 12 0" stroke="#7a4a2e" strokeWidth="2" strokeLinecap="round" fill="none" />
      {/* cheeks */}
      <circle cx="47" cy="72" r="3.2" fill="#e08b6b" opacity=".35" />
      <circle cx="73" cy="72" r="3.2" fill="#e08b6b" opacity=".35" />
    </svg>
  );
}

/** Meena didi, the Kisan Mitra: saree, bun, a tablet in hand. */
export function MitraFigure({ size = 120 }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 120 150" aria-hidden="true">
      <path d="M30 150 C30 112 42 96 60 96 C78 96 90 112 90 150 Z" fill="#7a6cb8" />
      <path d="M40 100 C60 110 74 126 82 150 L70 150 C64 130 54 116 40 104 Z" fill="#e9c27a" />
      <path d="M36 108 C28 120 28 134 34 144" stroke="#7a6cb8" strokeWidth="11" strokeLinecap="round" fill="none" />
      <circle cx="34" cy="144" r="5.5" fill="#b9805a" />
      <g className="farmer-wave" style={{ transformOrigin: '84px 106px' }}>
        <path d="M84 106 C96 98 102 86 104 72" stroke="#7a6cb8" strokeWidth="11" strokeLinecap="round" fill="none" />
        <circle cx="104" cy="68" r="6" fill="#b9805a" />
      </g>
      <rect x="18" y="122" width="26" height="20" rx="3" fill="#2b2b2b" transform="rotate(-12 31 132)" />
      <rect x="21" y="125" width="20" height="14" rx="2" fill="#bcd3c0" transform="rotate(-12 31 132)" />
      <rect x="54" y="80" width="12" height="16" rx="5" fill="#a86f4b" />
      <circle cx="60" cy="64" r="22" fill="#b9805a" />
      <path d="M38 64 C36 40 84 40 82 64 C80 52 72 46 60 46 C48 46 40 52 38 64 Z" fill="#2b2b2b" />
      <circle cx="60" cy="40" r="9" fill="#2b2b2b" />
      <circle cx="60" cy="58" r="2" fill="#c8553d" />
      <g className="farmer-blink" style={{ transformOrigin: '60px 66px' }}>
        <ellipse cx="52" cy="66" rx="2.3" ry="2.9" fill="#2b2b2b" />
        <ellipse cx="68" cy="66" rx="2.3" ry="2.9" fill="#2b2b2b" />
      </g>
      <path d="M53 77 q7 5 14 0" stroke="#7a3a2e" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="47" cy="73" r="3.2" fill="#e08b6b" opacity=".4" />
      <circle cx="73" cy="73" r="3.2" fill="#e08b6b" opacity=".4" />
      <circle cx="38.5" cy="70" r="2" fill="#d9a441" />
      <circle cx="81.5" cy="70" r="2" fill="#d9a441" />
    </svg>
  );
}

export default function FarmerSays({ lang }) {
  const list = SAYINGS[lang] || SAYINGS.en;
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(0);
    const id = setInterval(() => setI((n) => (n + 1) % list.length), 5500);
    return () => clearInterval(id);
  }, [lang, list.length]);

  return (
    <div className="flex items-end justify-center gap-1">
      <div className="farmer-bob shrink-0">
        <FarmerFigure size={104} />
      </div>
      <div className="relative mb-14 max-w-[15rem] rounded-[22px] rounded-bl-md bg-white px-4 py-3 text-left shadow-sm ring-1 ring-paper-200 sm:max-w-xs">
        <p key={`${lang}-${i}`} className="rise text-[16px] font-medium leading-snug text-mitti-700">{list[i]}</p>
      </div>
    </div>
  );
}
