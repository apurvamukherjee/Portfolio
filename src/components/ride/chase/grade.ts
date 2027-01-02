import type { Grade } from './stage'

/** How much of it a machine is asked to draw, and who watches whether it keeps up. */

const FULL: Grade = { tile: 1024, lamps: 2, samples: 4, taps: 8, bloom: 6, mirror: true, rings: true, signs: 1, decal: 1, pixels: 2.1e6, puffs: 150, drops: 420, marks: 900 }
/** Phones, tablets, and whatever has little memory. */
const LIGHT: Grade = { tile: 512, lamps: 1, samples: 2, taps: 5, bloom: 5, mirror: true, rings: true, signs: 0.6, decal: 0.75, pixels: 0.95e6, puffs: 90, drops: 190, marks: 600 }

export function pickGrade(): Grade {
  const small = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8
  return small || memory < 4 ? LIGHT : FULL
}

/** A frame longer than this is one too long; shorter than that there is room for more. */
const LATE_MS = 18.6
const EASY_MS = 12.5
const LEAST = 0.45
const ROUND = 36

/**
 * Keeps the picture smooth by making it coarser, never by leaving frames out. `share` is how much of the
 * width and height is drawn. If fewer pixels don't make it faster then pixels are not what holds it up (a phone
 * that saves its battery draws thirty a second whatever you ask), and it gives them back.
 */
export function startPacer(first: number, onShare: (share: number) => void) {
  let share = first
  let sum = 0
  let count = 0
  let before = 0
  let was = share
  let useless = 0
  let calm = 0
  const go = (next: number) => {
    was = share
    share = Math.min(1, Math.max(LEAST, next))
    if (share !== was) onShare(share)
  }
  return {
    get share() {
      return share
    },
    frame(ms: number) {
      // A tab that was away is not a slow one.
      if (ms > 250) return
      sum += ms
      if (++count < ROUND) return
      const mean = sum / count
      sum = count = 0
      if (before && mean > before * 0.93 && mean > LATE_MS) {
        if (++useless > 1 || share <= LEAST) {
          // It was never the pixels. What he had at first, and no more asking.
          calm = -Infinity
          go(first)
          return
        }
      } else if (before) useless = 0
      before = 0
      if (calm === -Infinity) return
      if (mean > LATE_MS && share > LEAST) {
        before = mean
        calm = 0
        go(share * Math.max(0.72, Math.sqrt(16 / mean)))
      } else if (mean < EASY_MS && share < 1 && ++calm > 6) {
        calm = 0
        go(share * 1.12)
      }
    },
  }
}
