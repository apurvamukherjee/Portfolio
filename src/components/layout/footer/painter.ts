import type { Dye } from './dye'
import { softPainter } from './softPainter'
import { sharpPainter } from './sharpPainter'

/** Paints the dye as flat inks with dark veins, into a canvas of its own. */
export interface InkPainter {
  readonly name: 'sharp' | 'soft'
  readonly canvas: HTMLCanvasElement
  /** The colours to use, from `inkLoop`. */
  setLoop: (loop: Uint8Array) => void
  /** `width` and `height` are the screen's own pixels under the picture, and `line` how many of them
      half a vein takes. `small` asks for a quicker, coarser picture. */
  paint: (dye: Dye, width: number, height: number, line: number, small: boolean) => void
  destroy: () => void
}

/** Script a frame, and time between frames, in ms, that count as not keeping up. */
const SLOW_MS = 7
const SLOW_FRAME_MS = 22
const WATCH_MS = 800

/**
 * Picks how the ink gets painted on this machine: at the screen's own sharpness by the graphics chip,
 * or softer by the processor where there is no chip or it gives up. Told how each frame went, it
 * steps down to something quicker when frames run late. If a step doesn't help, the painting wasn't
 * what held things up, so the better picture comes back and stays.
 */
export function startPainting(loop: Uint8Array) {
  const soft = softPainter()
  const sharp = sharpPainter(() => {
    steps = steps.filter((s) => s.painter === soft)
    at = 0
  })
  let steps = [sharp, soft].flatMap((painter) => (painter ? [false, true].map((small) => ({ painter, small })) : []))
  let at = 0
  let watch = { frames: 0, script: 0, time: 0 }
  let cost = 0
  let before: { cost: number; pace: number } | null = null
  let settled = false
  sharp?.setLoop(loop)
  soft.setLoop(loop)

  return {
    get name() {
      return steps[at].painter.name
    },
    /** Even the quickest painting takes too much of a frame. */
    get late() {
      return cost > SLOW_MS * 1.5
    },
    setLoop(next: Uint8Array) {
      sharp?.setLoop(next)
      soft.setLoop(next)
    },
    paint(dye: Dye, width: number, height: number, line: number) {
      const { painter, small } = steps[at]
      painter.paint(dye, width, height, line, small)
      return painter.canvas
    },
    /** `script` is what the last frame's work took and `gap` how long after the one before it came. */
    frameTook(script: number, gap: number) {
      // A long gap is the tab coming back or something else loading, not a slow picture.
      if (settled || gap > 250) return
      watch.frames++
      watch.script += script
      watch.time += gap
      if (watch.time < WATCH_MS || watch.frames < 6) return
      cost = watch.script / watch.frames
      const pace = watch.time / watch.frames
      watch = { frames: 0, script: 0, time: 0 }
      if (before && cost > before.cost * 0.92 && pace > before.pace * 0.92) {
        at = Math.max(0, at - 1)
        settled = true
      } else if (at < steps.length - 1 && (cost > SLOW_MS || pace > SLOW_FRAME_MS)) {
        before = { cost, pace }
        at++
      } else settled = at > 0
    },
    destroy() {
      sharp?.destroy()
      soft.destroy()
    },
  }
}
