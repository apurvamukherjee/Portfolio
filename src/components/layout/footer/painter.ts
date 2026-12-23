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
      half a vein takes. `ease` is 0 for the best picture, then 1 and 2 for quicker ones. */
  paint: (dye: Dye, width: number, height: number, line: number, ease: number) => void
  destroy: () => void
}

/** At the screen's own sharpness where there is a graphics chip to do it, and a softer picture worked
    out by the processor where there isn't. If the chip gives up later on, `replace` gets the soft one. */
export function createPainter(replace: (next: InkPainter) => void): InkPainter {
  return sharpPainter(() => replace(softPainter())) ?? softPainter()
}
