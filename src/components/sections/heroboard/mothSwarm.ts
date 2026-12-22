/**
 * The moths: a hidden scene on the board. A worn paper moth mask is pinned among the cards; wake it
 * and the bulb dies, a swarm of paper moths pours out of the mask, circles the dead bulb, then
 * settles on the wall in the shape of a light bulb. Its filament catches first, the glow spreads
 * through the glass, swells, and the room's real bulb comes back on.
 *
 * Everything here is a pure function of time, so a frame can be drawn for any moment (the page
 * draws them live; the same code renders still frames for review). No DOM, no React.
 */

export interface Pt {
  x: number
  y: number
}

export interface SwarmSetup {
  /** Canvas size in CSS pixels. */
  w: number
  h: number
  /** Where the moths come from: the mask's centre. */
  from: Pt
  /** The bulb they circle. */
  bulb: Pt
  /** Centre and height of the moth bulb on the wall. */
  shape: Pt & { h: number }
  count: number
  reduced: boolean
  seed?: number
}

interface Moth {
  palette: number
  /** Size on the wall, around 1. */
  size: number
  /** Depth in flight: under 1 is further away (smaller, dimmer), over 1 is nearer. */
  depth: number
  flapHz: number
  flapPhase: number
  spawn: number
  rushEnd: number
  c1: Pt
  /** The ring each moth flies round the bulb on. */
  orbitR: number
  orbitA0: number
  orbitW: number
  wobble: number
  land: number
  landEnd: number
  /** When its glow starts: the filament first, the glass after, the base last. */
  glowAt: number
  approach: Pt
  target: Pt
  restAngle: number
  twitchEvery: number
  twitchAt: number
  leave: number
  leaveEnd: number
  exit: Pt
  exitCtl: Pt
  exitDepth: number
}

export interface Swarm {
  setup: SwarmSetup
  moths: Moth[]
  /** Length of the whole scene in ms (at normal speed). */
  duration: number
  /** Screen scale: 1 on a 900 px tall stage. */
  k: number
  /** The bulb's lines in px, drawn faintly behind the moths so the shape reads with few of them. */
  lines: Pt[][]
  /** Centre of the glass, where the swell of light comes from. */
  glass: Pt
}

// ── Timeline, in ms. The calm version (reduced motion) uses its own.
const T = {
  burst: 760,
  burstSpread: 650,
  land: 3300,
  landSpread: 1300,
  glowIn: 5100,
  /** The glow takes this long to spread from the filament to the base. */
  glowSpread: 900,
  glowFull: 6300,
  lightsBack: 7400,
  end: 9100,
}
const CALM = { fadeIn: 500, spread: 700, glowFull: 1600, out: 3900, end: 4700 }

/** How dark the room is (0 lit, 1 black) over the scene: the bulb stutters out, and back on. */
const DARK: [number, number][] = [
  [0, 0], [300, 0], [360, 0.5], [420, 0.08], [540, 0.62], [610, 0.28], [740, 0.8], [860, 0.55], [1060, 0.93],
  [7400, 0.93], [7480, 0.45], [7540, 0.82], [7660, 0.3], [7740, 0.56], [8100, 0],
]
const DARK_CALM: [number, number][] = [[0, 0], [700, 0.85], [3900, 0.85], [4700, 0]]

function mulberry(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function bez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y }
}

function keyed(keys: [number, number][], t: number) {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]
    if (t <= t1) {
      const [t0, v0] = keys[i - 1]
      return lerp(v0, v1, (t - t0) / (t1 - t0 || 1))
    }
  }
  return keys[keys.length - 1][1]
}

/** How dark the room is at time t, 0 to 1. */
export function darkAt(swarm: Swarm, t: number) {
  return keyed(swarm.setup.reduced ? DARK_CALM : DARK, t)
}

type Stroke = [number, number][]

/** An arc of the glass: centre (0, 0.32), radius 0.32, from a0 to a1 degrees, y down. */
function arc(a0: number, a1: number, steps: number): Stroke {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180
    return [0.32 * Math.cos(a), 0.32 - 0.32 * Math.sin(a)] as [number, number]
  })
}

