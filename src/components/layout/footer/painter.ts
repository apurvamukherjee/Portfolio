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
      half a vein takes. `small` asks a chip for a smaller picture. */
  paint: (dye: Dye, width: number, height: number, line: number, small: boolean) => void
  destroy: () => void
}

/** Script a frame, and time between frames, in ms, that count as not keeping up. */
const SLOW_MS = 7
const SLOW_FRAME_MS = 22
const WATCH_MS = 800
const WATCH_FRAMES = 5

/** What one frame took: all its work, the painting's part of that, and the time since the frame before. */
interface Took {
  script: number
  picture: number
  gap: number
}

/**
 * Picks how the ink gets painted on this machine: at the screen's own sharpness by the graphics chip,
 * or softer by the processor where there is no chip or it gives up. Told how each frame went, it
 * moves on to something quicker when the painting is what holds the frames up.
 */
export function startPainting(loop: Uint8Array) {
  const soft = softPainter()
  const sharp = sharpPainter(() => {
    steps = steps.filter((s) => s.painter === soft)
    at = 0
  })
  let steps = [sharp, soft].flatMap((painter) => (painter ? [false, true].map((small) => ({ painter, small })) : []))
  let at = 0
  let watched: Took[] = []
  let cost = 0
  /** Time between frames before the chip got a smaller picture to paint. */
  let paceBefore = 0
  let chipIsFine = false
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
      // The processor has less to paint when there is less ink to carry.
      if (painter === soft && small) dye.coarsen()
      painter.paint(dye, width, height, line, small)
      return painter.canvas
    },
    frameTook(took: Took) {
      watched.push(took)
      if (watched.length < WATCH_FRAMES || watched.reduce((sum, f) => sum + f.gap, 0) < WATCH_MS) return
      // The middle one, so a hiccup somewhere else on the page doesn't count.
      const usual = (part: keyof Took) => watched.map((f) => f[part]).sort((a, b) => a - b)[watched.length >> 1]
      const drawing = usual('picture')
      const pace = usual('gap')
      cost = usual('script')
      watched = []
      if (steps[at].painter === soft) {
        if (cost > SLOW_MS && at < steps.length - 1) at++
      } else if (drawing > SLOW_MS) {
        // Script should hardly notice a real chip painting.
        at = steps.findIndex((s) => s.painter === soft)
      } else if (paceBefore && pace > paceBefore * 0.92) {
        // Less to paint didn't help, so something else on the page is late.
        at = 0
        paceBefore = 0
        chipIsFine = true
      } else if (!chipIsFine && cost <= SLOW_MS && pace > SLOW_FRAME_MS) {
        paceBefore = pace
        at++
      }
    },
    destroy() {
      sharp?.destroy()
      soft.destroy()
    },
  }
}
