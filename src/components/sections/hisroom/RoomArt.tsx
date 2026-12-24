import { memo } from 'react'

const INK = '#0b0a0d'

const TOWERS: [x: number, w: number, top: number][] = [
  [0, 42, 172], [42, 34, 150], [76, 52, 186], [128, 30, 128], [158, 46, 164], [204, 38, 142],
  [242, 56, 180], [298, 32, 116], [330, 48, 158], [378, 36, 176], [414, 66, 148],
]
/** Rooms with someone still awake in them. Fixed, so the street looks the same every night. */
const LIT = TOWERS.flatMap(([x, w, top], t) =>
  Array.from({ length: Math.floor((w - 8) / 10) * 6 }, (_, i) => {
    const cols = Math.floor((w - 8) / 10)
    const y = top + 10 + Math.floor(i / cols) * 13
    return (t * 7 + i * 5 + ((i * i) % 11)) % 9 < 4 && y < 232 ? `M${x + 6 + (i % cols) * 10} ${y}h5v6h-5z` : ''
  }),
).join('')

/** The window: the same rain as upstairs, three floors closer to the road. */
export const HomeWindow = memo(function HomeWindow() {
  return (
    <svg viewBox="0 0 480 330" preserveAspectRatio="xMidYMid slice" className="hr-view" aria-hidden>
      <path d="M0 0H480V330H0Z" fill="var(--hr-sky)" />
      <path d="M0 120H480V330H0Z" fill="var(--hr-sky-2)" />
      <circle cx="372" cy="62" r="31" fill="var(--hr-moon)" />
      <circle cx="362" cy="54" r="5" fill="var(--hr-moon-2)" />
      <circle cx="380" cy="72" r="4" fill="var(--hr-moon-2)" />
      <path d="M-10 86C30 66 70 80 96 70C130 60 158 72 170 88H-10ZM300 112C330 96 380 104 404 94C440 88 470 96 494 106V114Z" fill="var(--hr-cloud)" />
      <path d={TOWERS.map(([x, w, top]) => `M${x} 330V${top}H${x + w}V330Z`).join('')} fill="var(--hr-town)" />
      <path d={LIT} fill="var(--hr-lit)" />
      {/* Across the lane: a parapet, a water tank, an aerial, and two crows on the wires. */}
      <path d="M0 330V246H132V258H300V240H480V330Z" fill="var(--hr-near)" />
      <path d="M34 246V232M74 246V232M28 232H80V198C80 191 68 187 54 187C40 187 28 191 28 198Z" fill="var(--hr-near)" stroke="var(--hr-near)" strokeWidth="4" />
      <path d="M392 240V196M378 204H408M382 213H404" stroke="var(--hr-near)" strokeWidth="4" fill="none" />
      <path d="M0 150C150 188 330 186 480 140M0 160C150 200 330 196 480 150" stroke="var(--hr-near)" strokeWidth="2.200" fill="none" />
      <path d="M196 178C192 168 200 160 209 163L218 159L215 167C218 175 211 181 203 180L190 187ZM232 180C228 171 235 163 243 166L252 163L249 170C251 178 245 183 238 182L226 189Z" fill="var(--hr-near)" />
    </svg>
  )
})

/** A string of warm bulbs, sagging from hook to hook along the ceiling. */
export const Bulbs = memo(function Bulbs() {
  return (
    <svg width="100%" height="84" className="block" aria-hidden>
      <defs>
        <radialGradient id="hr-bulb-glow">
          <stop offset="0" stopColor="#ffc05a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc05a" stopOpacity="0" />
        </radialGradient>
        <pattern id="hr-bulbs" width="248" height="84" patternUnits="userSpaceOnUse">
          <path d="M0 6C60 46 188 46 248 6" fill="none" stroke={INK} strokeWidth="3" />
          {[[34, 26], [92, 38], [156, 38], [214, 26]].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y + 15} r="25" fill="url(#hr-bulb-glow)" className="hr-glow" />
              <path d={`M${x - 4} ${y - 1}h8v8h-8z`} fill="#3a2a20" stroke={INK} strokeWidth="2" />
              <path d={`M${x} ${y + 7}c8 3 9 14 0 18c-9 -4 -8 -15 0 -18Z`} fill="#ffd689" stroke={INK} strokeWidth="2.400" />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="84" fill="url(#hr-bulbs)" />
    </svg>
  )
})

