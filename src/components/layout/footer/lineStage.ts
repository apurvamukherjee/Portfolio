/**
 * A length of string with prints pegged to it. The string is a row of points, each pulled level by
 * its neighbours, so a touch runs along it as a wave; every print is a small pendulum hung from the
 * point it is pegged to. Writes transforms and one path straight to the DOM.
 */

const POINTS = 29
const STEP = 1 / 120
/** How each print hangs when left alone, in degrees: nobody pegs them straight. */
const TILT = [-1.6, 2.1, -0.7, 1.3]

export function startLine(root: HTMLElement, still: boolean): () => void {
  const path = root.querySelector<SVGPathElement>('[data-line]')
  const prints = [...root.querySelectorAll<HTMLElement>('[data-print]')]
  if (!path) return () => {}

  const y = new Float32Array(POINTS)
  const vy = new Float32Array(POINTS)
  const rest = new Float32Array(POINTS)
  const swing = prints.map((_, i) => ({ at: TILT[i % 4], v: 0, place: 0.5, phase: i * 1.7, tilt: TILT[i % 4] }))
  let width = 1
  let raf = 0
  let then = 0
  let time = 0
  let scrolled = window.scrollY
  let pointer: { x: number; y: number } | null = null

  function measure() {
    width = root.clientWidth || 1
    const sag = parseFloat(getComputedStyle(root).getPropertyValue('--sag')) || 30
    prints.forEach((el, i) => {
      const holder = el.parentElement ?? el
      swing[i].place = (holder.offsetLeft + holder.offsetWidth / 2) / width
    })
    for (let i = 0; i < POINTS; i++) {
      const t = i / (POINTS - 1)
      // The string's own curve, pulled into a small corner under each print's weight.
      const weight = swing.reduce((sum, s) => sum + Math.max(0, 1 - Math.abs(t - s.place) / 0.09), 0)
      rest[i] = sag * 4 * t * (1 - t) + weight * 4
    }
    draw()
  }

  const heightAt = (t: number) => {
    const f = Math.min(POINTS - 1.001, Math.max(0, t * (POINTS - 1)))
    const i = f | 0
    const k = f - i
    return (rest[i] + y[i]) * (1 - k) + (rest[i + 1] + y[i + 1]) * k
  }

  function draw() {
    const x = (i: number) => (i / (POINTS - 1)) * width
    const h = (i: number) => rest[i] + y[i]
    let d = `M0 ${h(0).toFixed(1)}`
    for (let i = 1; i < POINTS - 1; i++) {
      d += `Q${x(i).toFixed(1)} ${h(i).toFixed(1)} ${((x(i) + x(i + 1)) / 2).toFixed(1)} ${((h(i) + h(i + 1)) / 2).toFixed(1)}`
    }
    path!.setAttribute('d', `${d}L${width} ${h(POINTS - 1).toFixed(1)}`)
    prints.forEach((el, i) => {
      el.style.transform = `translate3d(0, ${heightAt(swing[i].place).toFixed(2)}px, 0) rotate(${swing[i].at.toFixed(3)}deg)`
    })
  }

  function advance() {
    time += STEP
    for (let i = 1; i < POINTS - 1; i++) {
      vy[i] += ((y[i - 1] - 2 * y[i] + y[i + 1]) * 900 - y[i] * 26 - vy[i] * 2.4) * STEP
    }
    for (let i = 1; i < POINTS - 1; i++) y[i] += vy[i] * STEP
    for (const s of swing) {
      const f = Math.round(s.place * (POINTS - 1))
      const tilt = (y[Math.min(POINTS - 1, f + 1)] - y[Math.max(0, f - 1)]) * 1.4
      const draught = Math.sin(time * 0.9 + s.phase) * 0.8
      s.v += ((s.tilt + tilt + draught - s.at) * 34 - s.v * 1.9) * STEP
      s.at += s.v * STEP
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    if (now - then < 14) return
    const steps = Math.min(4, Math.max(1, Math.round((now - then) / 1000 / STEP)))
    then = now
    // Scrolling tugs the string, which is how it comes alive under a thumb.
    const tug = Math.max(-40, Math.min(40, window.scrollY - scrolled))
    scrolled = window.scrollY
    if (tug) for (let i = 1; i < POINTS - 1; i++) vy[i] -= tug * 2.2 * Math.sin((i / (POINTS - 1)) * Math.PI)
    for (let k = 0; k < steps; k++) advance()
    draw()
  }

  function pluck(e: PointerEvent) {
    const r = root.getBoundingClientRect()
    const at = { x: e.clientX - r.left, y: e.clientY - r.top }
    const from = pointer ?? at
    pointer = at
    const dx = Math.max(-60, Math.min(60, at.x - from.x))
    const dy = Math.max(-60, Math.min(60, at.y - from.y))
    const t = at.x / width
    if (Math.abs(at.y - heightAt(t)) < 26) {
      for (let i = 1; i < POINTS - 1; i++) {
        const away = i - t * (POINTS - 1)
        vy[i] += dy * 14 * Math.exp(-away * away * 0.5)
      }
    }
    const hit = e.target instanceof Element ? prints.indexOf(e.target.closest<HTMLElement>('[data-print]') as HTMLElement) : -1
    if (hit >= 0) swing[hit].v -= dx * 1.5
  }
  const forget = () => {
    pointer = null
  }

  const resize = new ResizeObserver(measure)
  resize.observe(root)
  measure()
  if (still) return () => resize.disconnect()

  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf)
    raf = 0
    if (!entry.isIntersecting) return
    then = performance.now()
    scrolled = window.scrollY
    raf = requestAnimationFrame(frame)
  })
  seen.observe(root)
  root.addEventListener('pointermove', pluck)
  root.addEventListener('pointerleave', forget)
  return () => {
    cancelAnimationFrame(raf)
    seen.disconnect()
    resize.disconnect()
    root.removeEventListener('pointermove', pluck)
    root.removeEventListener('pointerleave', forget)
  }
}
