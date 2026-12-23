import type { Theme } from '../../../hooks/useTheme'
import { Dye } from './dye'
import { INK_COUNT, inkLoop, inkPlace, paintGlow, WIDE } from './inks'
import { layOut, outline, type Lettering } from './lettering'
import { createPainter, type InkPainter } from './painter'

export const NAME = 'APURVA'
const PAIR = NAME.indexOf('VA')

export interface NameStage {
  setTheme: (theme: Theme) => void
  /** Ink number `ink` lands on the name at `clientX`, from above. `mine`: the visitor sent it. */
  drop: (clientX: number, ink: number, mine: boolean) => void
  /** Every letter jumps and floods, left to right. */
  surge: () => void
  destroy: () => void
}

interface Options {
  theme: Theme
  /** Which letters have been inked by the visitor in the last few seconds, one flag a letter. */
  onInked: (letters: boolean[]) => void
}

/** A stroke nobody is drawing by hand: the wave on arrival, the idle drift, the arrow keys. */
interface Script {
  at: (p: number) => [number, number]
  seconds: number
  radius: number
  amount: number
  mine: boolean
  p: number
  ink?: number
}

/** Room above the letters for them to grow into, as a share of the stage. */
const HEADROOM = 0.17
/** Cells of water, whatever the screen. Enough for good marbling, cheap on an old laptop. */
const CELLS = 13000
/** Wetness lost a second: a full letter dries in about six. */
const DRYING = 0.17
const INKED_MS = 7000
const IDLE_MS = 3200
/** Inks poured in this order, so neighbours on the name are far apart on the loop and marble hard. */
const STRIDE = 3
/** The name is painted in the screen's own pixels, up to this many of them. */
const MAX_DPR = 3
const MAX_PIXELS = 4.6e6
/** Script a frame, and time between frames, in ms, above which the painting gets easier. */
const SLOW_MS = 7
const SLOW_FRAME_MS = 22
const EASIEST = 2

const FACE: Record<Theme, [string, string]> = {
  dark: ['#8a0f15', '#360406'],
  light: ['#a8161b', '#7a0c11'],
}

