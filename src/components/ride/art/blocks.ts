import { fade, INK, mix, SANS, seeded, SLAB, TYPE, type Drawing, type Pen } from '../pen'

/**
 * The street wall of the ride: old Calcutta houses, shops and a cinema, drawn from across a wide road,
 * so a floor is only about 145 high. My own houses, none of them a real one. What is written on them
 * is the names of my projects.
 */

const GLASS = '#f4b45e'
const GLASS_HOT = '#ffe0a0'
const GLASS_COLD = '#9ad3dd'
const GLASS_OFF = '#1a1724'
const IRON = '#15121b'

type Light = 'warm' | 'cold' | 'off' | 'red' | 'pink'
const PANE: Record<Light, [string, string]> = {
  warm: [GLASS, GLASS_HOT],
  cold: ['#6fb1c0', GLASS_COLD],
  off: [GLASS_OFF, '#2b2738'],
  red: ['#b3201b', '#ff5a44'],
  pink: ['#c2457c', '#ff9cc4'],
}

/** A wall with its weather: darker under every ledge, lighter where the lamps reach. */
function wall(p: Pen, x: number, top: number, w: number, colour: string, base = 0) {
  p.box(x, top, w, base - top, colour)
  p.fill(`M${x} ${top}h${w}V${base}h${-w}Z`, p.down(top, base, [0, fade('#0a0713', 0.42)], [0.55, fade('#0a0713', 0.1)], [1, fade('#ffb765', 0.16)]))
  const rand = seeded(Math.round(x * 7 + w * 3 - top))
  let stain = ''
  for (let i = 0; i < w / 60; i++) {
    const at = x + 8 + rand() * (w - 20)
    const from = top + rand() * (base - top) * 0.6
    stain += `M${at.toFixed(0)} ${from.toFixed(0)}l${(3 + rand() * 5).toFixed(0)} ${(30 + rand() * 70).toFixed(0)}l${(3 + rand() * 6).toFixed(0)} ${(-30 - rand() * 60).toFixed(0)}Z`
  }
  p.fill(stain || 'M0 0', '#0a0713', 0.16)
}

function ledge(p: Pen, x: number, y: number, w: number, colour: string, thick = 11) {
  p.box(x - 6, y, w + 12, thick, colour, 3)
  p.fill(`M${x - 6} ${y}h${w + 12}v3h${-w - 12}Z`, '#fff', 0.16)
  p.fill(`M${x} ${y + thick + 3}h${w}v9h${-w}Z`, '#0a0713', 0.32)
}

/** A window with a round or a flat head. */
function pane(p: Pen, x: number, y: number, w: number, h: number, light: Light, round = false) {
  const [edge, heart] = PANE[light]
  const d = round ? `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`
  p.shape(d, edge, 3)
  if (light !== 'off') {
    p.fill(round ? `M${x + 5} ${y + h}V${y + w / 2 + 6}A${w / 2 - 5} ${w / 2 - 5} 0 0 1 ${x + w - 5} ${y + w / 2 + 6}V${y + h}Z` : `M${x + 5} ${y + h}V${y + h * 0.4}h${w - 10}V${y + h}Z`, heart, 0.62)
  } else p.line(`M${x + 6} ${y + h * 0.62}L${x + w * 0.55} ${y + (round ? w * 0.34 : 8)}`, '#4a4560', 3)
  p.line(`M${x + w / 2} ${y}V${y + h}M${x} ${y + h * 0.46}h${w}`, INK, 2.6)
}

/** Louvred shutters either side, the green every old house here has. */
function shutters(p: Pen, x: number, y: number, w: number, h: number, colour: string) {
  for (const at of [x - w * 0.5 - 2, x + w + 2]) {
    p.box(at, y, w * 0.5, h, colour, 2.6)
    let slats = ''
    for (let k = y + 7; k < y + h - 4; k += 7) slats += `M${at + 3} ${k}h${w * 0.5 - 6}`
    p.line(slats, INK, 1.8, 0.65)
  }
}

