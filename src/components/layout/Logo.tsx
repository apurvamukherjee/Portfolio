import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion'
import { useFinePointer } from '../../hooks/useFinePointer'
import { useScrolled } from '../../hooks/useScrolled'
import { iosSpring, pointerSpring } from '../../lib/motion'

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

/**
 * The bitmoji in the navbar, set in a round badge pinned to the header like a case photo: a
 * dark disc, a red-to-amber rim, a fine inner ring, a pushpin at the top and an "online" dot.
 * At the top of the page it sits still in its badge (only the rim warms on hover). Once the
 * page has scrolled it comes alive: its head turns to follow the cursor, it leans into fast
 * scrolling and perks up on hover. It hops and talks when clicked, anywhere on the page.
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
  const rotateX = useTransform(lookY, [-1, 1], [18, -18])
  const x = useTransform(lookX, [-1, 1], [-3, 3])
  const y = useTransform(lookY, [-1, 1], [-2, 2])

  const { scrollY } = useScroll()
  const lean = useSpring(useTransform(useVelocity(scrollY), [-2600, 2600], [-14, 14], { clamp: true }), pointerSpring)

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
      // Back at the top: face forward and sit still in the badge.
      rest()
    }
  }, [alive, lookX, lookY])

  const play = () => {
    setClicks((c) => c + 1)
    setSpeaking(true)
  }

  return (
    <button
      ref={ref}
      type="button"
      aria-label="Apurva's avatar — click and it talks"
      data-cursor="say hi"
      onClick={play}
      className="logo-badge group relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent md:h-14 md:w-14"
    >
      {/* The badge: disc, rim and inner ring. The photo sits inside it, clipped to the circle. */}
      <span aria-hidden className="logo-disc absolute inset-0 rounded-full" />
      {speaking && (
        <span
          key={`say-${clicks}`}
          role="status"
          onAnimationEnd={() => setSpeaking(false)}
          className="animate-pop-up pointer-events-none absolute -top-3 left-14 z-10 whitespace-nowrap rounded-full bg-surface px-3 py-1 font-mono text-sm text-accent shadow-card"
        >
          {LINES[(clicks - 1) % LINES.length]}
        </span>
      )}

      {/* Keyed on the click count so every click replays the hop from the start. */}
      <motion.span
        key={`hop-${clicks}`}
        className="logo-photo absolute inset-[3px] block origin-bottom overflow-hidden rounded-full"
        animate={clicks > 0 && !reduced ? { y: [0, -9, 0], scaleY: [1, 1.1, 0.9, 1], scaleX: [1, 0.94, 1.07, 1] } : undefined}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <motion.img
          src="/assets/img/bitmojee-removebg-preview.png"
          alt=""
          draggable={false}
          style={alive ? { rotateX, rotateY, x, y, rotate: lean, transformPerspective: 260 } : undefined}
          whileHover={alive ? { scale: 1.16 } : undefined}
          whileTap={alive ? { scale: 0.92 } : undefined}
          transition={iosSpring}
          className={`absolute bottom-0 left-1/2 h-[104%] w-[104%] max-w-none -translate-x-1/2 origin-bottom object-contain object-bottom ${!scrolled || alive || reduced ? '' : 'animate-headshake'}`}
        />
      </motion.span>
      <span aria-hidden className="logo-ring pointer-events-none absolute inset-[3px] rounded-full" />
      <span aria-hidden className="logo-pin pointer-events-none absolute left-1/2 top-[-3px] -translate-x-1/2" />
      <span aria-hidden className="logo-dot pointer-events-none absolute bottom-[1px] right-[1px]" />
    </button>
  )
}
