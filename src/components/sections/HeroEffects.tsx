import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

const GLYPHS = '!<>-_\\/[]{}=+*^?#01'
const SCRAMBLE_MS = 650

/**
 * Text that "decodes" from random glyphs into itself: once when `play` turns true (after `delay`
 * ms), and again on every hover. The real text keeps its place in the layout and the scramble is
 * drawn over it, so even in a proportional font the line never reflows.
 */
export function ScrambleText({
  text,
  play = false,
  delay = 0,
  className = '',
}: {
  text: string
  play?: boolean
  delay?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  const [out, setOut] = useState(text)
  const raf = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const run = useCallback(() => {
    if (reduced) return
    cancelAnimationFrame(raf.current)
    const t0 = performance.now()
    const duration = Math.max(SCRAMBLE_MS, text.length * 28)
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const settled = Math.floor(p * text.length)
      setOut(
        [...text]
          .map((ch, i) => (i < settled || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      )
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [reduced, text])

  useEffect(() => {
    if (play) timer.current = setTimeout(run, delay)
    return () => {
      clearTimeout(timer.current)
      cancelAnimationFrame(raf.current)
    }
  }, [play, delay, run])

  return (
    <span className={`relative inline-block whitespace-nowrap ${className}`} onPointerEnter={run}>
      {/* The real words: they set the size and are what screen readers announce and what gets copied.
          Drawn transparent so only the overlay shows; selection colours them back in. */}
      <span className="text-transparent selection:text-white">{text}</span>
      <span aria-hidden className="pointer-events-none absolute left-0 top-0 select-none">
        {out}
      </span>
    </span>
  )
}

/** An inline tech name: lights up in its brand colour with an underline that draws in on hover. */
export function TechWord({ children, color, play, delay }: { children: string; color: string; play?: boolean; delay?: number }) {
  return (
    <span className="tech-word cursor-default font-medium text-ink/85" style={{ ['--brand' as string]: color }}>
      <ScrambleText text={children} play={play} delay={delay} />
    </span>
  )
}
