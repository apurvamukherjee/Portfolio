/**
 * Scrolling that feels placed rather than dropped: an eased jump to a point, a gentle settle onto
 * the nearest chapter when the reader stops just short of one, and softened mouse-wheel steps.
 *
 * Trackpads and touch keep their native momentum; only a stepped mouse wheel is smoothed, since
 * that is the one input that moves the page in hard 100px jolts. Everything stops the moment the
 * reader does anything else, and none of it runs with reduced motion.
 */

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight

/** `instant` so the page's own `scroll-behavior: smooth` doesn't fight each frame. */
const jump = (y: number) => window.scrollTo({ top: y, behavior: 'instant' })

/** easeInOutCubic: slow out of the start, slow into the stop. */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

let glide = 0
let gliding = false
/** Set while our own code is moving the page, so the listeners below don't read it as the reader. */
let ownMoveUntil = 0

function stopGlide() {
  if (glide) cancelAnimationFrame(glide)
  glide = 0
  gliding = false
}

/**
 * Glides the page to `y`, taking longer for longer trips (0.5s to 1.1s). Any wheel, touch, key or
 * click on the way stops it where it is.
 */
export function scrollToY(y: number, opts: { onDone?: () => void } = {}) {
  stopGlide()
  const to = Math.max(0, Math.min(maxScroll(), y))
  const from = window.scrollY
  const dist = to - from
  if (Math.abs(dist) < 2 || reducedMotion()) {
    jump(to)
    opts.onDone?.()
    return
  }
  const duration = Math.min(1100, Math.max(500, 380 + Math.abs(dist) * 0.35))
  const start = performance.now()
  gliding = true
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration)
    ownMoveUntil = now + 80
    jump(from + dist * ease(t))
    if (t < 1) glide = requestAnimationFrame(step)
    else {
      glide = 0
      gliding = false
      opts.onDone?.()
    }
  }
  glide = requestAnimationFrame(step)
}

/** Top of the page for an element, in document coordinates. */
export const docTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY

/** True when the event started inside something that scrolls on its own (a list, a terminal). */
function insideScroller(target: EventTarget | null) {
  let el = target instanceof Element ? target : null
  while (el && el !== document.body) {
    const style = getComputedStyle(el)
    if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1) return true
    el = el.parentElement
  }
  return false
}

/** An overlay (menu, palette, terminal) has locked the page. */
const pageLocked = () =>
  getComputedStyle(document.body).overflow === 'hidden' || getComputedStyle(document.documentElement).overflow === 'hidden'

interface StoryScrollOptions {
  /** Points the page may settle onto: the start of each chapter's title card. */
  stops: () => number[]
}

/**
 * Wires up the settle and the wheel smoothing. Returns a cleanup function.
 *
 * Settle: once the page has been still for a moment with no finger or button down, and a stop is
 * within a fifth of a screen, the page eases the rest of the way onto it. Further away than that
 * the reader is clearly reading, so it stays put.
 */
export function installStoryScroll({ stops }: StoryScrollOptions) {
  if (reducedMotion()) return () => {}

  let idle = 0
  let pressing = false

  // ── Settle ───────────────────────────────────────────────────────────────────────────────
  const settle = () => {
    idle = 0
    if (pressing || gliding || wheelActive || pageLocked()) return
    const y = window.scrollY
    const reach = window.innerHeight * 0.2
    let best = -1
    let bestD = Infinity
    for (const s of stops()) {
      const d = Math.abs(s - y)
      if (d < bestD) {
        best = s
        bestD = d
      }
    }
    if (best < 0 || bestD < 3 || bestD > reach) return
    scrollToY(best)
  }
  const armSettle = () => {
    if (idle) clearTimeout(idle)
    idle = window.setTimeout(settle, 160)
  }

  // ── Wheel ────────────────────────────────────────────────────────────────────────────────
  // A stepped mouse wheel sends whole lines or 100-ish pixel notches with no sideways part; a
  // trackpad sends a stream of small, fractional deltas. Only the first is smoothed.
  let wheelTarget = 0
  let wheelActive = false
  let wheelFrame = 0
  const wheelStep = () => {
    const y = window.scrollY
    const d = wheelTarget - y
    if (Math.abs(d) < 0.6) {
      jump(wheelTarget)
      wheelActive = false
      wheelFrame = 0
      armSettle()
      return
    }
    ownMoveUntil = performance.now() + 80
    jump(y + d * 0.16)
    wheelFrame = requestAnimationFrame(wheelStep)
  }
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey || e.defaultPrevented) return
    const lines = e.deltaMode === 1
    const notch = e.deltaMode === 0 && e.deltaX === 0 && Math.abs(e.deltaY) >= 96 && Number.isInteger(e.deltaY)
    if (!lines && !notch) {
      // A trackpad: leave it alone, but drop any glide so the two never pull against each other.
      if (wheelActive) {
        cancelAnimationFrame(wheelFrame)
        wheelActive = false
      }
      stopGlide()
      return
    }
    if (pageLocked() || insideScroller(e.target)) return
    e.preventDefault()
    stopGlide()
    const delta = lines ? e.deltaY * 40 : e.deltaY
    if (!wheelActive) wheelTarget = window.scrollY
    wheelTarget = Math.max(0, Math.min(maxScroll(), wheelTarget + delta))
    if (!wheelActive) {
      wheelActive = true
      wheelFrame = requestAnimationFrame(wheelStep)
    }
  }

  // ── The reader taking over ───────────────────────────────────────────────────────────────
  const takeOver = () => {
    stopGlide()
    if (wheelActive) {
      cancelAnimationFrame(wheelFrame)
      wheelActive = false
    }
    if (idle) clearTimeout(idle)
    idle = 0
  }
  const onDown = () => {
    pressing = true
    takeOver()
  }
  const onUp = () => {
    pressing = false
    armSettle()
  }
  const onKey = (e: KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) takeOver()
  }
  const onScroll = () => {
    const now = performance.now()
    if (now < ownMoveUntil) return
    // The reader moved the page by other means (scrollbar, keys, touch): our glide gives way.
    if (gliding || wheelActive) takeOver()
    armSettle()
  }

  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pointerdown', onDown, { passive: true })
  window.addEventListener('pointerup', onUp, { passive: true })
  window.addEventListener('pointercancel', onUp, { passive: true })
  window.addEventListener('touchstart', onDown, { passive: true })
  window.addEventListener('touchend', onUp, { passive: true })
  window.addEventListener('keydown', onKey)
  return () => {
    takeOver()
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    window.removeEventListener('touchstart', onDown)
    window.removeEventListener('touchend', onUp)
    window.removeEventListener('keydown', onKey)
  }
}
