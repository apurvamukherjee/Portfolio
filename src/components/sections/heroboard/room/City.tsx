import { memo } from 'react'

/**
 * Kolkata from a high window, drawn flat in ink: the cantilever bridge over the river on the left,
 * a white dome and the towers on the right, rooftops with water tanks close by. My own drawing of a
 * skyline, not a tracing of one. Colours come from --c-* so night and day share the same lines.
 *
 * Everything sits on a 1600 × 900 picture cropped from its middle. On a wide screen the board hides
 * the middle (about 300 to 1300), so what matters is drawn outside it.
 */

/** Small deterministic generator, so the lit windows are the same on every visit. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

interface Tower {
  x: number
  w: number
  top: number
}

/** One outline for a whole row of buildings, stepping up and down along the skyline. */
const outline = (towers: Tower[], base: number) => towers.map((t) => `M${t.x} ${base}V${t.top}H${t.x + t.w}V${base}Z`).join('')

/** Lit windows for a row of buildings, as two paths (warm rooms, and the odd cold one). */
function windows(towers: Tower[], base: number, seed: number, lit: number, cell = 9, size = 4) {
  const rand = seeded(seed)
  let warm = ''
  let cold = ''
  for (const t of towers) {
    const cols = Math.floor((t.w - 8) / cell)
    const pad = (t.w - cols * cell + (cell - size)) / 2
    for (let r = 0; t.top + 9 + r * (cell + 2) < base - 6; r++) {
      for (let c = 0; c < cols; c++) {
        const v = rand()
        if (v > lit) continue
        const d = `M${(t.x + pad + c * cell).toFixed(1)} ${t.top + 9 + r * (cell + 2)}h${size}v${size + 1}h${-size}z`
        if (v < lit * 0.16) cold += d
        else warm += d
      }
    }
  }
  return { warm, cold }
}

function row(seed: number, from: number, to: number, min: number, max: number, wMin: number, wMax: number): Tower[] {
  const rand = seeded(seed)
  const out: Tower[] = []
  let x = from
  while (x < to) {
    const w = Math.round(wMin + rand() * (wMax - wMin))
    out.push({ x, w, top: Math.round(max - rand() * (max - min)) })
    x += w + (rand() < 0.35 ? Math.round(rand() * 8) : 0)
  }
  return out
}

const FAR_BASE = 700
const FAR: Tower[] = [
  ...row(11, 330, 1290, 520, 610, 34, 70),
  { x: 1300, w: 34, top: 562 },
  { x: 1452, w: 40, top: 470 },
  { x: 1494, w: 30, top: 520 },
  { x: 1526, w: 46, top: 440 },
  { x: 1574, w: 40, top: 540 },
]
const FAR_LIT = windows(FAR, FAR_BASE, 5, 0.34, 8, 3)

const MID_BASE = 800
const MID: Tower[] = [
  { x: -10, w: 58, top: 618 },
  { x: 50, w: 40, top: 664 },
  { x: 92, w: 64, top: 640 },
  { x: 160, w: 44, top: 676 },
  { x: 208, w: 60, top: 634 },
  { x: 270, w: 52, top: 660 },
  ...row(23, 326, 1290, 620, 680, 40, 86),
  { x: 1296, w: 56, top: 640 },
  { x: 1356, w: 74, top: 672 },
  { x: 1434, w: 50, top: 612 },
  { x: 1488, w: 66, top: 650 },
  { x: 1558, w: 60, top: 600 },
]
const MID_LIT = windows(MID, MID_BASE, 9, 0.42, 11, 5)

