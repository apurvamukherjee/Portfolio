import { useEffect, useRef, useState, type RefObject } from 'react'
import { MOTHS_K } from './mothParams'
import { darkAt, drawSwarm, makeSprites, planSwarm, type Ctx2D, type Sprites } from './mothSwarm'

let sprites: Sprites | null = null
function getSprites() {
  sprites ??= makeSprites((w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  })
  return sprites
}

// The mask's wings, generated once with a little tearing along the outer edges.
const FORE_L =
  'M79 46 L75.9 42.3 L72.1 38.8 L67.9 35.7 L63.2 32.9 L58.2 30.4 L53 28.4 L47.6 26.8 L42.2 25.6 L36.8 24.9 L31.6 24.8 L26.6 25.2 L22 26.2 L17.7 27.8 L14 30 L11.6 32.3 L10.6 35.1 L8.7 37.6 L9.7 41 L6.5 43.2 L6.2 46.2 L5 49 L5.6 52 L8.1 55.1 L7.1 57.9 L7.9 60.6 L9.6 63.3 L11.6 65.7 L14 68 L18.4 69.7 L21.6 71.3 L28.3 71.8 L29.8 73.1 L34.6 73.4 L38.2 73.8 L43.1 73.5 L48.5 72.8 L55.1 71.2 L58.8 70.8 L63.7 69.5 L68.9 67.9 L74 66 Z'
const HIND_L =
  'M79 64 L75.1 65.6 L70.9 67.3 L66.5 69.2 L62.1 71.3 L57.7 73.6 L53.4 76 L49.3 78.6 L45.6 81.3 L42.3 84.2 L39.5 87.3 L37.4 90.6 L36 94 L35.6 96.9 L36.1 99.3 L38.5 100.1 L38 103.9 L39.4 106.2 L41.4 107.8 L43.7 108.9 L46.5 109.4 L50.2 108.2 L52.2 109.5 L55 109.2 L58.4 107.1 L61.1 105.7 L64.6 101.7 L66.1 101.8 L68.4 99.3 L70.1 97.8 L71.9 95.2 L73.5 92.6 L74.9 89.8 L76.1 86.9 L77.2 84 L78.2 81 Z'

/** The hind wings sit small and round under the fore wings, as on a moth. */
const HIND_FIT = 'matrix(0.86 0 0 0.68 11.06 20.5)'

/**
 * A moth mask made of worn grey paper, pinned to the board by its string: broad rounded wings with
 * eye holes, torn edges and feathery antennae. Its wings breathe slowly.
 */
export function MothMask() {
  const half = (
    <>
      <path d={HIND_L} transform={HIND_FIT} fill="url(#mm-hind)" stroke="#4e4940" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={FORE_L} fill="url(#mm-fore)" stroke="#4e4940" strokeWidth="1.2" strokeLinejoin="round" />
      {/* Fold and veins, and a pale ring mark on the fore wing. */}
      <path d="M78 50 L 16 40" stroke="rgba(255,255,255,0.4)" strokeWidth="1.1" fill="none" />
      <path d="M78 56 C 60 58 36 60 18 62 M78 60 C 66 64 52 68 40 72 M78 70 C 68 76 60 82 54 90" stroke="#6f695e" strokeWidth="0.8" fill="none" opacity="0.7" />
      <path d="M44 28 C 40 40 40 56 46 72 M26 27 C 20 40 20 56 26 70" stroke="#5d574d" strokeWidth="0.9" fill="none" opacity="0.4" />
      <ellipse cx="34" cy="64" rx="5" ry="3.6" fill="none" stroke="#e9e2d2" strokeWidth="1" opacity="0.55" />
      {/* Eye hole, the cork showing through. */}
      <path d="M50 49 C 56 42 68 43 72 50 C 68 57 56 58 50 49 Z" fill="#9c7146" stroke="#3b362f" strokeWidth="1.6" />
    </>
  )
  return (
    <svg viewBox="0 -26 160 146" className="hb-mm block w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="mm-fore" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#bdb6a9" />
          <stop offset="1" stopColor="#8e887d" />
        </linearGradient>
        <linearGradient id="mm-hind" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a39c90" />
          <stop offset="1" stopColor="#7b756b" />
        </linearGradient>
      </defs>
      {/* Its shadow on the cork, thrown down and right by the bulb. */}
      <g transform="translate(5 7)" opacity="0.35" fill="#1a0e06">
        <path d={FORE_L} />
        <path d={HIND_L} transform={HIND_FIT} />
        <g transform="matrix(-1 0 0 1 160 0)">
          <path d={FORE_L} />
          <path d={HIND_L} transform={HIND_FIT} />
        </g>
      </g>
      {/* The string it hangs from, up to the pin. */}
      <path d="M12 46 L 80 -5 L 148 46" fill="none" stroke="#2a2622" strokeWidth="1.4" strokeLinecap="round" />
      <g className="hb-mm-wings">
        {half}
        <g transform="matrix(-1 0 0 1 160 0)">{half}</g>
      </g>
      {/* The body down the middle, and the antennae. */}
      <path d="M80 36 C 86 38 87 50 86 64 C 85 78 83 86 80 92 C 77 86 75 78 74 64 C 73 50 74 38 80 36 Z" fill="#6a645a" stroke="#3b362f" strokeWidth="1" />
      <path d="M74.6 46 l -2 -1 M74.2 54 l -2.2 0 M74.4 62 l -2 1 M85.4 46 l 2 -1 M85.8 54 l 2.2 0 M85.6 62 l 2 1 M75.4 72 l -1.8 1.4 M84.6 72 l 1.8 1.4" stroke="#5a554c" strokeWidth="1" strokeLinecap="round" />
      <path d="M76.6 52 H 83.4 M76.4 60 H 83.6 M76.8 68 H 83.2 M77.6 76 H 82.4 M78.6 84 H 81.4" stroke="#4a453d" strokeWidth="0.8" />
      <g fill="none" stroke="#4a453d" strokeLinecap="round">
        <path d="M78 39 C 74 28 66 16 56 10" strokeWidth="1.3" />
        <path d="M82 39 C 86 28 94 16 104 10" strokeWidth="1.3" />
        <path d="M75 30 l -4 -1 M75 30 l 1 -4 M71 24 l -4 0 M71 24 l 1 -4 M66 18 l -4 0 M66 18 l 0 -4 M61 14 l -3 0 M61 14 l 0 -3" strokeWidth="0.7" />
        <path d="M85 30 l 4 -1 M85 30 l -1 -4 M89 24 l 4 0 M89 24 l -1 -4 M94 18 l 4 0 M94 18 l 0 -4 M99 14 l 3 0 M99 14 l 0 -3" strokeWidth="0.7" />
      </g>
    </svg>
  )
}

