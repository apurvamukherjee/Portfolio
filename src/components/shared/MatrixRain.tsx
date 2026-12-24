import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Theme } from '../../hooks/useTheme'

const LETTERS = 'アカサタナハマヤラワ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const FRAME_INTERVAL_MS = 28

interface MatrixRainProps {
  theme: Theme
  /** Konami code: classic green rain over the whole building, in both themes. */
  unlocked: boolean
}

/**
 * The page's backdrop, and the Konami rain. The rooms are solid, so nothing falls behind them; once
 * unlocked the rain falls in front instead, blended so that only the letters show and the page under
 * it can still be read and used.
 */
export function MatrixRain({ theme, unlocked }: MatrixRainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const active = unlocked && !reduced
  // Read inside the draw loop, so toggling the palette never restarts the animation.
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let fontSize = 14
    let drops: number[] = []
    let rafId = 0
    let lastTime = 0

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      fontSize = window.innerWidth < 768 ? 13 : 14
      const columns = Math.ceil(canvas.width / fontSize)
      drops = Array.from({ length: columns }, () => Math.floor((Math.random() * canvas.height) / fontSize))
    }

    const draw = (time: number) => {
      rafId = requestAnimationFrame(draw)
      if (time - lastTime < FRAME_INTERVAL_MS) return
      lastTime = time
      step()
    }

    const step = () => {
      const light = themeRef.current === 'light'
      ctx.fillStyle = light ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = light ? '#1f9d4c' : '#00d04a'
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

    resize()
    rafId = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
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
      {active && (
        <canvas
          ref={canvasRef}
          aria-hidden
          className={`pointer-events-none fixed inset-0 z-40 opacity-70 ${theme === 'light' ? 'mix-blend-multiply' : 'mix-blend-screen'}`}
        />
      )}
      {toast}
    </>
  )
}