/** The bridge: two towers, a deep truss between them and the deck across the river. */
function Bridge() {
  const top = (x: number) => {
    // Cantilever arms rise to each tower and dip in the middle.
    const towers = [96, 232]
    const d = Math.min(...towers.map((t) => Math.abs(x - t)))
    return 520 + Math.min(56, d * 0.98) - (d < 3 ? 8 : 0)
  }
  const deck = 606
  const xs = Array.from({ length: 28 }, (_, i) => 24 + i * 10.4)
  const chord = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${top(x).toFixed(1)}`).join('')
  const web = xs
    .slice(0, -1)
    .map((x, i) => {
      const nx = xs[i + 1]
      return `M${x.toFixed(1)} ${top(x).toFixed(1)}V${deck}${i % 2 ? `M${x.toFixed(1)} ${deck}L${nx.toFixed(1)} ${top(nx).toFixed(1)}` : `M${x.toFixed(1)} ${top(x).toFixed(1)}L${nx.toFixed(1)} ${deck}`}`
    })
    .join('')
  return (
    <g fill="none" stroke="var(--c-bridge)" strokeLinecap="round">
      <path d={web} strokeWidth="1.5" />
      <path d={chord} strokeWidth="4.5" />
      <path d={`M-20 ${deck}H330`} strokeWidth="6" />
      <path d="M-20 612H330" strokeWidth="1.5" opacity="0.7" />
      <path d="M96 508V664M232 508V664M88 664H104M224 664H240" strokeWidth="8" />
      {/* Lamps along the deck. */}
      <path d="M8 600h.1M34 600h.1M60 600h.1M120 600h.1M148 600h.1M176 600h.1M204 600h.1M260 600h.1M288 600h.1" stroke="var(--c-lamp)" strokeWidth="4.4" />
      <path className="hb-beacon" d="M96 502h.1M232 502h.1" stroke="var(--c-beacon)" strokeWidth="5.5" />
    </g>
  )
}

/** A white marble dome with its side domes and the little figure on top. */
function Dome() {
  return (
    <g fill="var(--c-marble)">
      <path d="M1338 640V588H1352V576H1366V640ZM1412 640V576H1426V588H1440V640Z" />
      <path d="M1358 640V560H1420V640Z" />
      <path d="M1366 560C1366 530 1376 516 1389 512C1402 516 1412 530 1412 560Z" />
      <path d="M1386 513V500H1392V513ZM1388 500L1389 488L1390 500Z" />
      <path d="M1338 588C1338 578 1342 573 1345 572C1348 573 1352 578 1352 588ZM1426 588C1426 578 1430 573 1433 572C1436 573 1440 578 1440 588Z" />
      <path d="M1366 640V604H1376V640M1384 640V600H1394V640M1402 640V604H1412V640" fill="var(--c-marble-shade)" />
      <path d="M1374 552C1375 534 1381 522 1387 518" fill="none" stroke="var(--c-marble-shade)" strokeWidth="2" />
      <path d="M1330 640H1448V648H1330Z" />
    </g>
  )
}

/** The city behind the glass, back to front as far as the train line. */
export const CityBack = memo(function CityBack() {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="hb-city-svg" aria-hidden>
      <defs>
        <linearGradient id="hc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--c-sky-0)" />
          <stop offset="0.42" stopColor="var(--c-sky-1)" />
          <stop offset="0.74" stopColor="var(--c-sky-2)" />
          <stop offset="1" stopColor="var(--c-sky-2)" />
        </linearGradient>
        <radialGradient id="hc-moon">
          <stop offset="0.62" stopColor="var(--c-moon)" stopOpacity="0.34" />
          <stop offset="1" stopColor="var(--c-moon)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#hc-sky)" />

      {/* Moon by night, sun by day, low behind the last letter of the sign. */}
      <circle cx="1356" cy="214" r="150" fill="url(#hc-moon)" />
      <circle cx="1356" cy="214" r="74" fill="var(--c-moon)" />
      <g fill="var(--c-moon-spot)">
        <circle cx="1332" cy="196" r="13" />
        <circle cx="1378" cy="238" r="9" />
        <circle cx="1350" cy="250" r="6" />
        <circle cx="1386" cy="190" r="5" />
      </g>
      {/* Flat clouds, cel shaded: a body and a lit lower edge from the street light. */}
      <g fill="var(--c-cloud)">
        <path d="M-20 470C30 440 70 452 96 440C130 414 190 424 206 446C250 436 292 446 306 468C330 466 350 482 340 500H-20Z" />
        <path d="M1262 486C1250 470 1270 454 1292 458C1312 430 1350 436 1372 424C1410 402 1460 414 1476 434C1520 424 1580 436 1630 462V486Z" />
        <path d="M-20 236C40 216 100 222 150 232C196 226 240 236 262 248C270 260 250 262 236 262H-20Z" opacity="0.7" />
        <path d="M1424 318C1410 306 1430 296 1448 300C1480 286 1550 290 1620 306V320Z" opacity="0.8" />
      </g>
      <path d="M-20 500H338M1266 486H1630" stroke="var(--c-cloud-lit)" strokeWidth="3" opacity="0.55" />

      <path d={outline(FAR, FAR_BASE)} fill="var(--c-far)" />
      {/* Setbacks, spires and masts on the far towers. */}
      <path d="M1462 470V452H1482V470ZM1470 452V424H1474V452ZM1540 440V426H1558V440ZM1548 426V396H1551V426ZM1500 520V508H1516V520Z" fill="var(--c-far)" />
      <path d={FAR_LIT.warm} fill="var(--c-lit)" opacity="0.5" />
      <path d={FAR_LIT.cold} fill="var(--c-lit-cold)" opacity="0.5" />
      <circle className="hb-beacon" cx="1549.500" cy="394" r="3" fill="var(--c-beacon)" />

      {/* The river, with the bridge's light lying on it. */}
      <path d="M-20 640H340V760H-20Z" fill="var(--c-river)" />
      <path
        d="M20 652H70M110 660H170M190 650H250M40 672H120M210 670H290M80 684H130M170 690H240"
        stroke="var(--c-lamp)"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.35"
      />
      <Bridge />
      <Dome />

      <path d={outline(MID, MID_BASE)} fill="var(--c-mid)" />
      <path d={MID_LIT.warm} fill="var(--c-lit)" opacity="0.85" />
      <path d={MID_LIT.cold} fill="var(--c-lit-cold)" opacity="0.8" />
    </svg>
  )
})

/** The train that crosses behind the near roofs every so often: a ribbon of lit windows. */
export const Train = memo(function Train() {
  return (
    <svg viewBox="0 0 520 34" className="block h-full w-full" aria-hidden>
      <g>
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${i * 128} 0)`}>
            <path d={i === 3 ? 'M0 4H112C122 6 128 16 128 28H0Z' : 'M0 4H124V28H0Z'} fill="var(--c-train)" />
            <path d="M8 9H26V17H8ZM32 9H50V17H32ZM56 9H74V17H56ZM80 9H98V17H80Z" fill="var(--c-lit)" />
            <path d="M0 21H124" stroke="var(--c-train-band)" strokeWidth="2.4" />
          </g>
        ))}
        <path d="M506 12L516 20H502Z" fill="var(--c-lit)" />
      </g>
    </svg>
  )
})

