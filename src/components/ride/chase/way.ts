/**
 * The line he rides, in metres: how far along it, and how far to the side. Everything in the city is put
 * down by those two, and only here are they turned into a place in the world. Left is minus, as on the road.
 */

/** From, to, and how tight: the radius, minus to the left. */
const BENDS: [number, number, number][] = [
  [150, 330, 620],
  [350, 545, -430],
  [590, 800, 400],
  [820, 1030, -470],
  [1290, 1420, 640],
  [1500, 1690, 900],
  [1760, 2160, -262],
]
/** How long a bend takes to begin and to end, so nobody is thrown into it. */
const EASE = 55
export const LONG = 3300
/** The table starts this far behind the front door. */
const BEHIND = 160
const STEP = 1

const smooth = (t: number) => t * t * (3 - 2 * t)
const rise = (v: number) => smooth(Math.min(1, Math.max(0, v)))

/** One over the radius: 0 is straight, minus bends left. */
export function bendAt(s: number) {
  let k = 0
  for (const [from, to, radius] of BENDS) if (s > from && s < to) k += (rise((s - from) / EASE) * rise((to - s) / EASE)) / radius
  return k
}

const COUNT = Math.ceil((LONG + BEHIND) / STEP) + 2
const xs = new Float64Array(COUNT)
const zs = new Float64Array(COUNT)
const turns = new Float64Array(COUNT)
for (let i = 1; i < COUNT; i++) {
  const s = (i - 0.5) * STEP - BEHIND
  turns[i] = turns[i - 1] + bendAt(s) * STEP
  const mid = (turns[i] + turns[i - 1]) / 2
  xs[i] = xs[i - 1] + Math.sin(mid) * STEP
  zs[i] = zs[i - 1] - Math.cos(mid) * STEP
}

const read = (table: Float64Array, s: number) => {
  const at = Math.min(COUNT - 2, Math.max(0, (s + BEHIND) / STEP))
  const i = Math.floor(at)
  return table[i] + (table[i + 1] - table[i]) * (at - i)
}

/** Which way the road points, in radians, clockwise from where it began. */
export const headingAt = (s: number) => read(turns, s)

/** Writes the place into `out` from `at` on: x, height, z. */
export function place(s: number, side: number, up: number, out: Float32Array | number[], at = 0) {
  const turn = read(turns, s)
  out[at] = read(xs, s) + Math.cos(turn) * side
  out[at + 1] = up
  out[at + 2] = read(zs, s) + Math.sin(turn) * side
  return out
}
