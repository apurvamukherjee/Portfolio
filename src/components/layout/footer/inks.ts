import type { Theme } from '../../../hooks/useTheme'
import { INK_STRIDE, type Dye } from './dye'

export type Rgb = readonly [number, number, number]

/**
 * The inks come from the room upstairs, in loop order: the red string, the lamp on me, the bulb, the
 * poster's paper (by day my forest grey headphones, since paper would vanish on paper), my sky blue
 * Air in two blues, the avatar's violet, and back to red. `share` is how much of the loop each takes.
 */
const INK: { share: number; night: Rgb; day: Rgb }[] = [
  { share: 0.17, night: [255, 26, 28], day: [226, 20, 26] },
  { share: 0.13, night: [255, 86, 14], day: [242, 84, 12] },
  { share: 0.13, night: [255, 172, 26], day: [248, 160, 16] },
  { share: 0.09, night: [255, 230, 188], day: [22, 126, 94] },
  { share: 0.1, night: [92, 198, 255], day: [44, 162, 232] },
  { share: 0.13, night: [28, 80, 246], day: [18, 66, 212] },
  { share: 0.12, night: [126, 48, 234], day: [106, 38, 200] },
  { share: 0.13, night: [236, 12, 100], day: [214, 8, 92] },
]
export const INK_COUNT = INK.length
/** Where on the loop each ink gives way to the next. */
export const JOINS = INK.map((_, k) => INK.slice(0, k).reduce((sum, i) => sum + i.share, 0))

/** Wetness below which a cell shows the letter itself. */
export const DRY = 0.06
/** Places on the loop that `inkLoop` works out a colour for. */
export const LOOP = 1024

/** Phones and laptops with a wide-gamut screen get these same numbers in its stronger primaries. */
export const WIDE = typeof matchMedia === 'function' && matchMedia('(color-gamut: p3)').matches

/** The `n`th ink poured, as a place on the loop. `drift` (-1 to 1) leans it toward a neighbour, but
    never as far as the join, so one pour is one ink with a gradient along it. */
export function inkPlace(n: number, drift = 0): number {
  const k = ((n % INK_COUNT) + INK_COUNT) % INK_COUNT
  return JOINS[k] + INK[k].share * (0.5 + drift * 0.27)
}

export function inkColour(n: number, theme: Theme): string {
  const [r, g, b] = INK[n % INK_COUNT][theme === 'light' ? 'day' : 'night']
  return WIDE ? `color(display-p3 ${r / 255} ${g / 255} ${b / 255})` : `rgb(${r} ${g} ${b})`
}

/** The colour at every place on the loop, as bytes. Each ink is itself in the middle and deepens,
    leaning toward its neighbour, on the way out to a join. */
export function inkLoop(theme: Theme): Uint8Array {
  const tone = (k: number) => INK[(k + INK_COUNT) % INK_COUNT][theme === 'light' ? 'day' : 'night']
  const loop = new Uint8Array(LOOP * 4)
  let k = 0
  for (let i = 0; i < LOOP; i++) {
    const at = (i + 0.5) / LOOP
    while (k < INK_COUNT - 1 && at >= JOINS[k + 1]) k++
    const side = ((at - JOINS[k]) / INK[k].share) * 2 - 1
    const out = Math.abs(side)
    const next = tone(side < 0 ? k - 1 : k + 1)
    const lean = 0.4 * out ** 1.8
    tone(k).forEach((c, n) => {
      // Mixed by squares, close to how light adds up, so the blend stays bright.
      const mixed = Math.sqrt(c * c + (next[n] ** 2 - c * c) * lean) / 255
      loop[i * 4 + n] = 255 * mixed ** (1 + 0.35 * out * out) * (1 - 0.1 * out ** 2.6)
    })
    loop[i * 4 + 3] = 255
  }
  return loop
}

/** Ink cells averaged into one patch of light, each way, and pixels painted for each patch. */
const PATCH = 8
const FINER = 4

/** The light the ink throws on the wall behind the letters: a small, soft picture made to be stretched. */
export function paintGlow(dye: Dye, loop: Uint8Array): ImageData {
  const w = Math.ceil(dye.inkCols / PATCH)
  const h = Math.ceil(dye.inkRows / PATCH)
  const patches = new Float32Array(w * h * 4)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let wet = 0
      let x = 0
      let y = 0
      for (let b = j * PATCH; b < Math.min(dye.inkRows, (j + 1) * PATCH); b += 2) {
        for (let a = i * PATCH; a < Math.min(dye.inkCols, (i + 1) * PATCH); a += 2) {
          const k = (b * dye.inkCols + a) * INK_STRIDE
          wet += dye.ink[k]
          x += dye.ink[k + 1]
          y += dye.ink[k + 2]
        }
      }
      if (!wet) continue
      const colour = ((turns(x, y) * LOOP) & (LOOP - 1)) * 4
      // Fades out toward the top, where the picture ends.
      const share = (wet / (PATCH * PATCH * 0.25)) * Math.min(1, ((j + 0.5) / h) * 2)
      const p = (j * w + i) * 4
      for (let n = 0; n < 3; n++) patches[p + n] = loop[colour + n] * share
      patches[p + 3] = 255 * share
    }
  }
  const wide = soften(patches, w, h, 4)
  const tall = soften(wide, h, w * FINER, 4)
  const picture = new ImageData(w * FINER, h * FINER)
  for (let k = 0; k < tall.length; k += 4) {
    const alpha = tall[k + 3]
    if (alpha < 0.5) continue
    for (let n = 0; n < 3; n++) picture.data[k + n] = (tall[k + n] / alpha) * 255
    picture.data[k + 3] = alpha
  }
  return picture
}

/** Makes each row FINER times as long, blurring as it goes, and turns rows into columns, so that
    doing it twice does both ways. */
function soften(from: Float32Array, across: number, down: number, parts: number) {
  const long = across * FINER
  const to = new Float32Array(long * down * parts)
  for (let i = 0; i < long; i++) {
    const at = (i + 0.5) / FINER - 0.5
    const cell = Math.floor(at)
    const f = at - cell
    const weights = [-2, -1, 0, 1, 2, 3].map((o) => [Math.min(across - 1, Math.max(0, cell + o)), Math.exp(-((o - f) ** 2) / 1.8)])
    const sum = weights.reduce((s, [, g]) => s + g, 0)
    for (let j = 0; j < down; j++) {
      const p = (i * down + j) * parts
      for (const [c, g] of weights) for (let n = 0; n < parts; n++) to[p + n] += (from[(j * across + c) * parts + n] * g) / sum
    }
  }
  return to
}

/** Angle of (x, y) in turns, 0 to 1. Good to about a thousandth, and much cheaper than Math.atan2. */
export function turns(x: number, y: number) {
  const ax = x < 0 ? -x : x
  const ay = y < 0 ? -y : y
  const q = (ax < ay ? ax : ay) / ((ax < ay ? ay : ax) || 1)
  let t = q * (0.15476 - 0.03055 * q * q)
  if (ay > ax) t = 0.25 - t
  if (x < 0) t = 0.5 - t
  return y < 0 ? 1 - t : t
}
