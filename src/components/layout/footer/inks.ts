import type { Theme } from '../../../hooks/useTheme'
import type { Dye } from './dye'

type Rgb = readonly [number, number, number]

/**
 * The inks come from the room upstairs, in loop order: the red string, the lamp on me, the bulb, the
 * poster's paper (by day my forest grey headphones, since paper would vanish on paper), my sky blue
 * Air in two blues, the avatar's violet, and back to red. `share` is how much of the loop each takes.
 */
const INK: { share: number; night: Rgb; day: Rgb }[] = [
  { share: 0.17, night: [255, 30, 28], day: [226, 26, 28] },
  { share: 0.13, night: [255, 88, 22], day: [240, 88, 20] },
  { share: 0.13, night: [255, 172, 40], day: [245, 164, 28] },
  { share: 0.09, night: [250, 226, 186], day: [38, 122, 96] },
  { share: 0.1, night: [112, 200, 250], day: [66, 168, 226] },
  { share: 0.13, night: [38, 88, 236], day: [26, 72, 200] },
  { share: 0.12, night: [122, 58, 222], day: [104, 46, 190] },
  { share: 0.13, night: [226, 20, 96], day: [208, 16, 90] },
]
export const INK_COUNT = INK.length

const INKS = 1024
/** How fast the ink changes from one painted pixel to the next, in steps of STEEP of the loop. */
const LEVELS = 16
const STEEP = 0.005
/** Below DRY a cell shows the letter itself; from DAMP it is all ink; under WET it still has a rim. */
const DRY = 0.05
const DAMP = 0.11
const WET = 0.2