/**
 * The near roofs, right under the window: parapets, tanks, aerials, a washing line and the
 * scaffold that holds up the APURVA sign.
 */
export const CityNear = memo(function CityNear() {
  const tank = (x: number, y: number, s = 1) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M4 0L8 -22M34 0L30 -22M8 -10H30M6 0L30 -14M32 0L8 -14" stroke="var(--c-near)" strokeWidth="3" fill="none" />
      <path d="M2 -22H36V-50C36 -56 28 -60 19 -60C10 -60 2 -56 2 -50Z" fill="var(--c-near)" />
      <path d="M8 -50V-26" stroke="var(--c-near-lit)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M2 -44H36M2 -32H36" stroke="var(--c-near-line)" strokeWidth="1.4" />
    </g>
  )
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="hb-city-svg" aria-hidden>
      {/* The viaduct the train runs on. */}
      <path d="M-20 712H1620V722H-20Z" fill="var(--c-near)" />
      <path
        d={Array.from({ length: 17 }, (_, i) => `M${i * 100 + 6} 722L${i * 100 + 12} 800H${i * 100 + 28}L${i * 100 + 34} 722Z`).join('')}
        fill="var(--c-near)"
      />
      <path d="M-20 712H1620" stroke="var(--c-near-lit)" strokeWidth="1.6" opacity="0.6" />

      {/* Legs of the scaffold under the sign, in pairs with cross braces. */}
      <g className="hb-scaffold" stroke="var(--c-near)" fill="none" strokeWidth="4.5">
        {[18, 164, 1466, 1590].map((x) => (
          <g key={x}>
            <path d={`M${x - 18} 430V770M${x + 18} 430V770`} />
            <path
              d={`M${x - 18} 470L${x + 18} 530L${x - 18} 590L${x + 18} 650L${x - 18} 710L${x + 18} 770M${x + 18} 470L${x - 18} 530L${x + 18} 590L${x - 18} 650L${x + 18} 710L${x - 18} 770M${x - 18} 530H${x + 18}M${x - 18} 650H${x + 18}`}
              strokeWidth="2"
            />
            <path d={`M${x + 20} 430V770`} stroke="var(--c-sign)" strokeWidth="1.4" opacity="0.5" />
          </g>
        ))}
      </g>

      {/* Roofline. */}
      <path d="M-20 900V742H70V752H132V730H214V748H300V738H1300V750H1388V734H1470V752H1540V740H1620V900Z" fill="var(--c-near)" />
      <path d="M-20 742H70M132 730H214M214 748H300M1300 750H1388M1388 734H1470M1540 740H1620" stroke="var(--c-near-lit)" strokeWidth="2" opacity="0.8" />
      {tank(86, 752, 0.9)}
      {tank(246, 748, 0.78)}
      {tank(1318, 750, 0.86)}
      {tank(1486, 752, 1)}
      {/* Aerials, a dish, and the washing nobody took in. */}
      <g stroke="var(--c-near)" fill="none" strokeWidth="2.6" strokeLinecap="round">
        <path d="M150 730V676M136 684H164M140 692H160M144 700H156" />
        <path d="M1412 734V690M1400 696H1424M1404 703H1420" />
        <path d="M1562 740V706M1562 716L1580 704" />
        <path d="M166 712C190 722 214 722 238 716" strokeWidth="1.4" />
      </g>
      <path d="M176 714L178 734L190 736L190 718ZM198 720L199 742L212 742L212 720ZM220 719L222 734L232 733L231 717Z" fill="var(--c-near)" />
      <path d="M1572 690C1590 690 1600 700 1600 716C1586 714 1574 704 1572 690Z" fill="var(--c-near)" />
    </svg>
  )
})

