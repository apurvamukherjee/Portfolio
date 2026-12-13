import { useEffect, useRef, type RefObject } from 'react'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => {
  const t = clamp01(v)
  return t * t * (3 - 2 * t)
}

/** How far down the screen the reading line sits: a chapter is "current" once its top passes it. */
const LINE = 0.65
/** The camera holds a chapter's pose for most of it and moves on to the next one near its end. */
const MOVE_FROM = 0.72

/**
 * Tracks the reader through the story's chapters: every element under `flowRef` with a
 * `data-chapter` attribute, in order. Reports `pos` (0 in the hero, 1..n in the chapters, with
 * the fraction easing toward the next chapter near the end of each one) and `local`, how far
 * through the current chapter the reading line is.
 *
 * Positions are measured once and again on resize, so scrolling reads no layout.
 */
export function useChapters(
  flowRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  onChange: (pos: number, local: number) => void,
) {
  const cb = useRef(onChange)
  cb.current = onChange

  useEffect(() => {
    const flow = flowRef.current
    if (!enabled || !flow) return
    let tops: number[] = []
    let heights: number[] = []
    let vh = window.innerHeight
    let frame = 0

    const update = () => {
      frame = 0
      const line = window.scrollY + vh * LINE
      let pos = 0
      let local = 0
      for (let i = tops.length - 1; i >= 0; i--) {
        if (line < tops[i]) continue
        local = clamp01((line - tops[i]) / Math.max(1, heights[i]))
        const last = i === tops.length - 1
        pos = i + 1 + (last ? 0 : smooth((local - MOVE_FROM) / (1 - MOVE_FROM)))
        break
      }
      // Ease out of the hero over the half screen before the first chapter reaches the line.
      if (pos === 0 && tops.length) {
        const lead = vh * 0.5
        pos = smooth((line - (tops[0] - lead)) / lead)
      }
      cb.current(pos, local)
    }
    const measure = () => {
      vh = window.innerHeight
      tops = []
      heights = []
      flow.querySelectorAll<HTMLElement>('[data-chapter]').forEach((el) => {
        const r = el.getBoundingClientRect()
        tops.push(r.top + window.scrollY)
        heights.push(r.height)
      })
      update()
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(flow)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
    }
  }, [enabled, flowRef])
}