/**
 * A plain household bulb in unit space: x across from -0.32 to 0.32, y down from 0 (top of the
 * glass) to 1 (tip of the base). Each stroke lists the moths' landing line in the order they fill
 * it in: the filament first, then the glass round from the right of the neck, then the base.
 */
const FILAMENT: Stroke = [
  [-0.05, 0.6], [-0.07, 0.42],
  ...Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI - (Math.PI * i) / 8
    return [0.075 * Math.cos(a), 0.42 - 0.075 * Math.sin(a)] as [number, number]
  }),
  [0.07, 0.42], [0.05, 0.6],
]
const GLASS: Stroke = [[0.14, 0.7], ...arc(-50, 230, 36), [-0.14, 0.7]]
const BASE: Stroke[] = [
  [[-0.15, 0.715], [0.15, 0.715]],
  [[-0.145, 0.775], [0.145, 0.775]],
  [[-0.14, 0.835], [0.14, 0.835]],
  [[-0.12, 0.895], [-0.06, 0.955], [0.06, 0.955], [0.12, 0.895]],
]
/** Where the moths land, with a weight on each line's share of them: the filament gets fewer so
 *  it stays a thin wire, and only every other thread of the base takes moths. */
const LANDING: { stroke: Stroke; part: 0 | 1 | 2; weight: number }[] = [
  { stroke: FILAMENT, part: 0, weight: 0.6 },
  { stroke: GLASS, part: 1, weight: 1 },
  { stroke: BASE[0], part: 2, weight: 0.8 },
  { stroke: BASE[2], part: 2, weight: 0.8 },
  { stroke: BASE[3], part: 2, weight: 0.8 },
]
/** Drawn only as the faint line: the threads in between and the sides of the screw base. */
const LINE_ONLY: Stroke[] = [
  BASE[1],
  [[-0.15, 0.715], [-0.12, 0.895]],
  [[0.15, 0.715], [0.12, 0.895]],
]
const FILAMENT_MID: [number, number] = [0, 0.45]

const strokeLen = (s: Stroke) => s.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0)

function toPx(c: Pt & { h: number }, u: [number, number]): Pt {
  return { x: c.x + u[0] * c.h, y: c.y + (u[1] - 0.5) * c.h }
}

/**
 * The bulb sampled into n evenly spaced landing spots, in drawing order, each with a glow rank
 * from 0 (filament, lights first) to 1 (base, lights last).
 */
export function bulbPoints(c: Pt & { h: number }, n: number, rand: () => number): { p: Pt; rank: number }[] {
  const lens = LANDING.map((l) => strokeLen(l.stroke))
  const shares = LANDING.map((l, i) => lens[i] * l.weight)
  const total = shares.reduce((a, b) => a + b, 0)
  const counts = shares.map((l) => Math.max(2, Math.round((n * l) / total)))
  // Give or take the last few so the counts add up to n exactly; the glass gives first.
  let diff = n - counts.reduce((a, b) => a + b, 0)
  for (let i = 1; diff !== 0; i = (i + 1) % counts.length) {
    if (diff > 0) {
      counts[i]++
      diff--
    } else if (counts[i] > 2) {
      counts[i]--
      diff++
    }
  }
  const out: { p: Pt; rank: number }[] = []
  LANDING.forEach(({ stroke: s, part }, si) => {
    const m = counts[si]
    for (let k = 0; k < m; k++) {
      let d = (lens[si] * k) / (m - 1)
      let j = 0
      while (j < s.length - 2) {
        const seg = Math.hypot(s[j + 1][0] - s[j][0], s[j + 1][1] - s[j][1])
        if (d <= seg) break
        d -= seg
        j++
      }
      const seg = Math.hypot(s[j + 1][0] - s[j][0], s[j + 1][1] - s[j][1]) || 1
      const f = Math.min(1, d / seg)
      const ux = lerp(s[j][0], s[j + 1][0], f) + (rand() - 0.5) * 0.018
      const uy = lerp(s[j][1], s[j + 1][1], f) + (rand() - 0.5) * 0.018
      const far = Math.hypot(ux - FILAMENT_MID[0], uy - FILAMENT_MID[1]) / 0.5
      const rank = part === 0 ? 0 : part === 2 ? 1 : 0.2 + 0.7 * clamp01(far)
      out.push({ p: toPx(c, [ux, uy]), rank })
    }
  })
  return out
}

