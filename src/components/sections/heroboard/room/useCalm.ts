import { useEffect, useState } from 'react'
import { read, session, write } from '../case/store'

const CALM = 'board-calm'
const FRAMES = 90
/** Slower than about 37 frames a second for most of the look. */
const TOO_SLOW_MS = 27

/**
 * Whether to show the calm version of the room: no falling rain, dust, train or swaying paper. A
 * weak device gets it from the start. Any other is timed for a second and a half once everything is
 * up, and gets it if it can't keep pace. The answer holds for the rest of the visit.
 */
export function useCalm(ready: boolean) {
  const [calm, setCalm] = useState(() => {
    const nav = navigator as Navigator & { deviceMemory?: number }
    return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || read(session, CALM) === '1'
  })
  useEffect(() => {
    if (calm || !ready || read(session, CALM)) return
    let raf = 0
    let last = 0
    const gaps: number[] = []
    const tick = (now: number) => {
      if (last) gaps.push(now - last)
      last = now
      if (gaps.length < FRAMES) {
        raf = requestAnimationFrame(tick)
        return
      }
      const slow = gaps.sort((a, b) => a - b)[FRAMES / 2] > TOO_SLOW_MS
      write(session, CALM, slow ? '1' : '0')
      if (slow) setCalm(true)
    }
    const id = window.setTimeout(() => (raf = requestAnimationFrame(tick)), 2600)
    return () => {
      window.clearTimeout(id)
      cancelAnimationFrame(raf)
    }
  }, [calm, ready])
  return calm
}