/** Iron lace along a balcony. */
function balcony(p: Pen, x: number, y: number, w: number, colour = IRON) {
  p.box(x - 5, y, w + 10, 8, '#514355', 2.8)
  let bars = ''
  for (let k = x; k <= x + w; k += 11) bars += `M${k} ${y}v-34`
  let curls = ''
  for (let k = x; k < x + w - 8; k += 22) curls += `M${k} ${y - 14}a5.500 5.500 0 0 1 11 0a5.500 5.500 0 0 0 11 0`
  p.line(bars, colour, 2.4)
  p.line(curls, colour, 2.2)
  p.line(`M${x - 4} ${y - 35}h${w + 8}`, colour, 5)
  p.line(`M${x - 4} ${y - 37}h${w + 8}`, '#7a5a62', 1.6)
}

/** Glass tubes bent into letters. */
function neon(p: Pen, text: string, x: number, y: number, size: number, colour: string, font = SANS, weight = 800, gap = 3) {
  const { c } = p
  c.font = `${weight} ${size}px ${font}`
  const w = c.measureText(text).width + gap * text.length
  p.glow(x, y - size * 0.36, w * 0.72, colour, 0.5, 0.52)
  p.words(text, x, y, mix(colour, '#0b0a0d', 0.45), { size, font, weight, gap, ink: 5 })
  c.save()
  c.shadowColor = colour
  c.shadowBlur = size * 0.35
  p.words(text, x, y, mix(colour, '#ffffff', 0.34), { size, font, weight, gap })
  c.restore()
}

function board(p: Pen, x: number, y: number, w: number, h: number, paint: string, text: string, ink: string, size: number, font = SLAB) {
  p.box(x, y, w, h, paint, 3)
  p.fill(`M${x} ${y}h${w}v4h${-w}Z`, '#fff', 0.2)
  p.words(text, x + w / 2, y + h / 2 + size * 0.35, ink, { size, font, weight: 800, gap: 1.5 })
}

function awning(p: Pen, x: number, y: number, w: number, a: string, b: string) {
  const n = Math.round(w / 26)
  const s = w / n
  p.shape(`M${x + 6} ${y}H${x + w - 6}L${x + w} ${y + 30}H${x}Z`, a, 3)
  for (let i = 0; i < n; i += 2) p.fill(`M${x + 6 + (i * (w - 12)) / n} ${y}h${(w - 12) / n}L${x + (i + 1) * s} ${y + 30}h${-s}Z`, b)
  for (let i = 0; i < n; i++) p.shape(`M${x + i * s} ${y + 30}a${s / 2} ${s / 2} 0 0 0 ${s} 0Z`, i % 2 ? a : b, 2.2)
  p.line(`M${x} ${y + 30}h${w}`, INK, 2.4)
}

/** Down for the night. */
function rolled(p: Pen, x: number, y: number, w: number, colour = '#3a3644') {
  p.box(x, y, w, -y, colour, 3)
  let ribs = ''
  for (let k = y + 9; k < -4; k += 9) ribs += `M${x + 3} ${k}h${w - 6}`
  p.line(ribs, INK, 1.8, 0.5)
  p.box(x + w / 2 - 9, -12, 18, 6, '#6a6675', 2)
}

/** Open late: light, shelves, somebody at the counter. */
function open(p: Pen, x: number, y: number, w: number, heart = GLASS_HOT, edge = GLASS, who = true) {
  p.box(x, y, w, -y, edge, 3.5)
  p.fill(`M${x + 6} ${y + 6}h${w - 12}V0h${12 - w}Z`, heart, 0.7)
  p.line(`M${x + 8} ${y + 34}h${w - 16}M${x + 8} ${y + 58}h${w - 16}`, '#8a4a24', 4)
  const rand = seeded(Math.round(x + w))
  let jars = ''
  for (let k = x + 12; k < x + w - 14; k += 11) for (const row of [y + 34, y + 58]) if (rand() < 0.75) jars += `M${k} ${row - 2}v${-6 - rand() * 11}h7v${20}Z`
  p.fill(jars, '#a4431f', 0.75)
  if (who) {
    const m = x + w * 0.62
    p.fill(`M${m - 15} 0v-52c0 -12 30 -12 30 0V0ZM${m - 9} -72a9 10 0 1 0 18 0a9 10 0 1 0 -18 0Z`, '#2a1520')
  }
  p.box(x + 6, -34, w - 12, 34, '#6a3520', 3)
  p.glow(x + w / 2, y + 40, w * 0.95, GLASS, 0.4)
}