export function planSwarm(setup: SwarmSetup): Swarm {
  const rand = mulberry(setup.seed ?? 7)
  const { w, h, count: n } = setup
  const k = Math.min(1.25, Math.max(0.64, Math.min(w, h * 1.2) / 900))
  const spots = bulbPoints(setup.shape, n, rand)
  const moths: Moth[] = spots.map(({ p: target, rank }, i) => {
    const r = () => rand()
    const spawn = T.burst + (i / n) * T.burstSpread + r() * 90
    const rushEnd = spawn + 1300 + r() * 900
    // First swing: far out across the room, mostly away from the mask.
    const c1 = {
      x: lerp(w * 0.08, w * 0.92, r()),
      y: lerp(h * 0.12, h * 0.82, r()),
    }
    const order = i / n
    const land = T.land + order * T.landSpread + r() * 140
    const landEnd = land + 950 + r() * 420
    const away = Math.atan2(target.y - setup.shape.y, target.x - setup.shape.x) + (r() - 0.5) * 1.6
    const reach = Math.max(w, h) * (0.65 + r() * 0.3)
    const leave = T.lightsBack + 60 + r() * 520
    return {
      palette: Math.floor(r() * 3),
      size: 0.86 + r() * 0.32,
      depth: 0.5 + r() * 0.9,
      flapHz: 8 + r() * 6,
      flapPhase: r(),
      spawn,
      rushEnd,
      c1,
      orbitR: (26 + r() * 120) * k,
      orbitA0: r() * Math.PI * 2,
      orbitW: (r() < 0.7 ? 1 : -1) * (1.7 + r() * 2.3),
      wobble: r() * Math.PI * 2,
      land,
      landEnd,
      glowAt: T.glowIn + rank * T.glowSpread,
      approach: { x: (r() - 0.5) * 120 * k, y: -(40 + r() * 80) * k },
      target,
      restAngle: -Math.PI / 2 + (r() - 0.5) * 0.9,
      twitchEvery: 1300 + r() * 1700,
      twitchAt: r(),
      leave,
      leaveEnd: leave + 950 + r() * 650,
      exit: { x: setup.shape.x + Math.cos(away) * reach, y: setup.shape.y + Math.sin(away) * reach },
      exitCtl: { x: target.x + (r() - 0.5) * 140 * k, y: target.y - (50 + r() * 110) * k },
      exitDepth: r() < 0.5 ? 0.6 : 1.45,
    }
  })
  const lines = [...LANDING.map((l) => l.stroke), ...LINE_ONLY].map((st) => st.map((u) => toPx(setup.shape, u)))
  const glass = toPx(setup.shape, [0, 0.34])
  return { setup, moths, duration: setup.reduced ? CALM.end : T.end, k, lines, glass }
}

/** How strongly the bulb glows as a whole, 0 to 1, and how far into its swell it is. */
function bulbLight(swarm: Swarm, t: number): { line: number; swell: number } {
  if (swarm.setup.reduced) {
    const a = smooth(CALM.fadeIn + 300, CALM.glowFull, t) * (1 - smooth(CALM.out, CALM.end - 100, t))
    return { line: a, swell: a * 0.6 }
  }
  const out = 1 - smooth(T.lightsBack, T.lightsBack + 500, t)
  // A faint trace while they settle, so the shape reads before it lights.
  const trace = 0.16 * smooth(T.land + 800, T.glowIn, t)
  const lit = smooth(T.glowIn, T.glowFull, t)
  const swell = smooth(T.glowFull - 200, T.lightsBack, t)
  return { line: Math.max(trace, lit) * out, swell: swell * out }
}

/** Where a moth circling the bulb is at time t. */
function orbit(s: SwarmSetup, m: Moth, t: number): Pt {
  const a = m.orbitA0 + (m.orbitW * t) / 1000
  const r = m.orbitR * (1 + 0.22 * Math.sin((2.3 * t) / 1000 + m.wobble))
  return {
    x: s.bulb.x + Math.cos(a) * r,
    y: s.bulb.y + m.orbitR * 0.35 + Math.sin(a) * r * 0.55 + Math.sin((3.1 * t) / 1000 + m.wobble) * 6,
  }
}
function orbitTangent(s: SwarmSetup, m: Moth, t: number): Pt {
  const a = orbit(s, m, t)
  const b = orbit(s, m, t + 16)
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }
}

