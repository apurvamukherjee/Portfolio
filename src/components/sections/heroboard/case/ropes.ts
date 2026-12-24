/**
 * The red string, as string: every length is a chain of points under gravity (Verlet), pinned at
 * both ends. Pure maths in board units, so it knows nothing about the canvas that paints it.
 *
 * Strings start at rest and asleep; only the ones that get touched are worked out, and they go back
 * to sleep once they hang still, so a board nobody is touching costs nothing.
 */

export interface Point {
  x: number
  y: number
}

export interface RopeSpec {
  id: string
  a: Point
  b: Point
  /** How far the middle hangs below a straight line, in board units. */
  sag: number
}

export interface Rope {
  id: string
  /** x, y pairs, from end a to end b. */
  now: Float32Array
  /** The same, hanging still. */
  rest: Float32Array
  before: Float32Array
  n: number
  /** Rest length of one link. */
  link: number
  holdA: boolean
  holdB: boolean
  awake: boolean
  still: number
  /** The point a finger or the pointer has hold of, or -1. */
  held: number
  gone: boolean
}

const GRAVITY = 0.24
const DRAG = 0.985
const PASSES = 12
/** Links move less than this per step when a string counts as still. */
const STILL = 0.035
const STEP_MS = 1000 / 90
const GIVE = 0.25
const SETTLE = 36

function shape(rope: Rope, a: Point, b: Point, sag: number) {
  for (let i = 0; i < rope.n; i++) {
    const t = i / (rope.n - 1)
    rope.now[i * 2] = a.x + (b.x - a.x) * t
    rope.now[i * 2 + 1] = a.y + (b.y - a.y) * t + 4 * sag * t * (1 - t)
  }
  rope.before.set(rope.now)
}

function build(spec: RopeSpec): Rope {
  const length = Math.hypot(spec.b.x - spec.a.x, spec.b.y - spec.a.y)
  const n = Math.max(6, Math.min(16, Math.round(length / 42) + 4))
  const rope: Rope = {
    id: spec.id,
    now: new Float32Array(n * 2),
    rest: new Float32Array(n * 2),
    before: new Float32Array(n * 2),
    n,
    link: 1,
    holdA: true,
    holdB: true,
    awake: false,
    still: 0,
    held: -1,
    gone: false,
  }
  // The solver lets a string give a little under its own weight, so it starts out tighter than it
  // should hang and is left to settle here, once. That way touching it later never makes it drop.
  shape(rope, spec.a, spec.b, spec.sag * GIVE)
  rope.link = measure(rope) / (n - 1)
  for (let i = 0; i < SETTLE; i++) step(rope, 0.9)
  rope.rest.set(rope.now)
  rope.before.set(rope.now)
  rope.still = 0
  rope.awake = false
  return rope
}

function measure(rope: Rope) {
  let total = 0
  for (let i = 1; i < rope.n; i++) total += Math.hypot(rope.now[i * 2] - rope.now[i * 2 - 2], rope.now[i * 2 + 1] - rope.now[i * 2 - 1])
  return total
}

function step(rope: Rope, drag = DRAG) {
  const { now, before, n } = rope
  let speed = 0
  for (let i = 0; i < n; i++) {
    if ((i === 0 && rope.holdA) || (i === n - 1 && rope.holdB) || i === rope.held) continue
    const k = i * 2
    const vx = (now[k] - before[k]) * drag
    const vy = (now[k + 1] - before[k + 1]) * drag
    before[k] = now[k]
    before[k + 1] = now[k + 1]
    now[k] += vx
    now[k + 1] += vy + GRAVITY
    speed = Math.max(speed, Math.abs(vx), Math.abs(vy))
  }
  for (let pass = 0; pass < PASSES; pass++) {
    for (let i = 1; i < n; i++) {
      const p = i * 2 - 2
      const q = i * 2
      const dx = now[q] - now[p]
      const dy = now[q + 1] - now[p + 1]
      const d = Math.hypot(dx, dy) || 0.001
      const pull = (d - rope.link) / d
      const fixP = (i - 1 === 0 && rope.holdA) || i - 1 === rope.held
      const fixQ = (i === n - 1 && rope.holdB) || i === rope.held
      if (fixP && fixQ) continue
      const share = fixP || fixQ ? 1 : 0.5
      if (!fixP) {
        now[p] += dx * pull * share
        now[p + 1] += dy * pull * share
      }
      if (!fixQ) {
        now[q] -= dx * pull * share
        now[q + 1] -= dy * pull * share
      }
    }
  }
  rope.still = speed < STILL && rope.held < 0 ? rope.still + 1 : 0
  if (rope.still > 24) rope.awake = false
}

/** Where the pointer's path from p to q crosses a string, as the index of the nearest point, or -1. */
function crossing(rope: Rope, p: Point, q: Point) {
  const { now, n } = rope
  for (let i = 1; i < n; i++) {
    const ax = now[i * 2 - 2]
    const ay = now[i * 2 - 1]
    const bx = now[i * 2]
    const by = now[i * 2 + 1]
    const side = (x: number, y: number) => (bx - ax) * (y - ay) - (by - ay) * (x - ax)
    const sp = side(p.x, p.y)
    const sq = side(q.x, q.y)
    if (sp === 0 || sp > 0 === sq > 0) continue
    const over = (x: number, y: number) => (q.x - p.x) * (y - p.y) - (q.y - p.y) * (x - p.x)
    if (over(ax, ay) > 0 === over(bx, by) > 0) continue
    return i
  }
  return -1
}

export class Ropes {
  readonly all: Rope[]
  private byId: Map<string, Rope>
  private specs: Map<string, RopeSpec>
  private owed = 0