function door(p: Pen, x: number, w: number, h: number, colour: string) {
  p.box(x, -h, w, h, colour, 3.5)
  p.line(`M${x + w / 2} ${-h}V0M${x + 7} ${-h + 10}h${w / 2 - 13}v${h * 0.36}h${13 - w / 2}ZM${x + w / 2 + 6} ${-h + 10}h${w / 2 - 13}v${h * 0.36}h${13 - w / 2}Z`, INK, 2.2)
  p.fill(`M${x + w / 2 + 4} ${-h * 0.42}h6v6h-6Z`, '#e0b85a')
}

const cooler = (p: Pen, x: number, y: number) => {
  p.box(x, y, 34, 24, '#7d7a88', 2.6)
  p.line(`M${x + 6} ${y + 7}h14M${x + 6} ${y + 12}h14M${x + 6} ${y + 17}h14`, INK, 1.8)
}

const pipe = (p: Pen, x: number, top: number) => {
  p.line(`M${x} ${top}V-2`, INK, 9)
  p.line(`M${x} ${top}V-2`, '#5a4a56', 4)
}

function tank(p: Pen, x: number, y: number, s = 1) {
  p.at(x, y, () => {
    p.line('M4 0L9 -20M40 0L35 -20M8 -10H36', INK, 5)
    p.shape('M2 -20H42V-52C42 -62 2 -62 2 -52Z', '#201c2a', 3)
    p.line('M9 -50V-28', '#7a5a62', 3)
  }, s)
}

/** Posters of a man nobody can name. */
function wanted(p: Pen, x: number, y: number, turn = 0) {
  p.at(x, y, () => {
    p.box(0, 0, 34, 46, '#e8d9b6', 2)
    p.words('WANTED', 17, 9, '#3a1a14', { size: 7, font: SLAB, weight: 800 })
    p.fill('M5 12h24v26h-24Z', '#7a1512')
    p.fill('M9 38C9 28 12 26 13 24C11 16 14 13 17 13C20 13 23 16 21 24C22 26 25 28 25 38Z', '#120c10')
    p.fill('M14 20l3 1l-3 1ZM20 20l-3 1l3 1Z', '#fff')
  }, 1, turn)
}

const block = (w: number, h: number, draw: (p: Pen) => void): Drawing => ({ x: -14, y: -h, w: w + 28, h: h + 6, draw })

/** Four floors of brick with a turret: books below, somebody reading above. */
export const redora = block(520, 700, (p) => {
  wall(p, 0, -560, 520, '#6b3a36')
  const rand = seeded(3)
  let bricks = ''
  for (let i = 0; i < 90; i++) bricks += `M${(rand() * 500).toFixed(0)} ${(-20 - rand() * 530).toFixed(0)}h16`
  p.line(bricks, '#8a5048', 4, 0.5)
  for (const [i, y] of [-520, -375, -230].entries()) {
    for (const [k, x] of [46, 156, 266, 376].entries()) {
      const light: Light = [['off', 'warm', 'off', 'warm'], ['warm', 'off', 'cold', 'off'], ['off', 'off', 'warm', 'warm']][i][k] as Light
      pane(p, x + 14, y, 44, 92, light, true)
      shutters(p, x + 14, y + 22, 44, 70, '#2f5a4a')
    }
    balcony(p, 34, y + 100, 200)
    balcony(p, 262, y + 100, 200)
  }
  ledge(p, 0, -560, 520, '#8c6a5e', 14)
  ledge(p, 0, -142, 520, '#8c6a5e')
  // The turret
  p.shape('M440 -560V-622H516V-560Z', '#6b3a36')
  pane(p, 462, -612, 32, 44, 'warm', true)
  p.shape('M430 -622C436 -668 460 -684 478 -696C496 -684 520 -668 526 -622Z', '#3b4a52')
  p.line('M478 -696V-662M456 -660C452 -650 448 -638 446 -626M500 -660C504 -650 508 -638 510 -626', '#5d7078', 3)
  tank(p, 90, -560)
  tank(p, 150, -560, 0.8)
  open(p, 24, -104, 250)
  board(p, 18, -134, 262, 32, '#1f4a40', 'REDORA BOOKS', '#ffe3a6', 24)
  door(p, 304, 66, 104, '#3a2430')
  rolled(p, 392, -104, 108)
  board(p, 386, -134, 120, 30, '#4a2030', 'KIMU & SONS', '#e8c9b0', 13)
  wanted(p, 376, -80, -4)
  pipe(p, 289, -548)
})