export interface MothPose {
  x: number
  y: number
  angle: number
  /** How far the wings are open: 1 flat open, toward 0 folded up mid-beat. */
  spread: number
  scale: number
  alpha: number
  /** Warm glow round a landed moth, 0 to 1. */
  glow: number
}

function flap(m: Moth, t: number) {
  const ph = (m.flapHz * t) / 1000 + m.flapPhase
  return 0.2 + 0.8 * (0.5 + 0.5 * Math.cos(ph * Math.PI * 2))
}

function position(s: SwarmSetup, m: Moth, t: number): { p: Pt; z: number; landed: number; leaving: number } {
  if (t < m.rushEnd) {
    const u = clamp01((t - m.spawn) / (m.rushEnd - m.spawn))
    const e = 1 - (1 - u) ** 1.7
    const end = orbit(s, m, m.rushEnd)
    const tan = orbitTangent(s, m, m.rushEnd)
    const c2 = { x: end.x - tan.x * m.orbitR * 1.3, y: end.y - tan.y * m.orbitR * 1.3 }
    return { p: bez(s.from, m.c1, c2, end, e), z: lerp(1, m.depth, smooth(0, 0.3, u)), landed: 0, leaving: 0 }
  }
  if (t < m.land) return { p: orbit(s, m, t), z: m.depth, landed: 0, leaving: 0 }
  if (t < m.leave) {
    const u = clamp01((t - m.land) / (m.landEnd - m.land))
    const start = orbit(s, m, m.land)
    const tan = orbitTangent(s, m, m.land)
    const c1 = { x: start.x + tan.x * m.orbitR * 1.4, y: start.y + tan.y * m.orbitR * 1.4 }
    const c2 = { x: m.target.x + m.approach.x, y: m.target.y + m.approach.y }
    const p = bez(start, c1, c2, m.target, easeInOut(u))
    // A small hop just before settling: the flutter of a moth finding its footing.
    if (u > 0.74 && u < 1) p.y -= Math.sin(((u - 0.74) / 0.26) * Math.PI) * 7 * (m.size * 0.8)
    return { p, z: lerp(m.depth, 1, smooth(0, 0.85, u)), landed: smooth(0.72, 1, u), leaving: 0 }
  }
  const u = clamp01((t - m.leave) / (m.leaveEnd - m.leave))
  const p = bez(m.target, m.exitCtl, { x: lerp(m.exitCtl.x, m.exit.x, 0.5), y: lerp(m.exitCtl.y, m.exit.y, 0.5) }, m.exit, u * u)
  return { p, z: lerp(1, m.exitDepth, u), landed: 1 - smooth(0, 0.15, u), leaving: u }
}

/** One moth's pose at time t, or null while it hasn't left the mask yet or has flown off. */
export function poseAt(swarm: Swarm, i: number, t: number): MothPose | null {
  const s = swarm.setup
  const m = swarm.moths[i]
  if (s.reduced) {
    const at = CALM.fadeIn + (i / swarm.moths.length) * CALM.spread
    const a = smooth(at, at + 500, t) * (1 - smooth(CALM.out, CALM.end - 100, t))
    if (a <= 0) return null
    return {
      x: m.target.x, y: m.target.y, angle: m.restAngle, spread: 1, scale: m.size, alpha: a,
      glow: smooth(at + 300 + (m.glowAt - T.glowIn) * 0.5, CALM.glowFull, t) * a,
    }
  }
  if (t < m.spawn || t > m.leaveEnd) return null
  const { p, z, landed, leaving } = position(s, m, t)
  const prev = position(s, m, t - 24).p
  const heading = Math.atan2(p.y - prev.y, p.x - prev.x)
  let angle = heading
  if (landed > 0) {
    // Turn from the heading to the rest pose the shorter way round.
    let d = m.restAngle - heading
    d = Math.atan2(Math.sin(d), Math.cos(d))
    angle = heading + d * landed
  }
  let spread = flap(m, t)
  if (landed > 0) {
    // At rest the wings lie open; now and then one gives a twitch.
    const cyc = ((t / m.twitchEvery + m.twitchAt) % 1) * m.twitchEvery
    const twitch = cyc < 260 ? Math.sin((cyc / 260) * Math.PI * 2) ** 2 : 0
    spread = lerp(spread, 1 - 0.5 * twitch, landed)
  }
  const fadeIn = smooth(m.spawn, m.spawn + 140, t)
  const fadeOut = 1 - smooth(0.55, 1, leaving)
  const scale = lerp(0.5 + 0.5 * z, 1, landed) * m.size
  const alpha = (0.55 + 0.45 * Math.min(1, z)) * fadeIn * fadeOut
  const glowT = landed * smooth(m.landEnd - 200, m.landEnd + 500, t) * smooth(m.glowAt, m.glowAt + 600, t)
  const swell = 1 + 0.5 * smooth(T.glowFull - 200, T.lightsBack, t)
  const pulse = 0.88 + 0.12 * Math.sin(t / 420 + m.wobble)
  return { x: p.x, y: p.y, angle, spread, scale, alpha, glow: glowT * pulse * swell * (1 - smooth(0, 0.4, leaving)) }
}