  constructor(specs: RopeSpec[]) {
    this.all = specs.map(build)
    this.byId = new Map(this.all.map((r) => [r.id, r]))
    this.specs = new Map(specs.map((s) => [s.id, s]))
  }

  get awake() {
    return this.all.some((r) => r.awake && !r.gone)
  }

  /** Moves time on by `ms`, in fixed steps so a slow screen and a fast one see the same swing. */
  advance(ms: number, floor: number) {
    this.owed = Math.min(this.owed + ms, STEP_MS * 6)
    while (this.owed >= STEP_MS) {
      this.owed -= STEP_MS
      for (const r of this.all) if (r.awake && !r.gone) step(r)
    }
    for (const r of this.all) {
      if (r.gone || r.holdA || r.holdB) continue
      let top = Infinity
      for (let i = 0; i < r.n; i++) top = Math.min(top, r.now[i * 2 + 1])
      if (top > floor) {
        r.gone = true
        r.awake = false
      }
    }
  }

  private wake(r: Rope) {
    r.awake = true
    r.still = 0
  }

  /** The pointer brushed across the board from p to q: strings it crossed are knocked along with it. */
  brush(p: Point, q: Point, strength: number): string[] {
    const hit: string[] = []
    const dx = Math.max(-26, Math.min(26, (q.x - p.x) * strength))
    const dy = Math.max(-26, Math.min(26, (q.y - p.y) * strength))
    for (const r of this.all) {
      if (r.gone || r.held >= 0) continue
      const at = crossing(r, p, q)
      if (at < 0) continue
      hit.push(r.id)
      this.wake(r)
      for (let i = Math.max(1, at - 2); i <= Math.min(r.n - 2, at + 2); i++) {
        const fall = 1 - Math.abs(i - at) / 3
        r.before[i * 2] -= dx * fall
        r.before[i * 2 + 1] -= dy * fall
      }
    }
    return hit
  }

  /** Takes hold of the string nearest to p, if one is within `reach`. */
  grab(p: Point, reach: number): string | null {
    let best: Rope | null = null
    let bestAt = -1
    let bestD = reach
    for (const r of this.all) {
      if (r.gone) continue
      for (let i = 1; i < r.n - 1; i++) {
        // Distance to the link before this point, so a long gap between points still counts.
        const ax = r.now[i * 2 - 2]
        const ay = r.now[i * 2 - 1]
        const bx = r.now[i * 2]
        const by = r.now[i * 2 + 1]
        const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1
        const t = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / l2))
        const d = Math.hypot(p.x - (ax + (bx - ax) * t), p.y - (ay + (by - ay) * t))
        if (d < bestD) {
          bestD = d
          best = r
          bestAt = Math.max(1, t < 0.5 ? i - 1 : i)
        }
      }
    }
    if (!best) return null
    best.held = Math.min(best.n - 2, bestAt)
    this.wake(best)
    this.pull(best.id, p)
    return best.id
  }

  /** Moves the held point, but not further than the string can stretch. */
  pull(id: string, p: Point) {
    const r = this.byId.get(id)
    if (!r || r.held < 0) return
    let { x, y } = p
    const clamp = (ex: number, ey: number, links: number) => {
      const max = links * r.link * 1.22
      const d = Math.hypot(x - ex, y - ey)
      if (d > max) {
        x = ex + ((x - ex) / d) * max
        y = ey + ((y - ey) / d) * max
      }
    }
    const last = r.n - 1
    if (r.holdA) clamp(r.now[0], r.now[1], r.held)
    if (r.holdB) clamp(r.now[last * 2], r.now[last * 2 + 1], last - r.held)
    r.now[r.held * 2] = r.before[r.held * 2] = x
    r.now[r.held * 2 + 1] = r.before[r.held * 2 + 1] = y
    this.wake(r)
  }

  /** Lets go. Returns how far it had been pulled out of line, 0 to 1. */
  drop(id: string): number {
    const r = this.byId.get(id)
    if (!r || r.held < 0) return 0
    const k = r.held * 2
    const last = r.n - 1
    const t = r.held / last
    const mx = r.now[0] + (r.now[last * 2] - r.now[0]) * t
    const my = r.now[1] + (r.now[last * 2 + 1] - r.now[1]) * t
    const out = Math.hypot(r.now[k] - mx, r.now[k + 1] - my)
    r.held = -1
    this.wake(r)
    return Math.min(1, out / 90)
  }

  /** Moves the b end (the one in my pocket). Pays out more string when it is asked to reach further. */
  moveEnd(id: string, p: Point) {
    const r = this.byId.get(id)
    if (!r || r.gone || !r.holdB) return
    const k = (r.n - 1) * 2
    if (Math.abs(r.now[k] - p.x) < 0.4 && Math.abs(r.now[k + 1] - p.y) < 0.4) return
    r.now[k] = r.before[k] = p.x
    r.now[k + 1] = r.before[k + 1] = p.y
    const d = Math.hypot(p.x - r.now[0], p.y - r.now[1])
    const spec = this.specs.get(id)!
    const own = Math.hypot(spec.b.x - spec.a.x, spec.b.y - spec.a.y) + spec.sag * 1.6
    r.link = Math.max(own, d * 1.06) / (r.n - 1)
    this.wake(r)
  }

  /** The pins are out: one end goes, then the other, and the string drops off the board. */
  unpin(id: string, end: 'a' | 'b' | 'both') {
    const r = this.byId.get(id)
    if (!r) return
    if (end !== 'b') r.holdA = false
    if (end !== 'a') r.holdB = false
    this.wake(r)
  }

  /** Everything back on its pins, hanging still. */
  rehang() {
    for (const r of this.all) {
      r.holdA = r.holdB = true
      r.gone = false
      r.held = -1
      r.awake = false
      r.still = 0
      r.now.set(r.rest)
      r.before.set(r.rest)
    }
  }
}