/** Someone on the roof opposite. The lightning is the only thing that shows them. */
export const RoofFigure = memo(function RoofFigure() {
  return (
    <svg viewBox="0 0 60 112" className="block h-full w-full" aria-hidden>
      <g fill="var(--c-roof-figure)">
        <path d="M19 110L21 68H29L30 110ZM31 110L32 68H40L42 110Z" />
        <path d="M12 38C16 32 24 30 30 30C36 30 44 32 48 38L45 72C36 76 24 76 15 72Z" />
        <path d="M13 38C8 48 8 60 11 70L18 68C15 58 16 48 19 42ZM47 38C52 48 52 60 49 70L42 68C45 58 44 48 41 42Z" />
        <path d="M30 6C20 6 16 14 16 21C16 28 20 33 25 34H35C40 33 44 28 44 21C44 14 40 6 30 6Z" />
        <path d="M12 16H18V27H12ZM42 16H48V27H42Z" />
        <path d="M15 20C14 8 21 3 30 3C39 3 46 8 45 20" fill="none" stroke="var(--c-roof-figure)" strokeWidth="3" />
      </g>
      <path className="hb-roof-eyes" d="M23 21L28 23L23 24ZM37 21L32 23L37 24Z" fill="#fff" />
    </svg>
  )
})