/** The picture house. */
export const cinema = block(640, 760, (p) => {
  wall(p, 0, -470, 640, '#3f3a56')
  p.shape('M236 -470V-650H290V-700H350V-650H404V-470Z', '#4d4668')
  p.fill('M236 -650h54v-50h30V-470h-84Z', '#fff', 0.05)
  p.line('M262 -470V-640M378 -470V-640M306 -690V-480M334 -690V-480', '#6b6290', 5)
  p.line('M320 -700V-746', INK, 9)
  p.glow(320, -748, 26, '#ff3b2a')
  p.fill('M314 -752h12v10h-12Z', '#ff7a68')
  // The name down the tower, a letter at a time
  ;[...'NOVELTY'].forEach((ch, i) => neon(p, ch, 320, -634 + i * 25, 24, '#ff4a7a', SANS, 900, 0))
  for (const y of [-430, -300]) for (const x of [36, 128, 452, 544]) pane(p, x, y, 60, 84, (x + y) % 3 ? 'off' : 'pink')
  p.line('M20 -450H216M424 -450H620M20 -330H216M424 -330H620M20 -200H216M424 -200H620', '#6b6290', 6)
  // The marquee
  p.shape('M20 -206H620L600 -122H40Z', '#1a1620')
  p.box(44, -194, 552, 60, '#fff0cf', 3)
  p.words('NOW SHOWING', 320, -174, '#8f1512', { size: 15, font: TYPE, weight: 700, gap: 5 })
  p.words('LAST DISTRICT', 320, -143, '#1a1216', { size: 33, font: SLAB, weight: 800, gap: 2 })
  let bulbs = ''
  for (let x = 32; x < 612; x += 20) bulbs += `M${x} -200h.1M${x + 4} -127h.1`
  p.line(bulbs, '#ffcf6a', 8)
  p.line(bulbs, '#fff6d8', 4)
  p.glow(320, -160, 420, '#ffb24a', 0.55, 0.42)
  // Doors, queue, two posters in frames
  p.box(150, -116, 340, 116, '#f1a64c', 3.5)
  p.fill('M156 -110h328V0h-328Z', '#ffe2a2', 0.65)
  for (let x = 150; x < 490; x += 68) p.box(x, -116, 68, 116, 'rgba(0,0,0,0)', 3)
  p.box(212, -76, 78, 76, '#8f1a1a', 3)
  p.line('M222 -60h58', '#ffd38a', 4)
  p.fill('M236 -36C236 -50 266 -50 266 -36V0H236ZM243 -56a8 9 0 1 0 16 0a8 9 0 1 0 -16 0Z', '#2a1520')
  p.fill('M330 0v-58c0 -14 26 -14 26 0V0ZM334 -76a9 10 0 1 0 18 0a9 10 0 1 0 -18 0ZM366 0v-46c0 -12 22 -12 22 0V0ZM369 -62a8 9 0 1 0 16 0a8 9 0 1 0 -16 0Z', '#2a1520')
  p.box(40, -104, 74, 96, '#123a44', 3.5)
  p.fill('M44 -28L70 -70L92 -46L110 -64V-12H44Z', '#0b1e26')
  p.fill('M56 -88a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z', '#e84a2f')
  p.words('VOIDLINE', 77, -16, '#dff', { size: 12, weight: 900 })
  p.box(526, -104, 74, 96, '#3a1440', 3.5)
  p.line('M534 -40H592M540 -54H586M548 -66H578', '#ff6ad5', 3)
  p.fill('M548 -66a15 15 0 0 1 30 0Z', '#ffd36a')
  p.words('PIXELPANIC', 563, -16, '#ffd6f4', { size: 10, weight: 900 })
  ledge(p, 0, -470, 640, '#5b5380', 12)
})

