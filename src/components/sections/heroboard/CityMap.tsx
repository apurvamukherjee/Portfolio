import { memo, useId } from 'react'
import { HB_H, HB_W } from '../../../data/heroBoard'

/** Small deterministic generator, so the map is the same on every visit and every render. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const COLS = 34
const ROWS = 21
const CW = HB_W / COLS
const CH = HB_H / ROWS

/** The river's middle line, from the top of the sheet to the bottom. */
const RIVER = 'M 300 -30 C 214 110 330 214 250 344 C 186 450 128 520 206 640 C 262 728 226 850 120 1030'

const BLOCKS = (() => {
  const rand = seeded(20260517)
  const made = { paper: '', park: '', warm: '', dark: '' }
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      const r = rand()
      const x = col * CW + 3
      const y = row * CH + 3
      const w = CW - 6 - rand() * 5
      const h = CH - 6 - rand() * 5
      const d = `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}z`
      if (r < 0.05) made.park += d
      else if (r < 0.15) made.warm += d
      else if (r < 0.24) made.dark += d
      else if (r < 0.62) made.paper += d
    }
  return made
})()

/**
 * The sheet under everything: an old street map of Kolkata, more or less. The river, its bridge and
 * the names are where they ought to be; the streets are made up.
 */
export const CityMap = memo(function CityMap() {
  const paper = `map-paper-${useId().replace(/:/g, '')}`
  const name = (x: number, y: number, text: string, size = 19, rot = 0, gap = 7) => (
    <text key={text} x={x} y={y} fontSize={size} letterSpacing={gap} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>
      {text}
    </text>
  )
  return (
    <svg aria-hidden viewBox={`0 0 ${HB_W} ${HB_H}`} preserveAspectRatio="none" className="hb-map absolute inset-0 h-full w-full">
      <defs>
        <filter id={paper} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" result="noise" />
          <feColorMatrix in="noise" type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 0.16" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
          <feBlend in="SourceGraphic" mode="multiply" />
        </filter>
      </defs>
      <g filter={`url(#${paper})`}>
        <rect width={HB_W} height={HB_H} fill="#d8c7a0" />
        <path d={BLOCKS.paper} fill="#cbb78c" opacity="0.8" />
        <path d={BLOCKS.warm} fill="#cfa671" opacity="0.7" />
        <path d={BLOCKS.dark} fill="#b39c70" opacity="0.55" />
        <path d={BLOCKS.park} fill="#a9ad7f" opacity="0.85" />
        {/* The big green in the middle of the city. */}
        <path d="M 352 640 L 470 616 L 508 742 L 470 868 L 372 880 L 330 760 Z" fill="#a3aa79" stroke="#8b9264" strokeWidth="2" />

        {/* The river. */}
        <path d={RIVER} fill="none" stroke="#7d9896" strokeWidth="96" />
        <path d={RIVER} fill="none" stroke="#93adab" strokeWidth="86" />
        <path d={RIVER} fill="none" stroke="#7d9896" strokeOpacity="0.5" strokeWidth="1.6" strokeDasharray="26 18" />

        {/* Avenues. */}
        <g fill="none" strokeLinecap="round">
          {[
            'M 330 330 C 620 300 980 380 1640 250',
            'M 270 620 C 560 560 900 640 1640 560',
            'M 470 -20 C 520 300 470 640 560 1020',
            'M 900 -20 C 860 340 960 660 900 1020',
            'M 1260 -20 C 1330 300 1230 700 1330 1020',
            'M 300 900 C 700 820 1200 900 1640 800',
            'M -20 250 L 250 344',
          ].map((d) => (
            <g key={d}>
              <path d={d} stroke="#a9854b" strokeWidth="9" />
              <path d={d} stroke="#ecd9a8" strokeWidth="6" />
            </g>
          ))}
          <path d="M 380 1020 C 480 700 640 500 1010 420 S 1420 160 1640 90" stroke="#5c5346" strokeWidth="2.4" strokeDasharray="12 7" opacity="0.7" />
        </g>
        {/* The bridge, on the bend. */}
        <g stroke="#5c4a33" fill="none">
          <path d="M 176 372 L 322 326" strokeWidth="9" />
          <path d="M 176 372 L 322 326" stroke="#ecd9a8" strokeWidth="4" />
          <path d="M 206 352 L 214 372 M 284 327 L 292 346" strokeWidth="4" />
        </g>
        <g fill="#5c4a33" fillOpacity="0.62" fontFamily="'JetBrains Mono', ui-monospace, monospace" fontWeight="700">
          {name(30, 326, 'HOWRAH')}
          {name(356, 772, 'MAIDAN', 16, 0, 4)}
          {name(690, 660, 'PARK STREET', 17)}
          {name(1130, 340, 'SALT LAKE')}
          {name(1400, 780, 'NEW TOWN')}
          {name(700, 960, 'BALLYGUNGE', 16)}
          {name(166, 690, 'HOOGHLY', 17, 74, 9)}
          {name(560, 142, 'SHYAMBAZAR', 15)}
        </g>
        {/* Where the sheet was folded, and where something was spilt on it. */}
        <g fill="none">
          <path d="M 400 0 V 1000 M 800 0 V 1000 M 1200 0 V 1000 M 0 500 H 1600" stroke="#7a5f36" strokeOpacity="0.32" strokeWidth="2.4" />
          <path d="M 402.500 0 V 1000 M 802.500 0 V 1000 M 1202.500 0 V 1000 M 0 502.500 H 1600" stroke="#fff6dc" strokeOpacity="0.5" strokeWidth="1.8" />
          <circle cx="1392" cy="236" r="52" stroke="#6b4423" strokeOpacity="0.3" strokeWidth="6" />
          <circle cx="620" cy="900" r="46" stroke="#6b4423" strokeOpacity="0.24" strokeWidth="5" />
          <circle cx="634" cy="892" r="43" stroke="#6b4423" strokeOpacity="0.14" strokeWidth="3" />
        </g>
        <path d="M 1500 0 H 1600 V 130 C 1560 120 1530 80 1500 0 Z M 0 860 C 60 880 90 940 96 1000 H 0 Z" fill="#7a4a1e" fillOpacity="0.18" />
      </g>
    </svg>
  )
})