export function startNameStage(root: HTMLElement, canvas: HTMLCanvasElement, glow: HTMLCanvasElement, options: Options): NameStage {
  const ctx = canvas.getContext('2d', WIDE ? { colorSpace: 'display-p3' } : undefined)
  const glowCtx = glow.getContext('2d')
  if (!ctx || !glowCtx) return { setTheme() {}, drop() {}, surge() {}, destroy() {} }

  let theme = options.theme
  let loop = inkLoop(theme)
  let painter: InkPainter | null = null
  let width = 0
  let height = 0
  let dpr = 1
  let pad = 0
  let base = 0
  let capTop = 0
  let cell = 1
  let dye = new Dye(8, 8)
  let lettering: Lettering = { letters: [], stem: 0 }
  let face: CanvasGradient | string = FACE[theme][0]

  const rise = NAME.split('').map(() => ({ at: 0, v: 0 }))
  const inkedAt = NAME.split('').map(() => -Infinity)
  let told = ''

  let scripts: Script[] = []
  let pointer: { x: number; y: number } | null = null
  let last: { x: number; y: number } | null = null
  let travelled = 0
  let focus = -1
  let quietSince = performance.now()
  let idlePass = 0
  let stirring = false

  let raf = 0
  let then = 0
  let visible = false

  function measure() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    const sharp = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / (w * h)))
    if (w === width && h === height && dpr === sharp) return
    width = w
    height = h
    dpr = sharp
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    pad = Math.max(7, w * 0.011)
    base = h - pad
    capTop = h * HEADROOM
    lettering = layOut(NAME, w - pad * 2, base - capTop)
    cell = Math.sqrt((w * h) / CELLS)
    dye = new Dye(Math.round(w / cell), Math.round(h / cell))
    setFace()
    draw()
  }

  function paintWith(next: InkPainter) {
    painter = next
    painter.setLoop(loop)
    canvas.dataset.painter = painter.name
  }

  function setFace() {
    const g = ctx!.createLinearGradient(0, capTop, 0, base)
    g.addColorStop(0, FACE[theme][0])
    g.addColorStop(1, FACE[theme][1])
    face = g
  }

  const letterAt = (x: number) => {
    const at = x - pad
    return lettering.letters.findIndex((l) => at >= l.x && at <= l.x + l.w)
  }

  /** One frame's worth of a stroke, from (x0, y0) to (x1, y1) in page pixels. */
  function stroke(x0: number, y0: number, x1: number, y1: number, dt: number, s: { radius: number; amount: number; mine: boolean; ink?: number }) {
    const dx = x1 - x0
    const dy = y1 - y0
    const far = Math.hypot(dx, dy)
    travelled += far / width + dt * 0.03
    const poured = travelled * 7
    const ink = inkPlace(s.ink ?? Math.floor(poured) * STRIDE, Math.sin(poured * Math.PI * 2))
    let vx = (dx / cell / dt) * 0.35
    let vy = (dy / cell / dt) * 0.35
    const fast = Math.hypot(vx, vy)
    if (fast > 130) {
      vx *= 130 / fast
      vy *= 130 / fast
    }
    const r = dye.rows * s.radius
    const steps = Math.max(1, Math.ceil(far / cell / (r * 0.4)))
    for (let k = 1; k <= steps; k++) {
      dye.pour((x0 + (dx * k) / steps) / cell, (y0 + (dy * k) / steps) / cell, (vx * 0.5) / steps, (vy * 0.5) / steps, r, s.amount / Math.sqrt(steps), ink)
    }
    if (s.mine && y1 > capTop * 0.6) {
      const now = performance.now()
      const a = letterAt(x0)
      const b = letterAt(x1)
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 0) inkedAt[i] = now
    }
  }

  function splash(x: number, y: number, ink: number, power: number) {
    const r = dye.rows * 0.2
    dye.burst(x / cell, y / cell, r, power)
    dye.pour(x / cell, y / cell, 0, 0, r * 0.75, 0.9, inkPlace(ink))
    lettering.letters.forEach((l, i) => {
      const away = Math.abs(x - pad - (l.x + l.w / 2)) / l.w
      rise[i].v += 9 * Math.exp(-away * away)
    })
  }

  function tell(now: number) {
    const flags = inkedAt.map((t) => now - t < INKED_MS)
    const key = flags.join()
    if (key === told) return
    told = key
    options.onInked(flags)
  }

  const across = (y: number, wave: number, turns: number) => (p: number): [number, number] => [
    -width * 0.06 + p * width * 1.12,
    height * (y + wave * Math.sin(p * turns * Math.PI * 2)),
  ]

  /** Left alone, a thin drift of one ink wanders through the name every few seconds. */
  function idle(now: number) {
    if (scripts.length || pointer || now - quietSince < IDLE_MS) return
    const path = across(0.6, 0.2, 1.4)
    const back = idlePass % 2 === 1
    scripts.push({ at: (p) => path(back ? 1 - p : p), seconds: 8.5, radius: 0.085, amount: 0.28, mine: false, p: 0, ink: idlePass * STRIDE })
    idlePass++
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    const gap = now - tick
    tick = now
    const calm = !pointer && !scripts.some((s) => s.mine || s.radius > 0.1) && now - quietSince > 1500
    // Seventy-five frames a second at most, thirty while it only drifts or on a machine that can't keep up.
    if (now - then < (calm || cost > SLOW_MS * 1.5 ? 31 : 12)) return
    const dt = Math.min((now - then) / 1000, 1 / 30)
    then = now
    const began = performance.now()

    idle(now)
    if (pointer) {
      const from = last ?? pointer
      stroke(from.x, from.y, pointer.x, pointer.y, dt, { radius: 0.145, amount: last ? 0.5 : 0.2, mine: true })
      last = { ...pointer }
      quietSince = now
    }
    scripts = scripts.filter((s) => {
      const [x0, y0] = s.at(s.p)
      s.p = Math.min(1, s.p + dt / s.seconds)
      const [x1, y1] = s.at(s.p)
      stroke(x0, y0, x1, y1, dt, s)
      if (s.p >= 1) quietSince = now
      return s.p < 1
    })

    // Letters stand up toward whatever is stirring the ink.
    let moving = false
    const lead = pointer ? [pointer.x, 1] : scripts.length ? [scripts[0].at(scripts[0].p)[0], scripts[0].radius > 0.1 ? 0.85 : 0.22] : null
    lettering.letters.forEach((l, i) => {
      const away = lead ? (lead[0] - pad - (l.x + l.w / 2)) / (l.w * 0.85) : 0
      const want = lead ? lead[1] * Math.exp(-away * away) : 0
      const s = rise[i]
      s.v += ((want - s.at) * 170 - s.v * 13) * dt
      s.at += s.v * dt
      if (Math.abs(s.v) > 0.01 || Math.abs(want - s.at) > 0.002) moving = true
    })

    const wet = dye.step(dt, DRYING)
    if (wet || moving || stirring) draw()
    stirring = wet
    tell(now)
    if (!calm) adapt(performance.now() - began, gap)
  }

  /** Easier painting on a machine that can't keep up, a second or so of trouble at a time. If a step
      down doesn't help, the painting wasn't what held things up, so the good picture comes back. */
  let tick = 0
  let cost = 0
  let pace = 0
  let watched = 0
  let ease = 0
  let before: { cost: number; pace: number } | null = null
  let settled = false
  function adapt(ms: number, gap: number) {
    // A long gap is the tab coming back or something else loading, not a slow picture.
    if (settled || gap > 120) return
    cost += (ms - cost) / Math.min(++watched, 40)
    pace += (gap - pace) / Math.min(watched, 40)
    if (watched < 80) return
    watched = 0
    if (before && cost > before.cost * 0.92 && pace > before.pace * 0.92) {
      ease--
      settled = true
    } else if (ease < EASIEST && (cost > SLOW_MS || pace > SLOW_FRAME_MS)) {
      before = { cost, pace }
      ease++
    } else settled = ease > 0
  }

  function draw() {
    const c = ctx!
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = 'source-over'
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.setTransform(dpr, 0, 0, dpr, pad * dpr, 0)
    c.fillStyle = face
    lettering.letters.forEach((l, i) => {
      // The V and the last A share a slanted gap, which only stays even if they stand equally tall.
      const up = i >= PAIR ? Math.max(rise[PAIR].at, rise[PAIR + 1].at) : rise[i].at
      const top = Math.max(1, capTop - up * capTop * 0.94)
      c.fill(new Path2D(outline(l, top, base, lettering.stem)), 'evenodd')
    })
    if (!painter) return
    c.setTransform(1, 0, 0, 1, 0, 0)
    painter.paint(dye, canvas.width, canvas.height, Math.min(1.35, Math.max(0.7, cell * 0.2)) * dpr, ease)
    // Only where a letter already is.
    c.globalCompositeOperation = 'source-atop'
    c.imageSmoothingQuality = 'medium'
    c.drawImage(painter.canvas, 0, 0, canvas.width, canvas.height)
    if (theme === 'dark') {
      const light = paintGlow(dye, loop)
      if (glow.width !== light.width || glow.height !== light.height) {
        glow.width = light.width
        glow.height = light.height
      }
      glowCtx!.putImageData(light, 0, 0)
    }
  }

  function wake() {
    if (raf || !visible || document.hidden) return
    // Not before now, so a visitor who never scrolls this far pays nothing for it.
    if (!painter) paintWith(createPainter(paintWith))
    then = tick = performance.now()
    raf = requestAnimationFrame(frame)
  }
  function sleep() {
    cancelAnimationFrame(raf)
    raf = 0
  }

  // ── Input ──
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const move = (e: PointerEvent) => {
    pointer = local(e)
    if (scripts.length) scripts = scripts.filter((s) => s.radius > 0.1)
  }
  const leave = () => {
    pointer = null
    last = null
    quietSince = performance.now()
  }
  const down = (e: PointerEvent) => {
    const at = local(e)
    splash(at.x, at.y, Math.floor(travelled * 7 + 1) * STRIDE, 150)
    const i = letterAt(at.x)
    if (i >= 0) inkedAt[i] = performance.now()
    travelled += 1 / 7
    if (e.pointerType !== 'mouse') {
      pointer = at
      last = at
    }
  }
  const up = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') leave()
  }
  const centre = (i: number) => {
    const l = lettering.letters[i]
    return pad + l.x + l.w / 2
  }
  const key = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const press = e.key === 'Enter' || e.key === ' '
    if ((!step && !press) || !lettering.letters.length) return
    e.preventDefault()
    if (press) {
      if (e.repeat) return
      focus = Math.max(0, focus)
      splash(centre(focus), (capTop + base) / 2, Math.floor(++travelled) * STRIDE, 150)
      inkedAt[focus] = performance.now()
      quietSince = performance.now()
      return
    }
    const from = focus
    focus = from < 0 ? (step > 0 ? 0 : NAME.length - 1) : (from + step + NAME.length) % NAME.length
    const x0 = from < 0 ? centre(focus) - lettering.letters[focus].w / 2 : centre(from)
    const x1 = centre(focus)
    const y = (capTop + base) / 2
    scripts = [{ at: (p) => [x0 + (x1 - x0) * p, y + Math.sin(p * Math.PI) * -height * 0.12], seconds: 0.26, radius: 0.16, amount: 0.6, mine: true, p: 0 }]
  }

  root.addEventListener('pointermove', move)
  root.addEventListener('pointerleave', leave)
  root.addEventListener('pointercancel', leave)
  root.addEventListener('pointerdown', down)
  root.addEventListener('pointerup', up)
  root.addEventListener('keydown', key)

  const resize = new ResizeObserver(measure)
  resize.observe(canvas)
  const seen = new IntersectionObserver(
    ([entry]) => {
      const now = entry.intersectionRatio > 0
      if (now && !visible) {
        visible = true
        wake()
      } else if (!now && visible) {
        visible = false
        sleep()
        scripts = []
        leave()
        arrived = false
        // Whatever slowed it down may have passed by the next visit.
        watched = ease = 0
        before = null
        settled = false
      }
      if (entry.intersectionRatio >= 0.45 && !arrived) {
        arrived = true
        scripts.push({ at: across(0.56, 0.24, 1.1), seconds: 1.35, radius: 0.15, amount: 0.55, mine: false, p: 0 })
      }
    },
    { threshold: [0, 0.45] },
  )
  let arrived = false
  seen.observe(canvas)
  const tab = () => (document.hidden ? sleep() : wake())
  document.addEventListener('visibilitychange', tab)
  measure()

  const timers: number[] = []
  return {
    setTheme(next) {
      if (next === theme) return
      theme = next
      loop = inkLoop(theme)
      painter?.setLoop(loop)
      setFace()
      if (theme === 'light') glowCtx.clearRect(0, 0, glow.width, glow.height)
      draw()
    },
    drop(clientX, ink, mine) {
      const r = canvas.getBoundingClientRect()
      const x = Math.min(width - pad, Math.max(pad, clientX - r.left))
      splash(x, capTop + (base - capTop) * 0.22, ink, 190)
      const i = letterAt(x)
      if (mine && i >= 0) inkedAt[i] = performance.now()
      quietSince = performance.now()
    },
    surge() {
      NAME.split('').forEach((_, i) => {
        timers.push(
          window.setTimeout(() => {
            splash(centre(i), base - (base - capTop) * 0.25, (i * STRIDE + 1) % INK_COUNT, 230)
            splash(centre(i), capTop + (base - capTop) * 0.3, (i * STRIDE + 4) % INK_COUNT, 120)
            quietSince = performance.now()
          }, i * 85),
        )
      })
    },
    destroy() {
      sleep()
      painter?.destroy()
      timers.forEach(clearTimeout)
      resize.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', tab)
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', leave)
      root.removeEventListener('pointercancel', leave)
      root.removeEventListener('pointerdown', down)
      root.removeEventListener('pointerup', up)
      root.removeEventListener('keydown', key)
    },
  }
}