// ── Drawing

export interface Ctx2D {
  save(): void
  restore(): void
  translate(x: number, y: number): void
  rotate(a: number): void
  scale(x: number, y: number): void
  beginPath(): void
  closePath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  bezierCurveTo(a: number, b: number, c: number, d: number, e: number, f: number): void
  quadraticCurveTo(a: number, b: number, c: number, d: number): void
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number): void
  arc(x: number, y: number, r: number, a0: number, a1: number): void
  fill(): void
  stroke(): void
  fillRect(x: number, y: number, w: number, h: number): void
  clearRect(x: number, y: number, w: number, h: number): void
  drawImage(img: unknown, x: number, y: number, w: number, h: number): void
  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): { addColorStop(o: number, c: string): void }
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): { addColorStop(o: number, c: string): void }
  fillStyle: unknown
  strokeStyle: unknown
  lineWidth: number
  lineCap: string
  globalAlpha: number
  globalCompositeOperation: string
}
export interface CanvasLike {
  width: number
  height: number
  getContext(type: '2d'): unknown
}
export type MakeCanvas = (w: number, h: number) => CanvasLike

/** Folded paper, ash and tea-stained paper. */
const PALETTES = [
  { lead: '#f1e9d8', trail: '#cdbfa6', hind: '#dbd0ba', edge: '#6d6455', vein: '#a1957f', body: '#5a4f42', fold: 'rgba(255,255,255,0.55)' },
  { lead: '#dcd8d0', trail: '#a7a196', hind: '#bdb8ae', edge: '#55514b', vein: '#88827a', body: '#45413c', fold: 'rgba(255,255,255,0.45)' },
  { lead: '#ead8b3', trail: '#c1a67c', hind: '#d3bf98', edge: '#6b5638', vein: '#a28862', body: '#54452f', fold: 'rgba(255,248,230,0.5)' },
]
const SPREADS = 8
const SPRITE = 72

export interface Sprites {
  moths: CanvasLike[][]
  glow: CanvasLike
}

