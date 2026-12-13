import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { appleEase } from '../../lib/motion'
import { docTop, scrollToY } from '../../lib/smoothScroll'

interface ChapterProps {
  /** The chapter's place in the 3D story (1..6, after the hero). */
  index: number
  /** As the reader sees it: the hero is chapter 01, so these run 02..07. */
  number: string
  title: string
  line: string
  /** Where the title card's words sit, opposite the figure. */
  side: 'left' | 'right' | 'center'
  /** The next chapter's title, for the cue at the end of this one. */
  next?: string
  children: ReactNode
}

/** Each line of a title card comes up a beat after the one above it, like credits. */
const rise = {
  hidden: { opacity: 0, y: 22, filter: 'blur(6px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.75, ease: appleEase } },
}

/**
 * One chapter of the story: a title card that holds the screen while the figure turns to its
 * new pose, then the chapter's own section scrolling up over it.
 */
export function Chapter({ index, number, title, line, side, next, children }: ChapterProps) {
  const reduced = useReducedMotion()
  return (
    <div data-chapter={index} data-number={number} data-title={title} className={`chapter chapter-${side}`}>
      <div className="chapter-card">
        <motion.div
          className="chapter-card-inner"
          initial={reduced ? false : 'hidden'}
          whileInView="shown"
          viewport={{ amount: 0.6, margin: '0px 0px -10% 0px' }}
          transition={{ staggerChildren: 0.09 }}
        >
          <motion.p className="chapter-card-eyebrow font-mono" variants={rise}>
            <span className="text-accent">chapter {number}</span>
            <motion.span
              aria-hidden
              className="chapter-card-rule"
              variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1, transition: { duration: 1, ease: appleEase, delay: 0.1 } } }}
            />
          </motion.p>
          <motion.p className="chapter-card-title" variants={rise}>
            {title}
          </motion.p>
          <motion.p className="chapter-card-line" variants={rise}>
            {line}
          </motion.p>
        </motion.div>
      </div>
      <div className="chapter-body">
        {children}
        {next && (
          <div className="chapter-next">
            <button
              type="button"
              className="chapter-next-btn font-mono"
              onClick={() => {
                const el = document.querySelector(`[data-chapter="${index + 1}"]`)
                if (el) scrollToY(docTop(el))
              }}
            >
              <span className="text-muted">next</span>
              <span className="chapter-next-rule" aria-hidden />
              <span className="text-ink">{next}</span>
              <span aria-hidden className="chapter-next-arrow">↓</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
