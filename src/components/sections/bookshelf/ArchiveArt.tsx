import { memo } from 'react'

/** The archive's furniture, in the board's hand: ink lines, flat colour, one hard shadow. */
const INK = '#0b0a0d'

/** A brass picture lamp over a shelf. The light itself is `.bc-wash`, on the wall behind. */
export const PictureLamp = memo(function PictureLamp() {
  return (
    <svg viewBox="0 0 120 34" className="block h-full w-full overflow-visible">
      <path d="M60 0V12" stroke={INK} strokeWidth="7" />
      <path d="M60 0V12" stroke="#c9a65a" strokeWidth="3" />
      <path d="M12 12H108L114 26H6Z" fill="#b8934a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 12H108L110 17H10Z" fill="#ecd28f" />
      <path className="bc-tube" d="M12 29.500H108" stroke="#fff3cf" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
})

/** The carved top of the bookcase, with the library's name on a brass plate. */
export const Cornice = memo(function Cornice() {
  return (
    <div aria-hidden className="bc-cornice">
      <span className="bc-teeth" />
      <span className="bc-brass">open files</span>
    </div>
  )
})

/** Boxes nobody has unpacked, beside the reader. */
export const Boxes = memo(function Boxes() {
  return (
    <svg aria-hidden viewBox="0 0 360 236" className="ar-boxes">
      <ellipse cx="182" cy="228" rx="170" ry="8" fill="#000" opacity="0.45" />
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round">
        {/* Bottom left. */}
        <path d="M22 132H192V226H22Z" fill="#a9824e" />
        <path d="M150 132H192V226H150Z" fill="#83613a" stroke="none" />
        <path d="M14 118H200V138H14Z" fill="#bb935c" />
        <path d="M150 118H200V138H150Z" fill="#8f6b41" stroke="none" />
        <path d="M22 132H192V226H22ZM14 118H200V138H14Z" fill="none" />
        {/* Bottom right. */}
        <path d="M206 146H346V226H206Z" fill="#8f7250" />
        <path d="M312 146H346V226H312Z" fill="#6d5539" stroke="none" />
        <path d="M200 134H352V152H200Z" fill="#a1825c" />
        <path d="M206 146H346V226H206ZM200 134H352V152H200Z" fill="none" />
        {/* On top, not quite straight. */}
        <g transform="rotate(-3 120 70)">
          <path d="M44 38H196V120H44Z" fill="#b48c56" />
          <path d="M160 38H196V120H160Z" fill="#8a673e" stroke="none" />
          <path d="M36 24H204V44H36Z" fill="#c79e66" />
          <path d="M160 24H204V44H160Z" fill="#987347" stroke="none" />
          <path d="M44 38H196V120H44ZM36 24H204V44H36Z" fill="none" />
        </g>
      </g>
      {/* Handles and labels. */}
      <g fill="#2a1a0f">
        <rect x="86" y="196" width="34" height="11" rx="5.500" />
        <rect x="262" y="200" width="30" height="10" rx="5" />
      </g>
      <g stroke={INK} strokeWidth="2">
        <path d="M58 150H146V184H58Z" fill="#f1e6cd" />
        <path d="M228 162H302V190H228Z" fill="#f1e6cd" />
        <g transform="rotate(-3 120 70)">
          <path d="M70 56H160V100H70Z" fill="#f1e6cd" />
          <path d="M70 56H160V65H70Z" fill="#b3261e" />
        </g>
      </g>
      <g fontFamily="'JetBrains Mono', ui-monospace, monospace" fontWeight="700" fill="#231c14" textAnchor="middle">
        <text x="102" y="164" fontSize="10.500">
          node_modules
        </text>
        <text x="102" y="178" fontSize="9" fontWeight="500">
          lift with your knees
        </text>
        <text x="265" y="180" fontSize="11">
          v0.1 to v0.9
        </text>
        <g transform="rotate(-3 120 70)">
          <text x="115" y="81" fontSize="10.500">
            half an idea
          </text>
          <text x="115" y="94" fontSize="9" fontWeight="500">
            2 AM, do not open
          </text>
        </g>
      </g>
      <path d="M28 124H142M208 140H304" stroke="#f2d8a6" strokeWidth="2.400" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
})

/** Green enamel lamps on long cords. Their light is painted on the wall in CSS. */
export const Pendant = memo(function Pendant() {
  return (
    <svg viewBox="0 0 150 120" className="block h-auto w-full overflow-visible">
      <path d="M75 -300V22" stroke={INK} strokeWidth="4" />
      <path d="M66 20H84V34H66Z" fill="#c9a65a" stroke={INK} strokeWidth="3" />
      <path d="M22 84C24 50 46 34 75 34C104 34 126 50 128 84Z" fill="#2c6b52" stroke={INK} strokeWidth="3.600" strokeLinejoin="round" />
      <path d="M96 38C116 46 127 62 128 84H104C105 64 102 50 96 38Z" fill="#1d4a39" />
      <path d="M22 84C24 50 46 34 75 34C104 34 126 50 128 84Z" fill="none" stroke={INK} strokeWidth="3.600" strokeLinejoin="round" />
      <path d="M34 74C38 56 50 46 64 42" fill="none" stroke="#9ad3b8" strokeWidth="4" strokeLinecap="round" />
      <path d="M18 84H132V92H18Z" fill="#e9e2cd" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path className="ar-bulb" d="M58 92H92C92 106 84 112 75 112C66 112 58 106 58 92Z" fill="#fff1c4" stroke={INK} strokeWidth="2.600" />
    </svg>
  )
})

/** What stands behind the bookcase on wide screens: more stacks, going back into the dark. */
export const ArchiveScene = memo(function ArchiveScene() {
  return (
    <>
      <span className="ar-stack is-left" />
      <span className="ar-stack is-right" />
      <span className="ar-light" />
      <span className="ar-pendant is-a">
        <Pendant />
      </span>
      <span className="ar-pendant is-b">
        <Pendant />
      </span>
      <span className="ar-floor" />
    </>
  )
})