const SR_LINE =
  'The bulb goes out. Paper moths pour out of the mask, circle the dead bulb and settle on the wall in the shape of a light bulb. Its filament glows, the glow fills the glass, and the real bulb comes back on.'

/**
 * The scene itself: a canvas over the stage while it plays. Started by bumping `run`; calls
 * `onDone` when it has finished or been skipped (a click or tap anywhere, Escape, or the Skip
 * button). The calm version for reduced motion dims the room and lets the moth bulb fade in and glow.
 */
export function MothScene({
  run,
  stage,
  lite,
  reduced,
  onDone,
}: {
  run: number
  stage: RefObject<HTMLDivElement | null>
  lite: boolean
  reduced: boolean
  onDone: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const skipBtn = useRef<HTMLButtonElement>(null)
  const skipRef = useRef<() => void>(() => {})
  const doneRef = useRef(onDone)
  const [live, setLive] = useState(false)

  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    if (live) skipBtn.current?.focus({ preventScroll: true })
  }, [live])

  useEffect(() => {
    if (!run) return
    const st = stage.current
    const cv = canvas.current
    const ctx = cv?.getContext('2d')
    const maskEl = st?.querySelector<HTMLElement>('[data-mothmask]')
    const bulbEl = st?.querySelector('.hb-bulb')
    const boardEl = st?.querySelector('.hb-board')
    if (!st || !cv || !ctx || !maskEl || !bulbEl || !boardEl) {
      doneRef.current()
      return
    }
    const section = st.closest('.hb-section')
    const sr = st.getBoundingClientRect()
    const centre = (r: DOMRect) => ({ x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2 })
    // The moth bulb goes on the part of the board that's in view (on a phone it scrolls sideways),
    // above my head.
    const br = boardEl.getBoundingClientRect()
    const left = Math.max(br.left, sr.left)
    const right = Math.min(br.right, sr.right)
    const top = Math.max(br.top, sr.top)
    const bottom = Math.min(br.bottom, sr.bottom)
    const vw = Math.max(0, right - left)
    const vh = Math.max(0, bottom - top)
    const bh = Math.min(vh * 0.54, (vw * 0.8) / 0.64)
    const shape = { x: (left + right) / 2 - sr.left, y: top - sr.top + vh * 0.04 + bh / 2, h: bh }
    const w = sr.width
    const h = sr.height
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5)
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const swarm = planSwarm({
      w,
      h,
      from: centre(maskEl.getBoundingClientRect()),
      bulb: centre(bulbEl.getBoundingClientRect()),
      shape,
      count: lite ? 30 : w < 700 ? 42 : 64,
      reduced,
      seed: run * 7919,
    })
    const sp = getSprites()
    const c = ctx as unknown as Ctx2D
    setLive(true)
    section?.classList.add('is-moths')

    let raf = 0
    let skipAt = 0
    let skipReq = false
    let skipTimer = 0
    let finished = false
    const start = performance.now()
    const finish = () => {
      if (finished) return
      finished = true
      cancelAnimationFrame(raf)
      clearTimeout(skipTimer)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, cv.width, cv.height)
      section?.classList.remove('is-moths', 'is-moth-dark')
      if (document.activeElement === skipBtn.current) maskEl.focus({ preventScroll: true })
      setLive(false)
      doneRef.current()
    }
    const frame = (now: number) => {
      const t = (now - start) / MOTHS_K
      let fade = 1
      if (skipReq && !skipAt) skipAt = now
      if (skipAt) {
        fade = 1 - (now - skipAt) / 320
        if (fade <= 0) return finish()
      }
      drawSwarm(c, swarm, t, sp, fade)
      section?.classList.toggle('is-moth-dark', darkAt(swarm, t) * fade > 0.45)
      if (t >= swarm.duration) return finish()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    // The fade runs on the frame clock, which can lag the wall clock; the timer ends it regardless.
    const skip = () => {
      if (skipReq) return
      skipReq = true
      skipTimer = window.setTimeout(finish, 600)
    }
    skipRef.current = skip
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') skip()
    }
    const onHide = () => {
      if (document.hidden) finish()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onHide)
    cv.addEventListener('pointerdown', skip)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onHide)
      cv.removeEventListener('pointerdown', skip)
      finish()
    }
  }, [run, stage, lite, reduced])

  return (
    <>
      <canvas ref={canvas} aria-hidden className={`hb-moths ${live ? 'is-live' : ''}`} />
      {live && (
        <button ref={skipBtn} type="button" className="hb-moths-skip" onClick={() => skipRef.current()}>
          Skip
        </button>
      )}
      <p role="status" className="sr-only">
        {live ? SR_LINE : ''}
      </p>
    </>
  )
}