function drawMothSprite(c: Ctx2D, pal: (typeof PALETTES)[number], spread: number) {
  c.save()
  c.translate(SPRITE / 2, SPRITE / 2 + 3)
  // Underside shows as the wings fold up mid-beat: a touch darker.
  const shade = (1 - spread) * 0.32
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side * spread, 1)
    // Hind wing, small and mostly tucked under the fore wing.
    c.beginPath()
    c.moveTo(1, 1)
    c.bezierCurveTo(7, 1, 15, 4, 17, 10)
    c.bezierCurveTo(18.5, 15, 14, 18.5, 10, 17.5)
    c.lineTo(8.8, 15.8)
    c.lineTo(7.2, 16.8)
    c.bezierCurveTo(3.5, 15, 1, 11, 1, 7)
    c.closePath()
    c.fillStyle = pal.hind
    c.fill()
    c.strokeStyle = pal.edge
    c.lineWidth = 0.7
    c.stroke()
    // Fore wing: a broad paper triangle, swept back, its outer edge rounded and torn in two places.
    c.beginPath()
    c.moveTo(1, -7)
    c.bezierCurveTo(9, -11, 20, -12, 29, -9)
    c.bezierCurveTo(33, -7.5, 33.5, -3, 31, 0.5)
    c.lineTo(28.6, 0.6)
    c.lineTo(27.8, 3.2)
    c.bezierCurveTo(24, 7.5, 19, 10, 15, 10.6)
    c.lineTo(13.4, 8.8)
    c.lineTo(11.8, 10.8)
    c.bezierCurveTo(7, 10.4, 3.2, 8.4, 1, 6)
    c.closePath()
    const g = c.createLinearGradient(0, -12, 6, 10)
    g.addColorStop(0, pal.lead)
    g.addColorStop(1, pal.trail)
    c.fillStyle = g
    c.fill()
    c.strokeStyle = pal.edge
    c.lineWidth = 0.8
    c.stroke()
    // The fold it was creased along, and a few veins.
    c.lineCap = 'round'
    c.strokeStyle = pal.fold
    c.lineWidth = 1
    c.beginPath()
    c.moveTo(2, -5)
    c.lineTo(30, -2)
    c.stroke()
    c.strokeStyle = pal.vein
    c.lineWidth = 0.6
    c.beginPath()
    c.moveTo(2, -1)
    c.quadraticCurveTo(14, 1, 26, 5)
    c.moveTo(2, 2)
    c.quadraticCurveTo(9, 5, 15, 9)
    c.moveTo(2, 4)
    c.quadraticCurveTo(7, 9, 11, 14)
    c.stroke()
    // Two faint bands across the fore wing, as moths have.
    c.strokeStyle = pal.edge
    c.globalAlpha = 0.35
    c.beginPath()
    c.moveTo(11, -10)
    c.quadraticCurveTo(13, 0, 9, 9.6)
    c.moveTo(21, -10.6)
    c.quadraticCurveTo(24, -1, 20, 8.4)
    c.stroke()
    c.globalAlpha = 1
    if (shade > 0) {
      c.globalAlpha = shade
      c.fillStyle = '#2a241c'
      c.beginPath()
      c.moveTo(1, -7)
      c.bezierCurveTo(9, -11, 20, -12, 29, -9)
      c.bezierCurveTo(33, -7.5, 33.5, -3, 31, 0.5)
      c.bezierCurveTo(24, 8, 7, 11, 1, 6)
      c.closePath()
      c.fill()
      c.globalAlpha = 1
    }
    c.restore()
  }
  // Body and head.
  c.fillStyle = pal.body
  c.beginPath()
  c.ellipse(0, 3, 3.2, 10.5, 0, 0, Math.PI * 2)
  c.fill()
  c.beginPath()
  c.ellipse(0, -7.5, 3.6, 3.2, 0, 0, Math.PI * 2)
  c.fill()
  c.beginPath()
  c.arc(0, -10.6, 2.3, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = 'rgba(255,255,255,0.18)'
  c.lineWidth = 0.6
  c.beginPath()
  for (const y of [-2, 2, 6, 10]) {
    c.moveTo(-2, y)
    c.lineTo(2, y)
  }
  c.stroke()
  // Feathery antennae: a curved stem with short barbs.
  c.strokeStyle = pal.body
  c.lineCap = 'round'
  for (const side of [-1, 1]) {
    c.lineWidth = 0.9
    c.beginPath()
    c.moveTo(side * 1, -11)
    c.quadraticCurveTo(side * 4, -19, side * 11, -23)
    c.stroke()
    c.lineWidth = 0.55
    c.beginPath()
    for (let j = 1; j <= 7; j++) {
      const t = j / 8
      const x = side * (2 * (1 - t) * t * 4 + t * t * 11 + (1 - t) * (1 - t) * 1)
      const y = (1 - t) * (1 - t) * -11 + 2 * (1 - t) * t * -19 + t * t * -23
      const len = 2.4 * (1 - t * 0.6)
      c.moveTo(x, y)
      c.lineTo(x - len * 0.7, y - len * 0.5)
      c.moveTo(x, y)
      c.lineTo(x + len * 0.7, y - len * 0.2)
    }
    c.stroke()
  }
  c.restore()
}

