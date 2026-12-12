import { useEffect, useRef, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { appleEase, trackSpring } from '../../../lib/motion'
import { useFinePointer } from '../../../hooks/useFinePointer'
import { site } from '../../../data/site'
import { stepAt, stepRange, WORK_STEPS, type WorkStep } from './steps'
import { canRunWebGL } from './webgl'
import { HoodiePoster } from './HoodiePoster'
import type { SceneHandle } from './scene'

type Mode = 'idle' | 'loading' | 'ready' | 'poster'

const FIRST_NAME = site.name.split(' ')[0].toUpperCase()
// Autoplay length when the section isn't pinned (short landscape screens).
const AUTOPLAY_S = 7

function useMedia(query: string): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatch(mql.matches)
    onChange()
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return match
}

function Caption({
  step,
  index,
  active,
  progress,
  showAll,
}: {
  step: WorkStep
  index: number
  active: boolean
  progress: MotionValue<number>
  showAll: boolean
}) {
  const fill = useTransform(progress, stepRange(index), [0, 1], { clamp: true })
  const on = active || showAll
  return (
    <li
      className={`ws-step relative pl-5 transition-[opacity,transform] duration-500 ${on ? 'opacity-100' : 'opacity-45'}`}
      style={{ transitionTimingFunction: `cubic-bezier(${appleEase.join(',')})` }}
      aria-current={active && !showAll ? 'step' : undefined}
    >
      <span aria-hidden className="absolute left-0 top-1 bottom-1 w-px bg-border">
        {!showAll && <motion.span className="absolute inset-x-0 top-0 h-full origin-top bg-accent" style={{ scaleY: fill }} />}
      </span>
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:text-[11px]">
        <span className={on ? 'text-accent' : ''}>0{index + 1}</span> · {step.key}
      </p>
      <h3 className="mt-1 text-sm font-semibold text-ink sm:text-base">{step.title}</h3>
      <p className="mt-1 hidden text-sm leading-relaxed text-muted sm:block">{step.body}</p>
    </li>
  )
}

/**
 * "How I ship": a pinned scroll scene between the hero and About. A hooded figure in
 * headphones holds out a MacBook; scrolling opens the lid and walks the screen through design,
 * code, deploy and a live app, with the name set huge behind the figure.
 *
 * Degrades in steps: no WebGL 2 → an SVG poster; reduced motion → the finished scene, unpinned
 * and still; a short landscape screen → unpinned, plays once when it comes into view.
 */
