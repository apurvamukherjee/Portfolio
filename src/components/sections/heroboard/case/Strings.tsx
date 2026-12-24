import { memo, useEffect, useRef, type RefObject } from 'react'
import { BOARD_STRINGS, HB_H, HB_W, POCKET } from '../../../../data/heroBoard'
import { INTRO_K } from '../../../../lib/introSpeed'
import { BY_ID, isStory, pinDelay, pinPoint, sagOf } from '../geometry'
import { Ropes, type Point, type Rope, type RopeSpec } from './ropes'
import { pluck } from './sound'

interface Look {
  width: number
  /** Seconds after the bulb comes on that this string starts to draw itself. */
  start: number
  ends: [string, string]
  length: number
}

const SPECS: RopeSpec[] = BOARD_STRINGS.map(([a, b]) => ({
  id: `${a}~${b}`,
  a: pinPoint(BY_ID[a]),
  b: pinPoint(BY_ID[b]),
  sag: sagOf(BY_ID[a], BY_ID[b]),
}))
SPECS.push({ id: POCKET, a: pinPoint(BY_ID.n25), b: { x: 862, y: 900 }, sag: 34 })

const LOOKS: Record<string, Look> = Object.fromEntries(
  SPECS.map((s) => {
    const [a, b] = s.id.split('~') as [string, string]
    return [
      s.id,
      {
        width: s.id === POCKET ? 2.4 : isStory(a, b) ? 3 : 1.9,
        start: 0.15 * INTRO_K + pinDelay((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2) * 1.15,
        ends: [a, b],
        length: Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y),
      },
    ]
  }),
)
const DRAW_S = 0.8 * INTRO_K
/** Pocket of the hoodie, in the figure's own 300 × 560 drawing. */
const POCKET_AT = { x: 206 / 300, y: 326 / 560 }

interface StringsProps {
  board: RefObject<HTMLDivElement | null>
  scroller: RefObject<HTMLDivElement | null>
  figure: RefObject<HTMLDivElement | null>
  /** The item in focus: its strings light up and the rest step back. */
  active: string | null
  /** The bulb is on, so the strings can go up. */
  drawn: boolean
  /** The pins have come out (the case is closed): everything falls. */
  fallen: boolean
  reduced: boolean
  lite: boolean
  onScreen: boolean
  /** The tape is running, so brushing a string may be heard as well as seen. */
  audible: boolean
}

/**
 * The red string between the pins, painted on one canvas over the board. Brush past it and it
 * shivers; take hold of it on a bare bit of board, pull and let go and it twangs, long strings low
 * and short ones high. It only paints while something is moving.
 */