export function makeSprites(make: MakeCanvas): Sprites {
  const moths = PALETTES.map((pal) =>
    Array.from({ length: SPREADS }, (_, s) => {
      const cv = make(SPRITE, SPRITE)
      drawMothSprite(cv.getContext('2d') as Ctx2D, pal, 0.2 + (0.8 * s) / (SPREADS - 1))
      return cv
    }),
  )
  const glow = make(64, 64)
  const g = glow.getContext('2d') as Ctx2D
  const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  rg.addColorStop(0, 'rgba(255,206,140,0.85)')
  rg.addColorStop(0.3, 'rgba(255,170,90,0.38)')
  rg.addColorStop(1, 'rgba(255,140,60,0)')
  g.fillStyle = rg
  g.fillRect(0, 0, 64, 64)
  return { moths, glow }
}

/**
 * Draws the scene at time t (ms). `fade` takes the whole thing out (used when it is skipped).
 * The context is expected in CSS pixels (scale it for the device first).
 */
export function drawSwarm(c: Ctx2D, swarm: Swarm, t: number, sprites: Sprites, fade = 1) {
  const { w, h, bulb } = swarm.setup
  const k = swarm.k
  c.clearRect(0, 0, w, h)
  const dark = darkAt(swarm, t) * fade
  if (dark > 0) {
    c.globalAlpha = 1
    c.fillStyle = `rgba(5,4,3,${dark.toFixed(3)})`
    c.fillRect(0, 0, w, h)
    // What's left in the filament, glowing faintly while the room is dark.
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = 0.28 * smooth(0.6, 0.93, dark)
    const r = 70 * k
    c.drawImage(sprites.glow, bulb.x - r, bulb.y - r, r * 2, r * 2)
    c.globalCompositeOperation = 'source-over'
  }
  const poses: (MothPose & { i: number })[] = []
  for (let i = 0; i < swarm.moths.length; i++) {
    const p = poseAt(swarm, i, t)
    if (p) poses.push({ ...p, i })
  }
  if (!poses.length) {
    c.globalAlpha = 1
    return
  }
  // The bulb's faint line and its swell of light, behind the moths.
  const { line, swell } = bulbLight(swarm, t)
  c.globalCompositeOperation = 'lighter'
  if (swell > 0.01) {
    const r = swarm.setup.shape.h * 0.62
    c.globalAlpha = 0.5 * swell * fade
    c.drawImage(sprites.glow, swarm.glass.x - r, swarm.glass.y - r, r * 2, r * 2)
  }
  if (line > 0.01) {
    c.lineCap = 'round'
    for (const [width, alpha] of [[9 * k, 0.1], [2.2 * k, 0.42]] as const) {
      c.lineWidth = width
      c.strokeStyle = 'rgb(255,186,108)'
      c.globalAlpha = alpha * line * fade
      for (const pts of swarm.lines) {
        c.beginPath()
        c.moveTo(pts[0].x, pts[0].y)
        for (let j = 1; j < pts.length; j++) c.lineTo(pts[j].x, pts[j].y)
        c.stroke()
      }
    }
  }
  // Each moth's glow, behind it, adding light. Many moths close together would glare, so the
  // glow of each is a little less the more of them there are.
  const dense = Math.min(1, Math.max(0.55, 36 / swarm.moths.length))
  for (const p of poses) {
    if (p.glow <= 0.01) continue
    const r = 34 * k * p.scale
    c.globalAlpha = Math.min(1, p.glow * 0.75) * dense * fade
    c.drawImage(sprites.glow, p.x - r, p.y - r, r * 2, r * 2)
  }
  c.globalCompositeOperation = 'source-over'
  // Far moths first.
  poses.sort((a, b) => a.scale - b.scale)
  const base = 30 * k
  for (const p of poses) {
    const m = swarm.moths[p.i]
    const idx = Math.max(0, Math.min(SPREADS - 1, Math.round(((p.spread - 0.2) / 0.8) * (SPREADS - 1))))
    const img = sprites.moths[m.palette][idx]
    const size = base * p.scale
    c.save()
    c.translate(p.x, p.y)
    c.rotate(p.angle + Math.PI / 2)
    c.globalAlpha = p.alpha * fade
    c.drawImage(img, -size / 2, -size / 2, size, size)
    c.restore()
  }
  c.globalAlpha = 1
}
