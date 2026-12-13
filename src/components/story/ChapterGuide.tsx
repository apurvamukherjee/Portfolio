import { useEffect, useState, type RefObject } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { appleEase } from '../../lib/motion'
import { docTop, scrollToY } from '../../lib/smoothScroll'

interface Stop {
  number: string
  title: string
  el: HTMLElement | null
}

/**
 * Where you are in the story, and a way to jump. On wide screens a quiet column of ticks down the
 * right edge, the current one labelled; on phones a small pill under the nav bar that names the
 * chapter you're in and takes you to the next one when tapped.
 */
export function ChapterGuide({ flowRef }: { flowRef: RefObject<HTMLElement | null> }) {
  const reduced = useReducedMotion()
  const [stops, setStops] = useState<Stop[]>([])
  const [active, setActive] = useState(0)
  const [inStory, setInStory] = useState(false)

  // Read the chapters from the page: each one carries its number and title.
  useEffect(() => {
    const flow = flowRef.current
    if (!flow) return
    const read = () => {
      const found: Stop[] = [{ number: '01', title: 'Hello', el: null }]
      flow.querySelectorAll<HTMLElement>('[data-chapter]').forEach((el) => {
        found.push({ number: el.dataset.number ?? '', title: el.dataset.title ?? '', el })
      })
      setStops(found)
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(flow)
    return () => ro.disconnect()
  }, [flowRef])

  // Which chapter holds the middle of the screen. Tops are measured on resize, not per frame.
  useEffect(() => {
    const flow = flowRef.current
    if (!flow || stops.length < 2) return
    let tops: number[] = []
    let end = 0
    let frame = 0
    const measure = () => {
      tops = stops.map((s) => (s.el ? docTop(s.el) : 0))
      end = docTop(flow) + flow.offsetHeight
      update()
    }
    const update = () => {
      frame = 0
      const mid = window.scrollY + window.innerHeight * 0.5
      let i = 0
      for (let k = tops.length - 1; k >= 0; k--) {
        if (mid >= tops[k]) {
          i = k
          break
        }
      }
      setActive(i)
      // Shown once the first chapter holds the screen, gone again by the footer.
      setInStory(i >= 1 && mid < end)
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
  }, [flowRef, stops])

  if (stops.length < 2) return null
  const go = (i: number) => {
    const s = stops[i]
    scrollToY(s?.el ? docTop(s.el) : 0)
  }
  const current = stops[active]
  const next = stops[active + 1]

  return (
    <>
      <nav aria-label="Chapters" className={`chapter-rail ${inStory ? 'is-on' : ''}`}>
        <ol>
          {stops.map((s, i) => (
            <li key={s.number}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === active ? 'step' : undefined}
                className={i === active ? 'is-active' : i < active ? 'is-past' : ''}
              >
                <span className="chapter-rail-label">
                  <span className="text-accent">{s.number}</span> {s.title}
                </span>
                <span aria-hidden className="chapter-rail-tick" />
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <AnimatePresence>
        {inStory && current && (
          <motion.button
            type="button"
            className="chapter-pill font-mono"
            onClick={() => go(next ? active + 1 : 0)}
            aria-label={next ? `Chapter ${current.number}, ${current.title}. Go to the next chapter, ${next.title}` : 'Back to the top'}
            initial={reduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: appleEase }}
          >
            <span className="text-accent">{current.number}</span>
            <span className="text-muted">/0{stops.length}</span>
            <span className="chapter-pill-title">{current.title}</span>
            <span aria-hidden className="chapter-pill-bar">
              <span style={{ transform: `scaleX(${(active + 1) / stops.length})` }} />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  )
}
