import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion'
import { useFinePointer } from '../../hooks/useFinePointer'
import { useScrolled } from '../../hooks/useScrolled'
import { iosSpring, pointerSpring } from '../../lib/motion'
import { Head, Marker, Pin, Print } from './LogoArt'

// Each click says the next line. After the hello they give away the site's hidden features.
const LINES = [
  "Hey! I'm Apurva",
  'psst — press ⌘K',
  'the notch up there plays music',
  'type sudo anywhere',
  'ok ok, that tickles',
]

// Pointer distance (px) at which the head is turned as far as it goes.
const LOOK_RANGE = 420
// A photo on a pin: loose, and it takes a few swings to settle.
const PENDULUM = { stiffness: 130, damping: 6.5, mass: 0.7 }
const BLINK_MS = 5200

/**
 * The badge in the navbar: his photo, pinned up by the red string that runs down through the whole
 * page. It swings on its pin as the page scrolls. At the top of the page he sits still; once the
 * page has scrolled he comes alive, and his head and eyes follow the cursor. A click knocks the
 * photo, fires the flash and makes him talk, anywhere on the page.
 */
export function Logo() {
  const [clicks, setClicks] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const reduced = useReducedMotion()
  const fine = useFinePointer()
  const scrolled = useScrolled(12)
  const alive = fine && !reduced && scrolled
  const ref = useRef<HTMLButtonElement>(null)

  const lookX = useSpring(useMotionValue(0), pointerSpring)
  const lookY = useSpring(useMotionValue(0), pointerSpring)
  const rotateY = useTransform(lookX, [-1, 1], [-24, 24])
  const rotateX = useTransform(lookY, [-1, 1], [16, -16])
  const x = useTransform(lookX, [-1, 1], [-2.5, 2.5])
  const y = useTransform(lookY, [-1, 1], [-1.5, 1.5])
  const eyeX = useTransform(lookX, [-1, 1], [-22, 22])
  const eyeY = useTransform(lookY, [-1, 1], [-12, 12])

  const { scrollY } = useScroll()
  const swing = useSpring(useTransform(useVelocity(scrollY), [-2600, 2600], [-15, 15], { clamp: true }), PENDULUM)

  useEffect(() => {
    if (!alive) return
    const clamp = (v: number) => Math.max(-1, Math.min(1, v))
    const follow = (e: PointerEvent) => {
      const rect = ref.current?.getBoundingClientRect()
      if (!rect) return
      lookX.set(clamp((e.clientX - (rect.left + rect.width / 2)) / LOOK_RANGE))
      lookY.set(clamp((e.clientY - (rect.top + rect.height / 2)) / LOOK_RANGE))
    }
    // Faces forward again when the pointer leaves the page.
    const rest = () => {
      lookX.set(0)
      lookY.set(0)
    }
    window.addEventListener('pointermove', follow, { passive: true })
    document.documentElement.addEventListener('pointerleave', rest)
    return () => {
      window.removeEventListener('pointermove', follow)
      document.documentElement.removeEventListener('pointerleave', rest)
      // Back at the top: face forward and sit still on the pin.
      rest()
    }
  }, [alive, lookX, lookY])

  // A blink every few seconds. A timer and not a looping animation, which would keep the page painting.
  useEffect(() => {
    const badge = ref.current
    if (!badge || reduced) return
    let open = 0
    const id = window.setInterval(() => {
      if (document.hidden) return
      badge.dataset.blink = ''
      open = window.setTimeout(() => delete badge.dataset.blink, 130)
    }, BLINK_MS)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(open)
      delete badge.dataset.blink
    }
  }, [reduced])

  const play = () => {
    setClicks((c) => c + 1)
    setSpeaking(true)
  }
  const knocked = clicks > 0 && !reduced

  return (
    <button
      ref={ref}
      type="button"
      aria-label="Apurva's avatar — click and it talks"
      data-cursor="say hi"
      data-talking={speaking || undefined}
      onClick={play}
      className="logo-badge group relative block h-12 w-12 shrink-0 cursor-pointer rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-[7px] focus-visible:outline-accent md:h-14 md:w-14"
    >
      <span aria-hidden className="lg-lamp" />
      {speaking && (
        <span
          key={`say-${clicks}`}
          role="status"
          onAnimationEnd={() => setSpeaking(false)}
          className="animate-pop-up pointer-events-none absolute -top-2 left-[4.2rem] z-10 whitespace-nowrap"
        >
          <span className="lg-note">{LINES[(clicks - 1) % LINES.length]}</span>
        </span>
      )}

      <motion.span aria-hidden className="lg-hang" style={reduced ? undefined : { rotate: swing }}>
        {/* Keyed on the click count so every click replays the knock from the start. */}
        <motion.span
          key={`knock-${clicks}`}
          className="lg-tilt"
          animate={knocked ? { rotate: [0, 17, -11, 7, -4, 0] } : undefined}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        >
          <span className="lg-layer lg-shade">
            <Print />
          </span>
          <span className="lg-window">
            <motion.span
              className="lg-head"
              animate={knocked ? { y: [0, -6, 0], scaleY: [1, 1.08, 0.94, 1], scaleX: [1, 0.95, 1.05, 1] } : undefined}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            >
              <motion.span
                className={`lg-head ${!scrolled || alive || reduced ? '' : 'animate-headshake'}`}
                style={alive ? { rotateX, rotateY, x, y, transformPerspective: 260 } : undefined}
                whileHover={alive ? { scale: 1.08 } : undefined}
                transition={iosSpring}
              >
                <Head eyeX={eyeX} eyeY={eyeY} />
              </motion.span>
            </motion.span>
          </span>
          {clicks > 0 && <span className="lg-flash" />}
        </motion.span>
      </motion.span>
      <Pin />
      <Marker />
    </button>
  )
}
