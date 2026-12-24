import { useEffect, useRef, type RefObject } from 'react'

interface Drop {
  x: number
  y: number
  v: number
  l: number
  a: number
}

/**
 * Rain past the window and running down the glass. It only falls where the window can be seen (left,
 * right and above the board), at 30 frames a second and half the screen's sharpness: rain is a blur.
 */
export function Rain({ frame, falling }: { frame: RefObject<HTMLDivElement | null>; falling: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvas.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    let w = 0
    let h = 0
    let openings: { x: number; w: number; h: number }[] = []
    let drops: Drop[] = []
    let beads: (Drop & { r: number; rest: number })[] = []
    let raf = 0
    let last = 0

    const pick = () => {
      let at = Math.random() * openings.reduce((n, o) => n + o.w, 0)
      for (const o of openings) {
        if (at < o.w) return { x: o.x + at, floor: o.h }
        at -= o.w
      }
      return { x: -50, floor: 0 }
    }

    const setUp = () => {
      const box = cv.getBoundingClientRect()
      const board = frame.current?.getBoundingClientRect()
      w = box.width
      h = box.height
      cv.width = Math.round(w * 0.75)
      cv.height = Math.round(h * 0.75)
      const left = board ? Math.max(0, board.left - box.left) : 0
      const right = board ? Math.min(w, board.right - box.left) : 0
      const top = board ? Math.max(0, board.top - box.top) : h
      openings = [
        { x: 0, w: left, h },
        { x: left, w: right - left, h: top },
        { x: right, w: w - right, h },
      ].filter((o) => o.w > 4 && o.h > 4)
      const area = openings.reduce((n, o) => n + o.w * o.h, 0)
      drops = Array.from({ length: Math.min(110, Math.round(area / 3600)) }, () => {
        const p = pick()
        return { x: p.x, y: Math.random() * p.floor, v: 760 + Math.random() * 620, l: 12 + Math.random() * 20, a: 0.08 + Math.random() * 0.2 }
      })
      beads = Array.from({ length: Math.min(46, Math.round(area / 8200)) }, () => {
        const p = pick()
        return { x: p.x, y: Math.random() * p.floor, v: 0, l: 0, a: 0.3 + Math.random() * 0.4, r: 0.8 + Math.random() * 1.9, rest: Math.random() * 6 }
      })
      paint(0)
    }

    const floorAt = (x: number) => openings.find((o) => x >= o.x && x <= o.x + o.w)?.h ?? 0

    const paint = (dt: number) => {
      ctx.setTransform(0.75, 0, 0, 0.75, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#c9d6ea'
      ctx.lineWidth = 1.1
      // Hanging in the air it would only look like scratches, so held still there are just the beads.
      for (const d of falling ? drops : []) {
        d.y += d.v * dt
        d.x -= d.v * dt * 0.09
        if (d.y > floorAt(d.x)) {
          const p = pick()
          d.x = p.x + 20
          d.y = -Math.random() * 60
        }
        ctx.globalAlpha = d.a
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x + d.l * 0.09, d.y - d.l)
        ctx.stroke()
      }
      // Beads on the glass sit, then let go and run, leaving a wet line behind them.
      for (const b of beads) {
        b.rest -= dt
        if (b.rest < 0) {
          b.v = Math.min(150, b.v + 190 * dt)
          b.y += b.v * dt
          b.l = Math.min(60, b.l + b.v * dt)
          if (Math.random() < dt * 0.9) {
            b.rest = 0.4 + Math.random() * 5
            b.v = 0
          }
        } else b.l = Math.max(0, b.l - 26 * dt)
        if (b.y > floorAt(b.x)) {
          const p = pick()
          b.x = p.x
          b.y = Math.random() * 40
          b.l = 0
          b.rest = Math.random() * 3
        }
        if (b.l > 1) {
          ctx.globalAlpha = b.a * 0.35
          ctx.lineWidth = b.r * 0.9
          ctx.beginPath()
          ctx.moveTo(b.x, b.y)
          ctx.lineTo(b.x, b.y - b.l)
          ctx.stroke()
        }
        ctx.globalAlpha = b.a * 0.8
        ctx.fillStyle = '#9fb2cc'
        ctx.beginPath()
        ctx.ellipse(b.x, b.y, b.r, b.r * 1.35, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = b.a
        ctx.fillStyle = '#fff'
        ctx.fillRect(b.x - b.r * 0.5, b.y - b.r * 0.8, Math.max(0.8, b.r * 0.5), Math.max(0.8, b.r * 0.5))
      }
      ctx.globalAlpha = 1
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 32) return
      const dt = Math.min(0.06, (now - last) / 1000)
      last = now
      paint(dt)
    }

    setUp()
    const watch = new ResizeObserver(setUp)
    watch.observe(cv)
    if (falling) raf = requestAnimationFrame(tick)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [frame, falling])

  return <canvas ref={canvas} aria-hidden className="hb-rain" />
}