/** My helmet. The visor opens. */
export const Helmet = memo(function Helmet() {
  return (
    <svg viewBox="0 0 156 146" className="block h-auto w-full overflow-visible" aria-hidden>
      <g stroke={INK} strokeWidth="4.500" strokeLinejoin="round">
        <path d="M14 80C12 34 40 8 78 8C116 8 144 34 142 80C141 110 134 128 118 138H38C22 128 15 110 14 80Z" fill="#efe6d2" />
        <path d="M118 138C134 128 141 110 142 80C143 50 131 27 112 16C126 44 128 100 100 138Z" fill="#cfc3a7" stroke="none" />
        <path d="M66 9H90L93 40H63Z" fill="#c4281d" />
        <path d="M26 64C31 49 50 42 78 42C106 42 125 49 130 64C133 82 128 94 120 98H36C28 94 23 82 26 64Z" fill="#0e0c11" />
      </g>
      <g className="hr-eyes" fill="#fff">
        <path d="M46 66C54 64 64 68 69 76C62 81 50 79 46 66Z" />
        <path d="M110 66C102 64 92 68 87 76C94 81 106 79 110 66Z" />
      </g>
      <g className="hr-visor" stroke={INK} strokeWidth="4.500" strokeLinejoin="round">
        <path d="M22 62C28 47 48 40 78 40C108 40 128 47 134 62C137 82 131 95 122 100H34C25 95 19 82 22 62Z" fill="#33495c" />
        <path d="M36 62C44 52 58 48 74 47L58 92H42C36 86 33 74 36 62Z" fill="#7f9cb0" stroke="none" />
        <path d="M84 47L70 92H76L91 47Z" fill="#7f9cb0" stroke="none" />
        <circle cx="24" cy="66" r="6" fill="#8a7a62" />
        <circle cx="132" cy="66" r="6" fill="#8a7a62" />
      </g>
      <path d="M58 116H98M64 125H92" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
})

/** The grey headphones from the board, off his head for once. */
export const Headphones = memo(function Headphones() {
  return (
    <svg viewBox="0 0 140 146" className="block h-auto w-full overflow-visible" aria-hidden>
      <g fill="none" strokeLinecap="round">
        <path d="M26 92C18 36 40 12 70 12C100 12 122 36 114 92" stroke={INK} strokeWidth="19" />
        <path d="M26 92C18 36 40 12 70 12C100 12 122 36 114 92" stroke="#5c6d61" strokeWidth="10.500" />
        <path d="M34 48C42 26 54 17 70 17" stroke="#8fa394" strokeWidth="3.500" />
      </g>
      <g stroke={INK} strokeWidth="4.500" strokeLinejoin="round">
        <rect x="36" y="78" width="17" height="52" rx="8" fill="#26231f" />
        <rect x="87" y="78" width="17" height="52" rx="8" fill="#26231f" />
        <rect x="9" y="72" width="32" height="64" rx="14" fill="#5c6d61" />
        <rect x="99" y="72" width="32" height="64" rx="14" fill="#48574d" />
      </g>
      <path d="M18 86V116" stroke="#8fa394" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
})

/** The keys to the bike, on a hook under the shelf. */
export const Keys = memo(function Keys() {
  return (
    <svg viewBox="0 0 110 120" className="block h-auto w-full overflow-visible" aria-hidden>
      <path d="M30 -2V8C30 16 42 16 42 8" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <circle cx="36" cy="26" r="13" fill="none" stroke={INK} strokeWidth="7" />
      <circle cx="36" cy="26" r="13" fill="none" stroke="#c9ad68" strokeWidth="2.800" />
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <path d="M24 34L40 40L30 66L33 72L26 78L28 84L20 98L12 90Z" fill="#b9c2c4" />
        <path d="M22 32C10 34 6 50 16 56C28 60 42 48 38 40Z" fill="#26231f" />
        <path d="M44 38L52 34L104 72L94 90L42 52Z" fill="#1d1d25" stroke="#8f9dba" />
      </g>
      <text x="0" y="0" transform="translate(53 48) rotate(36)" fontSize="11.500" fontWeight="700" fill="#fff6e6" fontFamily="'JetBrains Mono', ui-monospace, monospace">
        CBR250<tspan fill="#ff4a35">R</tspan>
      </text>
    </svg>
  )
})