/** A long verandah, and the tea room under it. */
export const kettle = block(560, 560, (p) => {
  wall(p, 0, -440, 560, '#6f5a43')
  for (const y of [-400, -262]) {
    p.box(18, y - 8, 524, 116, '#2e2230', 3)
    for (const [i, x] of [40, 146, 252, 358, 452].entries()) pane(p, x, y, 62, 92, (['warm', 'off', 'warm', 'cold', 'off'] as Light[])[(i + (y === -400 ? 2 : 0)) % 5])
    for (let x = 18; x <= 542; x += 104.800) {
      p.box(x - 7, y - 8, 14, 116, '#a38a68', 3)
      p.box(x - 11, y - 10, 22, 9, '#b59b77', 2.6)
    }
    balcony(p, 24, y + 108, 512)
  }
  ledge(p, 0, -440, 560, '#a38a68', 14)
  p.shape('M200 -440V-486H224L280 -520L336 -486H360V-440Z', '#7d674d')
  p.words('1911', 280, -458, '#e8d4a6', { size: 24, font: SLAB, weight: 800 })
  ledge(p, 0, -142, 560, '#a38a68')
  open(p, 26, -100, 312)
  awning(p, 18, -132, 328, '#b3261e', '#f0e2c0')
  neon(p, 'KETTLE', 180, -150, 50, '#ffb13d', SLAB, 800, 2)
  // Steam off the sign
  p.line('M322 -186C312 -200 334 -208 322 -226M340 -182C330 -196 352 -206 340 -222', '#ffdca0', 4, 0.8)
  door(p, 366, 58, 100, '#274a48')
  rolled(p, 444, -100, 98, '#463a4a')
  board(p, 438, -132, 110, 30, '#24303f', 'LEARNMO', '#cfe6ff', 17, SANS)
  cooler(p, 470, -186)
})

/** New glass between the old walls: the gym, and it never closes. */
export const zenith = block(420, 780, (p) => {
  wall(p, 0, -700, 420, '#2f3d4c')
  for (let i = 0; i < 6; i++) {
    const y = -676 + i * 92
    p.box(16, y, 388, 68, i % 2 ? '#3f7f92' : '#2a5668', 3)
    for (let k = 0; k < 6; k++) {
      const on = (i * 5 + k * 3) % 4 !== 0
      p.fill(`M${22 + k * 64} ${y + 5}h54v58h-54Z`, on ? '#a5e4ec' : '#1d3a48', on ? 0.85 : 1)
    }
    p.line('M80 0v68M144 0v68M208 0v68M272 0v68M336 0v68'.replace(/0v/g, `${y}v`), INK, 3)
    // Somebody on every other treadmill
    if (i > 2) for (const k of [0, 2, 3, 5]) p.fill(`M${38 + k * 64} ${y + 63}l8 -26l-9 -4l12 -14l12 3l-3 14l8 26h-7l-8 -20l-6 21ZM${50 + k * 64} ${y + 14}a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z`, '#12232c')
  }
  ledge(p, 0, -700, 420, '#46596b', 12)
  p.line('M60 -700V-752M360 -700V-752', INK, 8)
  p.box(36, -772, 348, 56, '#141a22', 4)
  neon(p, 'ZENITH', 210, -728, 48, '#56e08a', SANS, 900, 8)
  p.box(24, -108, 372, 108, '#5fb4c4', 3.5)
  p.fill('M30 -102h360V0h-360Z', '#c5f2f4', 0.7)
  p.fill('M70 0v-54c0 -14 30 -14 30 0V0ZM75 -72a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM286 -4h64v-8h-64Z', '#17303a')
  p.line('M256 -40H330M256 -56V-24M264 -60V-20M322 -60V-20M330 -56V-24', '#17303a', 7)
  p.line('M148 -108V0M210 -108V0M272 -108V0', INK, 3.5)
  p.glow(210, -60, 260, '#7fe6ee', 0.4, 0.6)
})

