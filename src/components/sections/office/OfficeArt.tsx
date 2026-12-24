import { memo } from 'react'

const INK = '#0b0a0d'

/** Who is still in there: headphones on, lit by the screen. */
export const LateShift = memo(function LateShift() {
  return (
    <svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMax slice" className="of-late" aria-hidden>
      <path d="M196 60H290V126H196Z" fill="#fff3cf" opacity="0.9" />
      <path d="M190 54H296V132H190ZM234 132H252V150H234Z" fill="none" stroke="#5a3d16" strokeWidth="6" opacity="0.7" />
      <g className="of-nod" fill="#4a3214" opacity="0.82">
        <path d="M84 170C84 132 104 118 126 114C120 108 116 98 117 86C118 66 130 56 146 56C163 56 174 68 174 86C174 98 170 108 164 113C188 118 206 132 208 170Z" />
        <path d="M114 88C112 58 126 44 146 44C166 44 180 58 178 88" fill="none" stroke="#4a3214" strokeWidth="8" />
        <path d="M107 78H121V106H107ZM171 78H185V106H171Z" />
      </g>
      <path d="M0 152H300V170H0Z" fill="#4a3214" opacity="0.82" />
    </svg>
  )
})

/** Something green that somebody waters. */
export const Plant = memo(function Plant() {
  return (
    <svg viewBox="0 0 120 190" className="block h-auto w-full overflow-visible" aria-hidden>
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M58 132C40 104 16 98 6 74C34 72 54 92 60 122Z" fill="#3f7a4d" />
        <path d="M62 132C78 98 104 92 114 66C86 66 64 90 58 122Z" fill="#4f9460" />
        <path d="M58 130C40 90 42 40 60 8C78 40 80 90 62 130Z" fill="#5aa86d" />
        <path d="M60 24V124M20 82C38 88 50 104 58 122M102 74C84 84 72 100 63 120" fill="none" strokeWidth="2.600" />
        <path d="M30 128H90L82 184H38Z" fill="#b4552f" />
        <path d="M24 122H96V138H24Z" fill="#cb6a3e" />
      </g>
    </svg>
  )
})

/** The sign every office should have. */
export const FridaySign = memo(function FridaySign() {
  return (
    <svg viewBox="0 0 220 132" className="block h-auto w-full" aria-hidden>
      <path d="M4 4H216V128H4Z" fill="#f5ecd6" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M4 4H216V38H4Z" fill="#1f7050" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <text x="110" y="28" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff" style={{ fontFamily: 'var(--type)' }} letterSpacing="-0.6">
        days without a
      </text>
      <text x="74" y="78" textAnchor="middle" fontSize="19" fontWeight="700" fill="#1c1610" style={{ fontFamily: 'var(--type)' }} letterSpacing="-0.8">
        Friday
      </text>
      <text x="74" y="101" textAnchor="middle" fontSize="19" fontWeight="700" fill="#1c1610" style={{ fontFamily: 'var(--type)' }} letterSpacing="-0.8">
        deploy
      </text>
      <path d="M140 50H200V116H140Z" fill="#1c1b20" stroke={INK} strokeWidth="4" />
      <text x="170" y="100" textAnchor="middle" fontSize="50" fontWeight="800" fill="#f8efda" style={{ fontFamily: 'var(--slab)' }}>
        6
      </text>
    </svg>
  )
})

/** One wet shoe print, pointing right. */
const SOLE = 'M2 6C2 2 8 0 14 1C22 2 26 4 32 3C40 2 44 5 44 9C44 14 40 16 32 15C26 14 22 16 14 16C6 16 2 12 2 6Z'

/** Wet prints from the first door to the last. He has not gone home yet. */
export const Prints = memo(function Prints() {
  return (
    <svg viewBox="0 0 1000 60" preserveAspectRatio="xMidYMid meet" className="of-prints" aria-hidden>
      {Array.from({ length: 13 }, (_, i) => (
        <path
          key={i}
          d={SOLE}
          transform={`translate(${16 + i * 75} ${i % 2 ? 34 : 6}) rotate(${i % 2 ? 4 : -4})`}
          className="of-print"
          style={{ ['--i' as string]: i }}
        />
      ))}
    </svg>
  )
})
