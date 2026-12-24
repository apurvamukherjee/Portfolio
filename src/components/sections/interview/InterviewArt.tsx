import { memo } from 'react'

const INK = '#0b0a0d'

/** The one-way mirror. Somebody is taking notes behind it. */
export const Mirror = memo(function Mirror() {
  return (
    <svg viewBox="0 0 440 176" className="block h-auto w-full" aria-hidden>
      <path d="M4 4H436V172H4Z" fill="#8a979b" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M18 18H422V158H18Z" className="iv-glass" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {/* Behind the glass: a filing cabinet, a desk lamp, and the best listener in the building. */}
      <g className="iv-behind" stroke={INK} strokeWidth="3.400" strokeLinejoin="round" strokeLinecap="round">
        <path d="M44 156V58H116V156" fill="#4f6b52" />
        <path d="M44 90H116M44 122H116M70 74H90M70 106H90M70 138H90" fill="none" />
        <path d="M20 156V140H420V156Z" fill="#7a4e2e" />
        <path d="M374 140L392 98L360 74" fill="none" strokeWidth="6" />
        <path d="M368 56L386 80L340 100Z" fill="#c33024" />
        <path d="M356 140H394V132H356Z" fill="#c33024" />
        <g className="iv-duck">
          <path d="M268 138C254 138 246 126 250 108C260 116 268 116 274 110C270 92 282 76 302 76C322 76 334 90 332 106C346 98 358 98 364 104C366 124 352 138 332 138Z" fill="#ffcf3a" />
          <path d="M274 110C284 120 300 120 312 110" fill="none" />
          <path d="M296 122C306 114 324 114 334 118C330 130 306 134 296 122Z" fill="#f0b21f" />
          <path d="M276 98L256 95C250 92 252 86 258 87L279 89Z" fill="#f07c1c" />
          <circle cx="293" cy="93" r="3.600" fill={INK} stroke="none" />
        </g>
        <path d="M196 140L206 100L240 106L232 140Z" fill="#f4ead2" />
        <path d="M210 112L232 116M208 120L230 124M206 128L222 131" fill="none" strokeWidth="2.200" />
        <path d="M236 96L222 126" fill="none" stroke="#c33024" strokeWidth="5" />
      </g>
      <path d="M44 158L132 18H176L88 158ZM204 158L292 18H306L218 158Z" fill="#fff" opacity="0.1" />
      <path d="M11 11H429" stroke="#cfd8da" strokeWidth="2.600" strokeLinecap="round" />
      <g fill="#cfd8da" stroke={INK} strokeWidth="2">
        <circle cx="11" cy="88" r="3.600" />
        <circle cx="429" cy="88" r="3.600" />
      </g>
    </svg>
  )
})

/** The lamp over the table: a tin cone on a cord. */
export const TableLamp = memo(function TableLamp() {
  return (
    <svg viewBox="0 0 180 120" className="block h-auto w-full overflow-visible">
      <path d="M90 -500V30" stroke={INK} strokeWidth="4.500" />
      <path d="M80 24H100V40H80Z" fill="#30363a" stroke={INK} strokeWidth="3" />
      <path d="M78 40H102L168 98H12Z" fill="#8f999c" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M102 40L168 98H124L96 40Z" fill="#646e72" />
      <path d="M78 40H102L168 98H12Z" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M72 52L34 86" stroke="#dfe6e7" strokeWidth="4" strokeLinecap="round" />
      <path d="M10 98H170V105H10Z" fill="#e9e2cd" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M66 105H114C114 117 104 122 90 122C76 122 66 117 66 105Z" fill="#fff3cc" stroke={INK} strokeWidth="3" />
    </svg>
  )
})

/** One inked fingerprint for the top of the file. */
export const Fingerprint = memo(function Fingerprint() {
  return (
    <svg viewBox="0 0 74 92" className="block h-auto w-full" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round">
        <path d="M37 44C37 58 35 68 30 78M37 34C43 34 47 39 47 46C47 62 44 74 40 84M37 34C31 34 27 39 27 46C27 56 25 64 20 72" />
        <path d="M17 60C18 54 18 50 18 45C18 33 26 25 37 25C48 25 56 33 56 45C56 58 55 68 51 79" />
        <path d="M10 52C9 32 19 16 37 16C55 16 65 30 65 46C65 56 64 64 62 71" />
        <path d="M11 30C16 16 25 8 38 8C50 8 60 14 66 25M69 34C70 37 71 40 71 44" />
      </g>
    </svg>
  )
})

const CM = [200, 190, 180, 170, 160]

/** Painted height lines and the lamp. */
export const InterviewScene = memo(function InterviewScene() {
  return (
    <>
      <span className="iv-chart">
        {CM.map((cm) => (
          <b key={cm}>{cm}</b>
        ))}
      </span>
      <span className="iv-pend">
        <span className="iv-cone" />
        <span className="iv-tin">
          <TableLamp />
        </span>
      </span>
    </>
  )
})