export const Strings = memo(function Strings({ board, scroller, figure, active, drawn, fallen, reduced, lite, onScreen, audible }: StringsProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const ropesRef = useRef<Ropes | null>(null)
  const kick = useRef<() => void>(() => {})
  const live = useRef({ active, audible, onScreen, drawnAt: 0, strength: new Map<string, number>() })

  useEffect(() => {
    live.current.active = active
    live.current.audible = audible
    live.current.onScreen = onScreen
    if (onScreen) kick.current()
  }, [active, audible, onScreen])

  useEffect(() => {
    const cv = canvas.current
    const host = board.current
    const ctx = cv?.getContext('2d')
    if (!cv || !host || !ctx) return
    const ropes = (ropesRef.current ??= new Ropes(SPECS))
    const state = live.current
    let scale = 1
    let raf = 0
    let last = 0

    const trace = (r: Rope, share: number) => {
      const p = r.now
      const end = share * (r.n - 1)
      const whole = Math.floor(end)
      ctx.beginPath()
      ctx.moveTo(p[0], p[1])
      for (let i = 1; i <= whole; i++) {
        const k = i * 2
        if (i === whole && share === 1) ctx.quadraticCurveTo(p[k - 2], p[k - 1], p[k], p[k + 1])
        else ctx.quadraticCurveTo(p[k - 2], p[k - 1], (p[k - 2] + p[k]) / 2, (p[k - 1] + p[k + 1]) / 2)
      }
      if (whole < r.n - 1) {
        const k = whole * 2
        const f = end - whole
        ctx.lineTo(p[k] + (p[k + 2] - p[k]) * f, p[k + 1] + (p[k + 3] - p[k + 1]) * f)
      }
    }

    /** Returns whether anything is still on its way somewhere, so another frame is needed. */
    const paint = (now: number, dt: number) => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.clearRect(0, 0, HB_W, HB_H)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      let busy = false
      const shown: [Rope, Look, number, number][] = []
      for (const r of ropes.all) {
        if (r.gone) continue
        const look = LOOKS[r.id]
        const on = state.active !== null && look.ends.includes(state.active)
        const goal = state.active === null || on ? 0.96 : 0.2
        const from = state.strength.get(r.id) ?? goal
        const alpha = reduced ? goal : from + (goal - from) * Math.min(1, dt / 90)
        state.strength.set(r.id, Math.abs(goal - alpha) < 0.01 ? goal : alpha)
        if (Math.abs(goal - alpha) >= 0.01) busy = true
        let share = 0
        if (state.drawnAt) {
          const t = reduced ? 1 : ((now - state.drawnAt) / 1000 - look.start) / DRAW_S
          share = t >= 1 ? 1 : t <= 0 ? 0 : 1 - (1 - t) ** 3
          if (t < 1) busy = true
        }
        if (share > 0) shown.push([r, look, alpha, share])
      }
      // Shadows first, all of them, so no string throws one on top of another string.
      ctx.save()
      ctx.translate(2.5, 7)
      ctx.strokeStyle = 'rgba(20, 8, 4, 0.34)'
      for (const [r, look, alpha, share] of shown) {
        ctx.globalAlpha = alpha
        ctx.lineWidth = look.width + 0.8
        trace(r, share)
        ctx.stroke()
      }
      ctx.restore()
      for (const [r, look, alpha, share] of shown) {
        const on = state.active !== null && look.ends.includes(state.active)
        ctx.globalAlpha = alpha
        ctx.strokeStyle = '#6d0d09'
        ctx.lineWidth = look.width + 1.1
        trace(r, share)
        ctx.stroke()
        ctx.strokeStyle = on ? '#ff3424' : '#c8211a'
        ctx.lineWidth = look.width
        ctx.stroke()
        // The twist in the yarn.
        ctx.globalAlpha = alpha * 0.55
        ctx.strokeStyle = '#ff9a80'
        ctx.lineWidth = look.width * 0.38
        ctx.setLineDash([2.4, 4.6])
        ctx.stroke()
        ctx.setLineDash([])
        // A turn of string round each pin.
        ctx.globalAlpha = alpha
        ctx.strokeStyle = '#a81812'
        ctx.lineWidth = Math.min(2.2, look.width)
        for (const [held, i] of [
          [r.holdA, 0],
          [r.holdB && r.id !== POCKET && share === 1, r.n - 1],
        ] as const) {
          if (!held) continue
          ctx.beginPath()
          ctx.arc(r.now[i * 2], r.now[i * 2 + 1] + 2, 7.4, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
      return busy
    }

    const frame = (now: number) => {
      raf = 0
      const dt = last ? Math.min(50, now - last) : 16
      if (ropes.awake) ropes.advance(dt, HB_H + 40)
      const busy = paint(now, dt)
      if ((busy || ropes.awake) && state.onScreen) {
        last = now
        raf = requestAnimationFrame(frame)
      } else last = 0
    }
    kick.current = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }

    const findPocket = () => {
      const fig = figure.current?.getBoundingClientRect()
      const box = host.getBoundingClientRect()
      if (!fig || !box.width) return
      const k = HB_W / box.width
      ropes.moveEnd(POCKET, {
        x: (fig.left + fig.width * POCKET_AT.x - box.left) * k,
        y: Math.min(HB_H + 20, (fig.top + fig.height * POCKET_AT.y - box.top) * k),
      })
      kick.current()
    }
    const size = () => {
      const w = host.clientWidth
      if (!w) return
      const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2)
      cv.width = Math.round(w * dpr)
      cv.height = Math.round(((w * dpr) / HB_W) * HB_H)
      scale = cv.width / HB_W
      findPocket()
      // Resizing wipes a canvas, so paint again before the next frame is shown.
      paint(performance.now(), 16)
    }
    const watch = new ResizeObserver(size)
    watch.observe(host)
    // On a phone the board slides under the figure, so the string to the pocket pays out.
    const side = scroller.current
    side?.addEventListener('scroll', findPocket, { passive: true })

    // Pointer: brush past, or take hold on a bare bit of board.
    const at = (e: PointerEvent): Point => {
      const box = host.getBoundingClientRect()
      const k = HB_W / box.width
      return { x: (e.clientX - box.left) * k, y: (e.clientY - box.top) * k }
    }
    let was: Point | null = null
    let held: string | null = null
    let lastNote = 0
    const onMove = (e: PointerEvent) => {
      const p = at(e)
      if (held) {
        ropes.pull(held, p)
        kick.current()
      } else if (was && e.pointerType === 'mouse' && !reduced) {
        const hit = ropes.brush(was, p, 0.16)
        if (hit.length) {
          kick.current()
          if (state.audible && e.timeStamp - lastNote > 45) {
            lastNote = e.timeStamp
            pluck(LOOKS[hit[0]].length, p.x / HB_W, 0.25)
          }
        }
      }
      was = p
    }
    const onLeave = () => {
      was = null
    }
    const letGo = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', letGo)
      window.removeEventListener('pointercancel', letGo)
      if (!held) return
      const out = ropes.drop(held)
      pluck(LOOKS[held].length, was ? was.x / HB_W : 0.5, 0.35 + out * 0.65)
      host.classList.remove('is-pulling')
      held = null
      kick.current()
    }
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest('button, a, .hb-loose, [role="grid"]')) return
      const p = at(e)
      const id = ropes.grab(p, e.pointerType === 'mouse' ? 12 : 22)
      if (!id) return
      if (e.pointerType !== 'mouse') {
        // A finger may be about to swipe the board, so a tap plucks at once instead of holding on.
        ropes.pull(id, { x: p.x, y: p.y + 26 })
        ropes.drop(id)
        pluck(LOOKS[id].length, p.x / HB_W, 0.7)
        kick.current()
        return
      }
      held = id
      host.classList.add('is-pulling')
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', letGo)
      window.addEventListener('pointercancel', letGo)
      kick.current()
    }
    host.addEventListener('pointermove', onMove, { passive: true })
    host.addEventListener('pointerleave', onLeave)
    host.addEventListener('pointerdown', onDown)

    return () => {
      watch.disconnect()
      side?.removeEventListener('scroll', findPocket)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('pointerdown', onDown)
      letGo()
      cancelAnimationFrame(raf)
      kick.current = () => {}
    }
  }, [board, scroller, figure, reduced, lite])

  useEffect(() => {
    if (!drawn) return
    live.current.drawnAt = performance.now()
    kick.current()
  }, [drawn])

  // The pins come out from the middle outwards, one end first and the other a moment later.
  const fell = useRef(false)
  useEffect(() => {
    const ropes = ropesRef.current
    if (!ropes) return
    if (!fallen) {
      if (!fell.current) return
      fell.current = false
      ropes.rehang()
      live.current.drawnAt = performance.now()
      kick.current()
      return
    }
    fell.current = true
    if (reduced) {
      ropes.all.forEach((r) => (r.gone = true))
      kick.current()
      return
    }
    const timers = SPECS.flatMap((s) => {
      const from = Math.hypot((s.a.x + s.b.x) / 2 - HB_W / 2, (s.a.y + s.b.y) / 2 - HB_H / 2) * 0.55
      const first = s.a.x < s.b.x ? 'a' : 'b'
      return [
        window.setTimeout(() => {
          ropes.unpin(s.id, first)
          kick.current()
        }, from),
        window.setTimeout(() => {
          ropes.unpin(s.id, 'both')
          kick.current()
        }, from + 330),
      ]
    })
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [fallen, reduced])

  return <canvas ref={canvas} aria-hidden className="hb-strings" />
})