export interface Inks {
  /** The colour (ABGR) at every place on the loop, for each steepness. */
  colours: Uint32Array
  /** What gathers at the edge of a wet patch: a hot rim at night, a dark tide line by day. */
  rim: Rgb
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The `n`th ink poured, as a place on the loop. Always the middle of an ink, so one pour is one flat
    colour and joins appear only where two pours meet. */
export function inkPlace(n: number): number {
  const k = ((n % INK_COUNT) + INK_COUNT) % INK_COUNT
  return INK.slice(0, k).reduce((sum, i) => sum + i.share, 0) + INK[k].share / 2
}

export function inkColour(n: number, theme: Theme): string {
  return `rgb(${INK[n % INK_COUNT][theme === 'light' ? 'day' : 'night'].join(' ')})`
}

/**
 * Two inks meet in a join with a dark vein along it. The table holds the join at sixteen widths, one
 * for each steepness, so it always comes out about as wide on screen, with smooth edges: steep means
 * the seam is crossed in a pixel or two, shallow means the inks are drifting apart slowly.
 */
export function mixInks(theme: Theme): Inks {
  const light = theme === 'light'
  const tone = (k: number) => INK[(k + INK_COUNT) % INK_COUNT][light ? 'day' : 'night']
  const colours = new Uint32Array(INKS * LEVELS)
  for (let level = 0; level < LEVELS; level++) {
    const pixel = (level + 0.5) * STEEP
    const vein = level === 0 ? 0.35 : 0.72
    let k = 0
    let from = 0
    for (let i = 0; i < INKS; i++) {
      const at = i / INKS
      while (k < INK_COUNT - 1 && at >= from + INK[k].share) from += INK[k++].share
      const before = at - from
      const after = from + INK[k].share - at
      const gap = Math.min(before, after)
      const other = tone(before < after ? k - 1 : k + 1)
      const mix = 0.5 * (1 - smooth(0, pixel, gap))
      const dark = 1 - vein * (1 - smooth(pixel * 0.35, pixel * 1.5, gap))
      const [r, g, b] = tone(k).map((c, n) => Math.round((c + (other[n] - c) * mix) * dark))
      colours[level * INKS + i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
    }
  }
  return { colours, rim: light ? [70, 8, 14] : [255, 206, 150] }
}

/** Paints a coarse, unveined copy of the dye, one pixel for every `step` cells: the light the ink
    throws on the wall behind the letters, fading out toward the top. */
export function paintGlow(dye: Dye, inks: Inks, out: Uint32Array, width: number, height: number, step: number) {
  for (let y = 0; y < height; y++) {
    const fade = Math.min(1, (y / height) * 2)
    for (let x = 0; x < width; x++) {
      let wet = 0
      let ix = 0
      let iy = 0
      for (let j = 0; j < step; j++) {
        for (let i = 0; i < step; i++) {
          const k = (y * step + j) * dye.cols + x * step + i
          const w = dye.wet[k]
          wet += w
          ix += dye.inkX[k] * w
          iy += dye.inkY[k] * w
        }
      }
      const colour = inks.colours[(turns(ix, iy) * INKS) & (INKS - 1)]
      const alpha = (wet / (step * step)) * 255 * fade
      out[y * width + x] = ((alpha << 24) | (colour & 0xffffff)) >>> 0
    }
  }
}

/** Angle of (x, y) in turns, 0 to 1. Good to about a thousandth, and much cheaper than Math.atan2. */
function turns(x: number, y: number) {
  const ax = x < 0 ? -x : x
  const ay = y < 0 ? -y : y
  const q = (ax < ay ? ax : ay) / ((ax < ay ? ay : ax) || 1)
  let t = q * (0.15476 - 0.03055 * q * q)
  if (ay > ax) t = 0.25 - t
  if (x < 0) t = 0.5 - t
  return y < 0 ? 1 - t : t
}

/** Paints the dye into `out` (RGBA), `detail` pixels to a cell each way, blending between cells. The
    picture is (cols - 1) * detail wide and (rows - 1) * detail high. */
export function paintDye(dye: Dye, { colours, rim }: Inks, out: Uint32Array, detail: number) {
  const { cols, rows, wet, inkX, inkY } = dye
  const above = new Float32Array((cols - 1) * detail)
  let at = 0
  for (let j = 0; j < rows - 1; j++) {
    for (let v = 0; v < detail; v++) {
      const fy = (v + 0.5) / detail
      let left = 0
      let x = 0
      for (let i = 0; i < cols - 1; i++) {
        const k = j * cols + i
        const m = k + cols
        const w0 = wet[k] + (wet[m] - wet[k]) * fy
        const w1 = wet[k + 1] + (wet[m + 1] - wet[k + 1]) * fy
        if (w0 < DRY && w1 < DRY) {
          for (let u = 0; u < detail; u++) out[at++] = 0
          x += detail
          continue
        }
        const x0 = inkX[k] + (inkX[m] - inkX[k]) * fy
        const x1 = inkX[k + 1] + (inkX[m + 1] - inkX[k + 1]) * fy
        const y0 = inkY[k] + (inkY[m] - inkY[k]) * fy
        const y1 = inkY[k + 1] + (inkY[m + 1] - inkY[k + 1]) * fy
        for (let u = 0; u < detail; u++, at++, x++) {
          const fx = (u + 0.5) / detail
          const w = w0 + (w1 - w0) * fx
          if (w < DRY) {
            out[at] = 0
            continue
          }
          const n = turns(x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fx)
          const steep = (apart(n, left) + apart(n, above[x])) / STEEP
          left = above[x] = n
          const level = steep >= LEVELS - 1 ? LEVELS - 1 : steep | 0
          const colour = colours[level * INKS + ((n * INKS) & (INKS - 1))]
          if (w >= WET) {
            out[at] = colour
            continue
          }
          const alpha = w >= DAMP ? 255 : ((w - DRY) / (DAMP - DRY)) * 255
          const edge = w <= 0.09 ? 0.6 : (0.6 * (WET - w)) / (WET - 0.09)
          const r = colour & 255
          const g = (colour >> 8) & 255
          const b = (colour >> 16) & 255
          out[at] = ((alpha << 24) | ((b + (rim[2] - b) * edge) << 16) | ((g + (rim[1] - g) * edge) << 8) | (r + (rim[0] - r) * edge)) >>> 0
        }
      }
    }
  }
}

/** Distance between two places on the loop, the short way round. */
function apart(a: number, b: number) {
  const d = a < b ? b - a : a - b
  return d > 0.5 ? 1 - d : d
}
