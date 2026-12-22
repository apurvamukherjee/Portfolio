import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { iosSpring } from '../../lib/motion'
import { TbFileDescription } from 'react-icons/tb'
import { site } from '../../data/site'
import { useIsScrolling } from '../../hooks/useIsScrolling'
/**
 * A keycap-style button in the site's red/black palette — stamps like a hanko seal when clicked.
 * Shown at every breakpoint (MobileMenu also carries its own `</Resume>` link, but this floating
 * one now stays visible underneath it too). Fades and shrinks slightly while the page is actively
 * scrolling, so it doesn't stay fully opaque over whatever briefly passes underneath it.
 */
export function FloatingResumeButton() {
  const [stamped, setStamped] = useState(false)
  const isScrolling = useIsScrolling()
  const reduced = useReducedMotion()

  return (
    <motion.a
      href={site.resumeHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open resume PDF"
      onClick={() => setStamped(true)}
      whileHover={{ y: -3 }}
      whileTap={{ y: 3 }}
      animate={{ opacity: isScrolling ? 0.4 : 1, scale: reduced ? 1 : isScrolling ? 0.85 : 1 }}
      transition={iosSpring}
      className={`corner-float fixed z-40 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-black bg-gradient-to-b sm:h-16 sm:w-16 sm:rounded-2xl from-accent to-accent-deep ${isScrolling ? 'pointer-events-none' : ''}`}
      style={{
        boxShadow: '0 4px 0 0 #1a0000, 0 10px 20px var(--color-shadow)',
        bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
        left: 'max(1.25rem, env(safe-area-inset-left))',
      }}
    >
      <span className="relative flex h-8 w-8 items-center sm:h-11 sm:w-11 justify-center rounded-full border-2 border-white/70 text-white">
        <TbFileDescription size={18} />
        <AnimatePresence>
          {stamped && (
            <motion.span
              initial={{ opacity: 0.6, scale: 0.6 }}
              animate={{ opacity: 0, scale: 1.8 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              onAnimationComplete={() => setStamped(false)}
              className="absolute inset-0 rounded-full border-2 border-white"
            />
          )}
        </AnimatePresence>
      </span>
    </motion.a>
  )
}