export function Workstation() {
  const reduced = !!useReducedMotion()
  const tallEnough = useMedia('(min-height: 540px)')
  const wide = useMedia('(min-width: 998px)')
  const pinned = !reduced && tallEnough
  const fine = useFinePointer()

  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<SceneHandle | null>(null)
  const [mode, setMode] = useState<Mode>('idle')
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)
  const [active, setActive] = useState(0)

  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const smooth = useSpring(scrollYProgress, trackSpring)
  const manual = useMotionValue(reduced ? 1 : 0)
  const driver = pinned ? smooth : manual
  const pinnedRef = useRef(pinned)
  pinnedRef.current = pinned

  // The name behind the figure drifts and settles as the scene plays.
  const nameScaleScroll = useTransform(smooth, [0, 0.3, 1], [1.14, 1, 0.94])
  const nameYScroll = useTransform(smooth, [0, 1], ['6%', '-6%'])
  const nameScaleStatic = useTransform(manual, [0, 1], [1.08, 1])

  // Load the 3D code once the section is within ~1.5 screens, never earlier.
  useEffect(() => {
    const el = track.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '150% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const el = track.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '10% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!near || mode !== 'idle') return
    setMode(canRunWebGL() ? 'loading' : 'poster')
  }, [near, mode])

  // Create the scene once its canvas exists. Rebuilt only if reduced motion flips; torn down
  // if the GPU drops the context (mode → poster).
  const wantScene = mode === 'loading' || mode === 'ready'
  useEffect(() => {
    if (!wantScene) return
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    let handle: SceneHandle | null = null
    import('./scene')
      .then(({ createScene }) => {
        if (cancelled) return
        const lite = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
        handle = createScene(canvas, { reduced, lite, onContextLost: () => setMode('poster') })
        sceneRef.current = handle
        const rect = stage.current?.getBoundingClientRect()
        if (rect) handle.resize(rect.width, rect.height, rect.width >= 998)
        handle.setProgress(pinnedRef.current ? scrollYProgress.get() : manual.get())
        setMode('ready')
      })
      .catch((err: unknown) => {
        console.warn('[workstation] 3D scene unavailable, showing the poster', err)
        if (!cancelled) setMode('poster')
      })
    return () => {
      cancelled = true
      handle?.dispose()
      sceneRef.current = null
    }
  }, [wantScene, reduced, scrollYProgress, manual])

  // Size the canvas to the stage. The stage is 100svh, so iOS Safari's toolbar showing and
  // hiding doesn't resize it (and doesn't make the canvas reallocate mid-scroll).
  useEffect(() => {
    const el = stage.current
    if (!el || mode !== 'ready') return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      sceneRef.current?.resize(width, height, width >= 998)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [mode])

  // Only render while on screen and the tab is visible.
  useEffect(() => {
    if (mode !== 'ready') return
    const update = () => sceneRef.current?.setRunning(visible && document.visibilityState === 'visible')
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [visible, mode])

  // Unpinned: play the story once when it first comes into view.
  useEffect(() => {
    if (pinned) return
    if (reduced) {
      manual.set(1)
      return
    }
    if (!visible || manual.get() > 0) return
    const controls = animate(manual, 1, { duration: AUTOPLAY_S, ease: 'linear' })
    return () => controls.stop()
  }, [pinned, reduced, visible, manual])

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (pinned) sceneRef.current?.setProgress(v)
  })
  useMotionValueEvent(manual, 'change', (v) => {
    if (!pinned) {
      sceneRef.current?.setProgress(v)
      setActive(stepAt(v))
    }
  })
  useMotionValueEvent(smooth, 'change', (v) => {
    if (pinned) setActive(stepAt(v))
  })

  // The head turns toward the cursor (mouse and trackpad only; touch scrolls the page).
  useEffect(() => {
    if (!fine || reduced || mode !== 'ready') return
    const onMove = (e: PointerEvent) => {
      sceneRef.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [fine, reduced, mode])

  const showAll = reduced
  const current = WORK_STEPS[active]

  return (
    <section
      id="workstation"
      ref={track}
      aria-labelledby="workstation-title"
      className={`ws-track relative w-full ${pinned ? 'ws-pinned' : ''}`}
    >
      <a
        href="#about"
        className="sr-only z-20 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-6 focus:top-24"
      >
        Skip the 3D scene
      </a>

      <div ref={stage} className="ws-stage">
        <div aria-hidden className="ws-signal" />

        <motion.p
          aria-hidden
          className="ws-name"
          style={pinned ? { scale: nameScaleScroll, y: nameYScroll } : reduced ? undefined : { scale: nameScaleStatic }}
        >
          <span className="ws-name-glow">{FIRST_NAME}</span>
          <span className="ws-name-fill">{FIRST_NAME}</span>
        </motion.p>

        <div className="ws-figure" aria-hidden={mode !== 'poster'}>
          {mode === 'poster' ? (
            <div className="ws-poster">
              <HoodiePoster />
            </div>
          ) : (
            (mode === 'loading' || mode === 'ready') && (
              <canvas ref={canvasRef} className={`ws-canvas ${mode === 'ready' ? 'is-ready' : ''}`} />
            )
          )}
        </div>

        <div className="ws-copy">
          <div className="ws-heading">
            <p className="font-mono text-xs text-accent">// how I ship</p>
            <h2 id="workstation-title" className="mt-2 text-2xl font-bold leading-tight tracking-[-0.02em] text-ink sm:text-3xl">
              From idea to <span className="text-gradient-accent">live</span>, on one machine.
            </h2>
          </div>
          <ol className="ws-steps">
            {WORK_STEPS.map((step, i) => (
              <Caption key={step.key} step={step} index={i} active={i === active} progress={driver} showAll={showAll} />
            ))}
          </ol>
        </div>

        {!showAll && (
          <p aria-hidden className="ws-counter font-mono">
            <span className="text-accent">0{active + 1}</span>
            <span className="text-muted"> / 0{WORK_STEPS.length}</span>
            {wide && <span className="ml-3 text-muted">~/apurva $ {current.cmd}</span>}
          </p>
        )}
        <p className="sr-only">
          A stylised 3D figure in a hooded gym hoodie and headphones holds out an open MacBook. As you scroll, the
          screen moves from a design file, to code being typed, to a deploy log, to Visor running live.
        </p>
      </div>
    </section>
  )
}