/** Marble it could not afford. */
export const monopolis = block(560, 560, (p) => {
  wall(p, 0, -430, 560, '#565264')
  p.shape('M-4 -430L280 -528L564 -430Z', '#6b667c')
  p.shape('M70 -442L280 -512L490 -442Z', '#474357', 3)
  p.fill('M258 -462a22 22 0 1 0 44 0a22 22 0 1 0 -44 0Z', '#d9ae4a')
  p.words('M', 280, -453, '#4a3410', { size: 26, font: SLAB, weight: 800 })
  ledge(p, 0, -430, 560, '#7d7890', 16)
  board(p, 60, -404, 440, 46, '#35314a', 'MONOPOLIS BANK', '#f0d48a', 30)
  for (const x of [77, 164, 355, 442]) for (const y of [-330, -210]) pane(p, x, y, 40, 82, y === -330 && x === 164 ? 'warm' : 'off')
  for (const x of [40, 127, 214, 318, 405, 492]) {
    p.box(x, -346, 26, 330, '#8d87a0', 3.5)
    p.line(`M${x + 8} -338V-20M${x + 15} -338V-20`, '#6b667c', 3)
    p.fill(`M${x} -346h6V-16h-6Z`, '#fff', 0.22)
    p.box(x - 8, -356, 42, 12, '#a29cb6', 3)
    p.box(x - 8, -16, 42, 16, '#a29cb6', 3)
  }
  door(p, 247, 64, 124, '#5a4420')
  p.box(249, -178, 60, 30, '#141018', 3)
  p.words('24 H', 279, -156, '#ff5a44', { size: 18, font: TYPE })
  p.glow(279, -163, 50, '#ff3b2a', 0.5)
})

/** The music hall: whatever is played on the keys comes out of the windows. */
export const keystrike = block(500, 640, (p) => {
  wall(p, 0, -500, 500, '#53304a')
  p.shape('M60 -500C70 -580 430 -580 440 -500Z', '#6a3f5e')
  p.shape('M110 -500C124 -554 376 -554 390 -500Z', '#ffb765', 3)
  p.line('M250 -540V-500M196 -536L214 -500M304 -536L286 -500M148 -522L176 -500M352 -522L324 -500', INK, 3)
  for (const [i, x] of [50, 156, 262, 368].entries()) {
    pane(p, x, -452, 78, 118, (['pink', 'warm', 'pink', 'off'] as Light[])[i], true)
    pane(p, x, -290, 78, 92, (['off', 'pink', 'warm', 'pink'] as Light[])[i])
  }
  balcony(p, 34, -186, 432)
  ledge(p, 0, -500, 500, '#8a5a7a', 14)
  neon(p, 'KEYSTRIKE', 250, -140, 54, '#ff5fb2', SANS, 900, 2)
  // Its keyboard, along the front
  p.box(30, -124, 440, 34, '#fbf6ea', 3)
  let keys = ''
  for (let x = 52; x < 468; x += 22) keys += `M${x} -124v34`
  p.line(keys, INK, 2)
  let black = ''
  for (let i = 0; i < 19; i++) if (![2, 6, 9, 13, 16].includes(i)) black += `M${46 + i * 22} -124h12v20h-12Z`
  p.fill(black, INK)
  open(p, 42, -84, 150, '#ffd0e4', '#d4568f')
  door(p, 216, 72, 84, '#2a1a2c')
  open(p, 312, -84, 150, '#ffd0e4', '#d4568f', false)
  p.line('M20 -500V-560M480 -500V-560', INK, 5)
})

/** The market, its clock tower, and all of a weekend's shopping. */
export const market = block(700, 860, (p) => {
  wall(p, 0, -330, 700, '#7a3f34')
  p.shape('M280 -330V-700H420V-330Z', '#7a3f34')
  p.fill('M280 -700h140V-330h-140Z', p.down(-700, -330, [0, fade('#0a0713', 0.4)], [1, fade('#ffb765', 0.1)]))
  p.shape('M268 -700H432L416 -744H284Z', '#93584a')
  p.shape('M288 -744L350 -836L412 -744Z', '#3b4a52')
  p.line('M350 -836V-856', INK, 7)
  p.shape('M302 -640a48 48 0 1 0 96 0a48 48 0 1 0 -96 0Z', '#fff0cf', 5)
  p.glow(350, -640, 120, '#ffd38a', 0.5)
  p.line('M350 -640V-672M350 -640L372 -626', INK, 6)
  p.line('M350 -682v7M350 -605v7M308 -640h7M385 -640h7', INK, 4)
  pane(p, 324, -560, 52, 90, 'warm', true)
  pane(p, 324, -440, 52, 90, 'off', true)
  for (const x of [20, 110, 200, 440, 530, 620]) {
    pane(p, x + 4, -288, 54, 86, x % 4 ? 'warm' : 'off', true)
  }
  p.shape('M-4 -330L110 -392L224 -330Z', '#93584a')
  p.shape('M476 -330L590 -392L704 -330Z', '#93584a')
  p.fill('M94 -350a16 16 0 1 0 32 0a16 16 0 1 0 -32 0ZM574 -350a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z', '#f4b45e')
  ledge(p, 0, -330, 700, '#a86a58', 12)
  ledge(p, 0, -178, 700, '#a86a58', 10)
  board(p, 200, -170, 300, 36, '#f0dcae', 'FITCART MARKET', '#7a1512', 26)
  open(p, 24, -112, 150)
  awning(p, 16, -144, 166, '#2a7a5a', '#f0e2c0')
  open(p, 214, -120, 272, '#fff0c0')
  open(p, 526, -112, 150)
  awning(p, 518, -144, 166, '#c98a1f', '#f0e2c0')
})

