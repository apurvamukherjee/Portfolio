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

const INKS = 512
const WETS = 48
const VEINS = 4
/** How much of the loop two inks take to run into each other. */
const JOIN = 0.018
/** Below this wetness a cell is dry and shows the letter itself; above WET it is solid ink. */
const DRY = 0.05
const WET = 0.2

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

/** Every colour a pixel can take, by vein strength, wetness and ink, so painting is one look-up a pixel. */
export function inkTable(theme: Theme): Uint32Array {
  const light = theme === 'light'
  const table = new Uint32Array(INKS * WETS * VEINS)
  // Dye gathers at the edge of a wet patch: a hot rim at night, a dark tide line by day.
  const rim: Rgb = light ? [70, 8, 14] : [255, 206, 150]
  for (let i = 0; i < INKS; i++) {
    const { colour, seam } = inkAt(i / INKS, light)
    for (let v = 0; v < VEINS; v++) {
      const dark = 1 - 0.72 * seam * (v / (VEINS - 1))
      for (let w = 0; w < WETS; w++) {
        const wet = (w / (WETS - 1)) * WET
        const alpha = smooth(DRY, 0.11, wet)
        const edge = 0.6 * (1 - smooth(0.09, WET, wet))
        const c = colour.map((x, k) => Math.round(x * dark * (1 - edge) + rim[k] * edge))
        table[(v * WETS + w) * INKS + i] = ((Math.round(alpha * 255) << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0
      }
    }
  }
  return table
}

/** The colour at a place on the loop, and how close it is to the seam between two inks. */
function inkAt(at: number, light: boolean) {
  let from = 0
  let k = 0
  while (k < INK_COUNT - 1 && at >= from + INK[k].share) from += INK[k++].share
  const tone = (n: number) => INK[n % INK_COUNT][light ? 'day' : 'night']
  const before = at - from
  const after = from + INK[k].share - at
  const [other, gap] = before < after ? [tone(k + INK_COUNT - 1), before] : [tone(k + 1), after]
  const mix = 0.5 * (1 - smooth(0, JOIN / 2, gap))
  return {
    colour: tone(k).map((c, i) => c + (other[i] - c) * mix),
    seam: 1 - smooth(0, JOIN * 0.8, gap),
  }
}

/** Paints a coarse, unveined copy of the dye, one pixel for every `step` cells: the light the ink
    throws on the wall behind the letters. */
export function paintGlow(dye: Dye, table: Uint32Array, out: Uint32Array, width: number, height: number, step: number) {
  for (let y = 0; y < height; y++) {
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
      const colour = table[(WETS - 1) * INKS + ((turns(ix, iy) * INKS) & (INKS - 1))]
      const alpha = Math.min(255, (wet / (step * step)) * 255)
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

/** Paints the dye into `out` (RGBA), blending between cells and inking a dark vein where two colours
    meet sharply. Where they drift into each other slowly there is no vein, only the blend. */
export function paintDye(dye: Dye, table: Uint32Array, out: Uint32Array, width: number, height: number) {
  const { cols, rows, wet, inkX, inkY } = dye
  const sx = (cols - 1) / width
  const sy = (rows - 1) / height
  // One paint pixel's change in ink that counts as a full-strength vein.
  const sharp = (VEINS - 1) / 0.012
  const wets = (WETS - 1) / WET
  const above = new Float32Array(width)
  for (let y = 0; y < height; y++) {
    const gy = (y + 0.5) * sy
    const j = gy | 0
    const fy = gy - j
    const row = j * cols
    let left = 0
    for (let x = 0; x < width; x++) {
      const gx = (x + 0.5) * sx
      const i = gx | 0
      const fx = gx - i
      const k = row + i
      const a = (1 - fx) * (1 - fy)
      const b = fx * (1 - fy)
      const c = (1 - fx) * fy
      const d = fx * fy
      const w = wet[k] * a + wet[k + 1] * b + wet[k + cols] * c + wet[k + cols + 1] * d
      const at = y * width + x
      if (w < DRY) {
        out[at] = 0
        continue
      }
      const n = turns(
        inkX[k] * a + inkX[k + 1] * b + inkX[k + cols] * c + inkX[k + cols + 1] * d,
        inkY[k] * a + inkY[k + 1] * b + inkY[k + cols] * c + inkY[k + cols + 1] * d,
      )
      const across = n - left
      const down = n - above[x]
      left = above[x] = n
      const steep = ((across < 0 ? -across : across) + (down < 0 ? -down : down)) * sharp
      const vein = steep >= VEINS - 1 ? VEINS - 1 : steep | 0
      const level = w >= WET ? WETS - 1 : (w * wets) | 0
      out[at] = table[(vein * WETS + level) * INKS + ((n * INKS) & (INKS - 1))]
    }
  }
}
