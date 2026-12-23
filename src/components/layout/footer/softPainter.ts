import { INK_STRIDE, type Dye } from './dye'
import { DRY, INK_COUNT, JOINS, LOOP, turns } from './inks'
import type { InkPainter } from './painter'

/** How fast the ink changes from one painted pixel to the next, in steps of STEEP of the loop. */
const LEVELS = 16
const STEEP = 0.005
/** From DAMP a cell is all ink; under WET it still has a dark rim. */
const DAMP = 0.11
const WET = 0.17

/** The picture worked out by the processor, a pixel or two to an ink cell, for the canvas to stretch. */
export function softPainter(): InkPainter {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  let colours = new Uint32Array(LOOP * LEVELS)
  let picture = new ImageData(1, 1)
  return {
    name: 'soft',
    canvas,
    setLoop(loop) {
      colours = veined(loop)
    },
    paint(dye, _width, _height, _line, small) {
      const detail = small ? 1 : 2
      const w = (dye.inkCols - 1) * detail
      const h = (dye.inkRows - 1) * detail
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        picture = new ImageData(w, h)
      }
      paintDye(dye, colours, new Uint32Array(picture.data.buffer), detail)
      ctx?.putImageData(picture, 0, 0)
    },
    destroy() {},
  }
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * Two inks meet in a join with a dark vein along it. The table holds the join at sixteen widths, one
 * for each steepness, so it always comes out about as wide on screen, with smooth edges: steep means
 * the seam is crossed in a pixel or two, shallow means the inks are drifting apart slowly.
 */
function veined(loop: Uint8Array): Uint32Array<ArrayBuffer> {
  const colours = new Uint32Array(LOOP * LEVELS)
  for (let level = 0; level < LEVELS; level++) {
    const pixel = (level + 0.5) * STEEP
    const vein = level === 0 ? 0.35 : 0.78
    let k = 0
    for (let i = 0; i < LOOP; i++) {
      const at = i / LOOP
      while (k < INK_COUNT - 1 && at >= JOINS[k + 1]) k++
      const gap = Math.min(at - JOINS[k], (JOINS[k + 1] ?? 1) - at)
      const dark = 1 - vein * (1 - smooth(pixel * 0.35, pixel * 1.5, gap))
      const [r, g, b] = [0, 1, 2].map((n) => Math.round(loop[i * 4 + n] * dark))
      colours[level * LOOP + i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
    }
  }
  return colours
}

/** Paints the dye into `out` (RGBA), `detail` pixels to a cell each way, blending between cells. */
function paintDye(dye: Dye, colours: Uint32Array, out: Uint32Array, detail: number) {
  const { inkCols, inkRows, ink } = dye
  const above = new Float32Array((inkCols - 1) * detail)
  const row = inkCols * INK_STRIDE
  let at = 0
  for (let j = 0; j < inkRows - 1; j++) {
    for (let v = 0; v < detail; v++) {
      const fy = (v + 0.5) / detail
      let left = 0
      let x = 0
      for (let i = 0; i < inkCols - 1; i++) {
        const k = j * row + i * INK_STRIDE
        const m = k + row
        const w0 = ink[k] + (ink[m] - ink[k]) * fy
        const w1 = ink[k + 4] + (ink[m + 4] - ink[k + 4]) * fy
        if (w0 < DRY && w1 < DRY) {
          for (let u = 0; u < detail; u++) out[at++] = 0
          x += detail
          continue
        }
        const x0 = ink[k + 1] + (ink[m + 1] - ink[k + 1]) * fy
        const x1 = ink[k + 5] + (ink[m + 5] - ink[k + 5]) * fy
        const y0 = ink[k + 2] + (ink[m + 2] - ink[k + 2]) * fy
        const y1 = ink[k + 6] + (ink[m + 6] - ink[k + 6]) * fy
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
          const colour = colours[level * LOOP + ((n * LOOP) & (LOOP - 1))]
          if (w >= WET) {
            out[at] = colour
            continue
          }
          const alpha = w >= DAMP ? 255 : ((w - DRY) / (DAMP - DRY)) * 255
          const lit = w <= DAMP ? 0.4 : 0.4 + (0.6 * (w - DAMP)) / (WET - DAMP)
          out[at] = ((alpha << 24) | ((((colour >> 16) & 255) * lit) << 16) | ((((colour >> 8) & 255) * lit) << 8) | ((colour & 255) * lit)) >>> 0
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
