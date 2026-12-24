import { memo } from 'react'
import { BODY_SHAPES, HOOD } from '../sections/heroboard/figureShapes'

const INK = '#0b0a0d'

/** An old cage lift, lit from inside, with me in it. My back to you, as ever. At the bottom I have got out. */
export const LiftCab = memo(function LiftCab({ floor, empty }: { floor: string; empty: boolean }) {
  return (
    <svg viewBox="0 0 126 214" className="lf-cab" aria-hidden>
      <defs>
        <linearGradient id="lf-inside" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdf9a" />
          <stop offset="0.55" stopColor="#c98a45" />
          <stop offset="1" stopColor="#5d3a22" />
        </linearGradient>
        <clipPath id="lf-door">
          <path d="M20 58H106V190H20Z" />
        </clipPath>
      </defs>
      {/* The hook the string is tied to, and the roof. */}
      <path d="M63 0V14" stroke="#cf1f1b" strokeWidth="4" />
      <path d="M57 8C50 12 52 20 60 18M69 8C76 12 74 20 66 18" fill="none" stroke="#cf1f1b" strokeWidth="3" strokeLinecap="round" />
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <path d="M50 26V18H76V26" fill="#8a7341" />
        <path d="M12 36L24 26H102L114 36Z" fill="#7a2a20" />
        <path d="M8 36H118V52H8Z" fill="#9a3527" />
        <path d="M8 52H118V196H8Z" fill="#5e2219" />
        <path d="M8 196H118L112 206H14Z" fill="#7a2a20" />
      </g>
      <path d="M14 40H112" stroke="#e88a6a" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <path d="M20 58H106V190H20Z" fill="url(#lf-inside)" stroke={INK} strokeWidth="3" />
      {/* Me, small. */}
      <g clipPath="url(#lf-door)">
        <path d="M20 180H106V190H20Z" fill="#3c2415" />
        <g className="lf-note" data-shown={empty || undefined}>
          <path d="M46 96L88 92L91 128L49 132Z" fill="#efe4cb" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <g fontSize="11.500" fill="#231c14" style={{ fontFamily: 'var(--hand)' }} transform="rotate(-5 68 112)">
            <text x="68" y="110" textAnchor="middle">
              gone
            </text>
            <text x="68" y="123" textAnchor="middle">
              down
            </text>
          </g>
        </g>
        <g className="lf-me" data-gone={empty || undefined}>
          <ellipse cx="63" cy="184" rx="26" ry="3.500" fill="#000" opacity="0.45" />
          <g transform="translate(27.500 71) scale(0.206)" stroke={INK} strokeWidth="9" strokeLinejoin="round">
            {BODY_SHAPES.map((d, i) => (
              <path key={d} d={d} fill={i < 2 ? '#1d2230' : i < 4 ? '#e9e6df' : i % 2 ? '#101015' : '#1b1b22'} />
            ))}
            <path d={HOOD} fill="#1b1b22" />
            <path d="M88 104C84 56 114 26 150 26C186 26 216 56 212 104" fill="none" stroke={INK} strokeWidth="24" />
            <path d="M88 104C84 56 114 26 150 26C186 26 216 56 212 104" fill="none" stroke="#5d6c63" strokeWidth="11" />
            <rect x="70" y="92" width="28" height="48" rx="11" fill="#5d6c63" />
            <rect x="202" y="92" width="28" height="48" rx="11" fill="#46524b" />
            <path d="M78 172C94 158 120 152 150 152C182 152 206 158 222 172" fill="none" stroke="#ffd9a0" strokeWidth="9" strokeLinecap="round" />
          </g>
        </g>
      </g>
      {/* The folding gate, half drawn across. */}
      <g className="lf-gate" stroke="#2a1a12" strokeWidth="2" fill="none">
        <path d="M22 58V190M32 58V190M42 58V190" />
        <path d="M22 62L42 82M42 62L22 82M22 88L42 108M42 88L22 108M22 114L42 134M42 114L22 134M22 140L42 160M42 140L22 160M22 166L42 186M42 166L22 186" strokeWidth="1.5" />
      </g>
      <path d="M104 62V186" stroke="#ffe6b8" strokeWidth="2" opacity="0.7" />
      {/* Which floor. */}
      <rect x="46" y="37.500" width="34" height="17" rx="3" fill="#15100c" stroke={INK} strokeWidth="2" />
      <text x="63" y="50.800" textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="'JetBrains Mono', ui-monospace, monospace" fill="#ffb454">
        {floor}
      </text>
    </svg>
  )
})