/** Narrow, damp, and a tree has moved in. */
export const oldHouse = block(320, 640, (p) => {
  wall(p, 0, -540, 320, '#54604f')
  p.fill('M30 -300L90 -330L140 -290L120 -230L60 -220ZM210 -500L280 -510L290 -440L230 -430ZM180 -170L250 -190L262 -150L200 -140Z', '#7a4f44')
  p.line('M44 -290h22M78 -306h22M66 -262h22M226 -486h20M256 -468h20M200 -166h18', '#93645a', 4)
  for (const [i, y] of [-500, -350, -210].entries()) {
    pane(p, 60, y, 46, i === 2 ? 60 : 86, (['off', 'warm', 'off'] as Light[])[i])
    pane(p, 206, y, 46, i === 2 ? 60 : 86, (['warm', 'off', 'red'] as Light[])[i])
    shutters(p, 60, y, 46, i === 2 ? 60 : 86, '#3b6a70')
    shutters(p, 206, y, 46, i === 2 ? 60 : 86, '#3b6a70')
  }
  balcony(p, 30, -254, 260)
  balcony(p, 30, -404, 260)
  // The washing, and the banyan in the parapet
  p.line('M40 -420C120 -404 200 -404 290 -420', '#cbb', 2)
  p.shape('M70 -412L66 -372H96L94 -410ZM150 -408L148 -360L176 -360L178 -408ZM214 -410L216 -376H244L240 -412Z', '#b8a4b8', 2.4)
  p.line('M250 -540C246 -500 262 -470 254 -430M258 -540C268 -510 276 -490 270 -460', '#2a2a22', 6)
  p.shape('M214 -540C190 -556 200 -586 224 -588C228 -616 272 -622 284 -600C312 -604 326 -574 308 -556C312 -544 300 -538 290 -540Z', '#2f5240', 3)
  p.line('M224 -566C234 -576 246 -576 254 -568M268 -588C280 -592 290 -584 292 -576', '#5a8a62', 4)
  ledge(p, 0, -540, 210, '#74806a', 12)
  rolled(p, 20, -104, 116, '#3c4450')
  door(p, 156, 54, 104, '#6a2a24')
  open(p, 226, -92, 80)
  board(p, 218, -124, 96, 30, '#c9382a', 'PARLEY', '#fff0cf', 19, SANS)
  wanted(p, 34, -86, 3)
  wanted(p, 74, -82, -5)
  pipe(p, 11, -530)
})

