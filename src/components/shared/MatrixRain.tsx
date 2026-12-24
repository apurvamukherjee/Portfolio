import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Theme } from '../../hooks/useTheme'

const LETTERS = 'アカサタナハマヤラワ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const FRAME_INTERVAL_MS = 40
const UNLOCKED_FRAME_INTERVAL_MS = 28
// The rain belongs to the hero. It is gone by the time body text starts, so it never sits behind copy.
const FADE_OVER_VIEWPORTS = 0.85

interface MatrixRainProps {
  theme: Theme
  /** Konami code: classic green rain, a little faster, shown even in light mode. */
  unlocked: boolean
}

/**
 * The falling-code background is a dark-mode signature — its fade trail continuously
 * layers translucent black, which reads fine on a black canvas but fights a light
 * background over time. So it only animates in dark mode; light mode gets a static,
 * non-animated backdrop instead: a faint dot grid on warm paper with two soft colour washes.
 */
export function MatrixRain({ theme, unlocked }: MatrixRainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const active = (theme === 'dark' || unlocked) && !reduced
  // Read inside the draw loop, so toggling the palette never restarts the animation.
  const unlockedRef = useRef(unlocked)
  unlockedRef.current = unlocked
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let fontSize = window.innerWidth < 768 ? 13 : 14
    let isMobile = window.innerWidth < 768
    let drops: number[] = []
    let rafId = 0
    let lastTime = 0
    let shown = ''
    // The hero is solid and fills the first screen, so until someone scrolls nobody can see this.
    let covered = false

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      isMobile = window.innerWidth < 768
      fontSize = isMobile ? 13 : 14
      const columns = Math.ceil(canvas.width / fontSize)
      drops = Array.from({ length: columns }, () => Math.floor((Math.random() * canvas.height) / fontSize))
    }
    resize()

    const look = () => {
      const hero = document.getElementById('home')?.getBoundingClientRect()
      covered = hero !== undefined && hero.top <= 1 && hero.bottom >= window.innerHeight - 1
      if (!covered && !rafId) rafId = requestAnimationFrame(draw)
    }

    const draw = (time: number) => {
      rafId = covered ? 0 : requestAnimationFrame(draw)
      if (covered) return
      const green = unlockedRef.current
      // Every frame, not every tick, so the fade tracks the scroll smoothly.
      const fade = green ? 1 : Math.max(0, 1 - window.scrollY / (window.innerHeight * FADE_OVER_VIEWPORTS))
      const opacity = String(fade * (isMobile ? 0.9 : 0.7))
      if (opacity !== shown) canvas.style.opacity = shown = opacity
      if (fade === 0) return
      if (time - lastTime < (green ? UNLOCKED_FRAME_INTERVAL_MS : FRAME_INTERVAL_MS)) return
      lastTime = time
      step(green)
    }

    const step = (green: boolean) => {
      // Light mode only ever runs unlocked; fading toward the paper colour keeps text readable.
      const light = themeRef.current === 'light'
      ctx.fillStyle = light ? 'rgba(242, 237, 228, 0.08)' : isMobile ? 'rgba(0, 0, 0, 0.05)' : 'rgba(0, 0, 0, 0.06)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = green ? (light ? '#1f9d4c' : '#00d04a') : isMobile ? '#7a0505' : '#4a0303'
      ctx.font = `${fontSize}px monospace`

      for (let i = 0; i < drops.length; i++) {
        const char = LETTERS[Math.floor(Math.random() * LETTERS.length)]
        ctx.fillText(char, i * fontSize, drops[i] * fontSize)
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0
        }
        drops[i]++
      }
    }
    // Already falling by the time it comes into view.
    for (let i = 0; i < 24; i++) step(unlockedRef.current)
    look()

    const onResize = () => {
      resize()
      look()
    }
    window.addEventListener('scroll', look, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', look)
      window.removeEventListener('resize', onResize)
    }
  }, [active])

  const toast = (
    <AnimatePresence>
      {unlocked && (
        <motion.p
          role="status"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: reduced ? 0 : 0.25 }}
          className="pointer-events-none fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 whitespace-nowrap rounded-full border border-[#00d04a]/40 bg-black/80 px-4 py-2 font-mono text-xs text-[#00d04a]"
        >
          ↑↑↓↓←→←→BA — welcome to the real Matrix
        </motion.p>
      )}
    </AnimatePresence>
  )

  if (!active) {
    return (
      <>
        <div className={`fixed inset-0 -z-10 bg-surface ${theme === 'light' ? 'paper-bg' : ''}`} aria-hidden>
          {theme === 'light' && (
            <>
              <span className="paper-glow paper-glow-a" />
              <span className="paper-glow paper-glow-b" />
            </>
          )}
        </div>
        {toast}
      </>
    )
  }

  return (
    <>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 -z-10" aria-hidden />
      {toast}
    </>
  )
}
