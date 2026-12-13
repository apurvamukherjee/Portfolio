import { motion, useReducedMotion } from 'framer-motion'
import { appleEase, fadeUp, viewportOnce, withMotionPreference } from '../../lib/motion'

interface SectionHeadingProps {
  tag: string
  /** Chapter number, 1-based. Drawn as a kanji numeral: the one Japanese mark every section carries. */
  index: number
  /** One plain line in my own words above the title. The chapter card already gives the number. */
  kicker?: string
}

const KANJI = ['一', '二', '三', '四', '五', '六', '七']

/**
 * A chapter title in the hero's language: an optional one-line kicker, the `</Tag>` title, a rule that draws
 * in, and a big outlined kanji numeral sitting behind it like a film title card.
 */
export function SectionHeading({ tag, index, kicker }: SectionHeadingProps) {
  const reduced = useReducedMotion()
  const kanji = KANJI[index - 1]

  return (
    <motion.div
      className="section-heading relative flex w-full min-w-0 flex-col gap-2"
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      variants={withMotionPreference(fadeUp, reduced)}
    >
      {kanji && (
        <span aria-hidden className="section-kanji">
          {kanji}
        </span>
      )}
      {kicker && <p className="relative font-mono text-xs text-muted">{kicker}</p>}
      <div className="relative flex w-full min-w-0 items-center gap-4">
        <h2 className="flex-shrink-0 text-3xl font-semibold tracking-[-0.02em] text-gradient-accent md:text-5xl">{`</${tag}>`}</h2>
        <motion.span
          aria-hidden
          className="h-px min-w-[1.5rem] max-w-72 flex-1 origin-left bg-gradient-to-r from-accent via-accent-deep to-transparent"
          initial={reduced ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={viewportOnce}
          transition={{ duration: 1.1, ease: appleEase, delay: 0.15 }}
        />
      </div>
    </motion.div>
  )
}