/** Money changers, a tailor and a hotel sign with one letter out. */
export const hotel = block(460, 780, (p) => {
  wall(p, 0, -620, 460, '#4c4038')
  for (const y of [-580, -450, -320]) {
    for (const [i, x] of [36, 142, 248, 354].entries()) {
      pane(p, x, y, 62, 78, (['warm', 'off', 'off', 'warm', 'cold', 'off', 'warm'] as Light[])[(i * 3 + y / -10) % 7 | 0])
      if (i % 2) cooler(p, x + 12, y + 82)
    }
    p.line(`M10 ${y + 116}H450`, '#6b5b4e', 6)
  }
  ledge(p, 0, -620, 460, '#75624f', 14)
  p.line('M60 -620V-740M400 -620V-740M60 -700H400M60 -660H400', INK, 6)
  ;[...'HOTEL 25'].forEach((ch, i) => ch !== ' ' && neon(p, ch, 78 + i * 43, -668, 60, i === 2 ? '#5a3a34' : '#ff5a3c', SLAB, 800, 0))
  board(p, 24, -196, 220, 38, '#1f6b52', 'SPENCY', '#eafff0', 28, SANS)
  p.words('money changers', 134, -140, '#cfe6d4', { size: 15, font: TYPE, weight: 600 })
  open(p, 24, -124, 220, '#d8ffe6', '#58b88a')
  rolled(p, 266, -124, 80)
  board(p, 260, -160, 92, 28, '#2a2438', 'KIWAMI', '#ffd6a6', 17)
  door(p, 366, 66, 124, '#4a1a1c')
  p.glow(399, -138, 50, '#ff5a3c', 0.7)
  p.box(384, -146, 30, 12, '#ff7a5c', 2.6)
})

/** Where he comes from: the building this page is, seen from the street. Every floor has its light. */
export const home = block(560, 1160, (p) => {
  wall(p, 0, -1010, 560, '#4b3648')
  const rand = seeded(12)
  let bricks = ''
  for (let i = 0; i < 160; i++) bricks += `M${(rand() * 540).toFixed(0)} ${(-20 - rand() * 980).toFixed(0)}h18`
  p.line(bricks, '#64495e', 4, 0.6)
  const floor = (y: number, lights: Light[]) => {
    lights.forEach((l, i) => pane(p, 44 + i * 124, y, 96, 96, l))
    p.line(`M10 ${y + 116}H550`, '#6b5266', 8)
  }
  // The evidence room: one long window, one bulb, red string from pin to pin
  p.box(30, -980, 500, 132, '#7a4a2c', 4)
  p.fill('M36 -974h488v120h-488Z', '#ffcf86', 0.55)
  p.box(120, -962, 320, 104, '#b98f58', 3)
  const pins = [[150, -940], [214, -902], [280, -946], [338, -890], [410, -934], [386, -872], [246, -868], [160, -880]]
  for (const [i, [x, y]] of pins.entries()) p.box(x - 13, y - 6, 26, 20, i % 3 ? '#efe6d2' : '#e8c56a', 2)
  p.line(pins.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + 'L280 -946L410 -934', '#d6241c', 3)
  p.line('M196 -980V-848M364 -980V-848', INK, 5)
  p.glow(280, -970, 220, '#ffb765', 0.5)
  p.line('M10 -834H550', '#6b5266', 8)
  floor(-806, ['warm', 'warm', 'off', 'warm'])
  floor(-672, ['off', 'cold', 'cold', 'off'])
  floor(-538, ['warm', 'off', 'warm', 'pink'])
  floor(-404, ['warm', 'warm', 'warm', 'off'])
  floor(-270, ['off', 'warm', 'off', 'off'])
  ledge(p, 0, -1010, 560, '#7a5d72', 16)
  tank(p, 90, -1010, 1.4)
  tank(p, 170, -1010, 1.1)
  p.line('M420 -1010V-1120M396 -1100H444M402 -1080H438', INK, 5)
  // Out of the top window and down the front: the string
  p.line('M410 -934C470 -900 476 -820 470 -700C464 -560 486 -420 474 -260C468 -170 480 -80 476 0', INK, 7, 0.6)
  p.line('M410 -934C470 -900 476 -820 470 -700C464 -560 486 -420 474 -260C468 -170 480 -80 476 0', '#e0241c', 3.6)
  door(p, 214, 92, 128, '#6a1f1a')
  p.glow(260, -146, 90, '#ffb765', 0.9)
  p.box(246, -156, 28, 14, '#ffd38a', 3)
  for (const [i, x] of [30, 82, 134].entries()) {
    p.at(x, -112, () => {
      p.box(0, 0, 42, 58, '#f3e8cf', 2.4)
      p.fill('M4 4h34v24h-34Z', ['#b3261e', '#2f5f6a', '#c98a1f'][i])
      p.line('M6 36h28M6 43h30M6 50h20', '#4a3a30', 2.4)
    }, 1, [-3, 2, -1][i])
  }
  rolled(p, 340, -108, 110, '#3d3546')
})
