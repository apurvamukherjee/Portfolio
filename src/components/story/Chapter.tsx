import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { appleEase } from '../../lib/motion'

interface ChapterProps {
  /** The chapter's place in the 3D story (1..6, after the hero). */
  index: number
  /** As the reader sees it: the hero is chapter 01, so these run 02..07. */
  number: string
  title: string
  line: string
  /** Where the title card's words sit, opposite the figure. */
  side: 'left' | 'right' | 'center'
  children: ReactNode
}

/**
 * One chapter of the story: a title card that holds the screen while the figure turns to its
 * new pose, then the chapter's own section scrolling up over it.
 */
export function Chapter({ index, number, title, line, side, children }: ChapterProps) {
  const reduced = useReducedMotion()
  return (
    <div data-chapter={index} className={`chapter chapter-${side}`}>
      <div className="chapter-card">
        <motion.div
          className="chapter-card-inner"
          initial={reduced ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ amount: 0.6, margin: '0px 0px -10% 0px' }}
          transition={{ duration: 0.8, ease: appleEase }}
        >
          <p className="chapter-card-eyebrow font-mono">
            <span className="text-accent">chapter {number}</span>
            <span aria-hidden className="chapter-card-rule" />
          </p>
          <p className="chapter-card-title">{title}</p>
          <p className="chapter-card-line">{line}</p>
        </motion.div>
      </div>
      <div className="chapter-body">{children}</div>
    </div>
  )
}
