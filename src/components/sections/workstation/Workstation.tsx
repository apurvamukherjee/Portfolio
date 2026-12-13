import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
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
import { TbArrowDown } from 'react-icons/tb'
import { appleEase, trackSpring } from '../../../lib/motion'
import { useFinePointer } from '../../../hooks/useFinePointer'
import { useIntro } from '../../../hooks/useIntro'
import { useKeySequence } from '../../../hooks/useKeySequence'
import { useUi } from '../../../lib/ui'
import { site } from '../../../data/site'
import { ScrambleText } from '../HeroEffects'
import { stepAt, stepRange, WORK_STEPS, type WorkStep } from './steps'
import { canRunWebGL } from './webgl'
import { HoodiePoster } from './HoodiePoster'
import { HeroName } from './HeroName'
import type { SceneHandle } from './scene'
import { useChapters } from './useChapters'
import { ChapterGuide } from '../../story/ChapterGuide'
import { docTop, installStoryScroll } from '../../../lib/smoothScroll'

type Mode = 'idle' | 'loading' | 'ready' | 'poster'

const FIRST_NAME = site.name.split(' ')[0].toUpperCase()
const NAME_SEQUENCE = FIRST_NAME.toLowerCase().split('')
// Autoplay length when the section isn't pinned (short landscape screens).
const AUTOPLAY_S = 7
const TAP_SLOP = 8
const LONG_PRESS_MS = 600
const DOUBLE_TAP_MS = 320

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
 * The hero: a pinned 3D scene that is the first thing on the page. A faceless hooded figure in
 * headphones holds a MacBook with the lid shut and the name set huge behind; scrolling opens the
 * lid and walks the screen through design, code, deploy and a live app.
 *
 * Degrades in steps: while the 3D loads, and without WebGL 2, an SVG poster of the same shot;
 * reduced motion → the finished scene, still, with the story in normal flow below; a short
 * landscape screen → unpinned, plays once when it comes into view.
 *
 * Easter eggs: tap the MacBook, the hood or the headphones; double-tap the open MacBook;
 * long-press the figure; type the name anywhere.
 */
/**
 * `children` are the story's chapters. On screens tall enough to pin, the 3D stage stays fixed
 * behind all of them and the figure moves with each chapter; otherwise they follow the hero as
 * plain sections.
 */
export function Workstation({ children }: { children?: ReactNode }) {
  const reduced = !!useReducedMotion()
  const introDone = useIntro()
  const tallEnough = useMedia('(min-height: 540px)')
  const wide = useMedia('(min-width: 998px)')
  const pinned = !reduced && tallEnough
  const fine = useFinePointer()
  const matrix = useUi((s) => s.matrix)

  const track = useRef<HTMLElement>(null)
  const storyRef = useRef<HTMLDivElement>(null)
  const flowRef = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<SceneHandle | null>(null)
  const [mode, setMode] = useState<Mode>('idle')
  const [visible, setVisible] = useState(true)
  const [active, setActive] = useState(0)
  const [decrypt, setDecrypt] = useState(0)
  const [hacker, setHacker] = useState(false)
  const [poked, setPoked] = useState(false)

  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const smooth = useSpring(scrollYProgress, trackSpring)
  const manual = useMotionValue(reduced ? 1 : 0)
  const driver = pinned ? smooth : manual
  const pinnedRef = useRef(pinned)
  pinnedRef.current = pinned
  const wideRef = useRef(wide)
  wideRef.current = wide

  // First look: name and one line. As the lid starts to open they make way for the story.
  const heroOpacity = useTransform(smooth, [0.015, 0.08], [1, 0])
  const heroY = useTransform(smooth, [0, 0.08], ['0rem', '-1.5rem'])
  const storyOpacity = useTransform(smooth, [0.07, 0.15], [0, 1])
  const storyY = useTransform(smooth, [0.07, 0.15], ['1.5rem', '0rem'])
  const storyEvents = useTransform(smooth, (v) => (v > 0.07 ? 'auto' : 'none'))
  const cueOpacity = useTransform(smooth, [0, 0.04], [1, 0])
  // Hand-off at the end of the track: the scene settles back and dims while the next section
  // rises over its lower edge, so there is no hard cut between the two.
  const exit = useTransform(smooth, [0.84, 1], [0, 1], { clamp: true })
  // The figure stays with the reader into the chapters, so it only settles back a touch; the
  // name behind it fades out as the next chapter boots.
  const figureScale = useTransform(exit, [0, 1], [1, 0.965])
  const nameOpacity = useTransform(exit, [0, 1], [1, 0])
  const storyLeave = useTransform([storyOpacity, exit], ([a, b]: number[]) => a * (1 - b))
  const hintOpacity = useTransform(exit, [0, 0.5], [1, 0])

  // The name behind the figure: settles as the scene plays and, on wide screens, slides right
  // with the figure to clear the story column.
  const nameScaleScroll = useTransform(smooth, [0, 0.3, 1], [1.06, 1, 0.94])
  const nameYScroll = useTransform(smooth, [0, 1], ['4%', '-6%'])
  const nameXScroll = useTransform(smooth, [0.06, 0.18], ['0vw', wide ? '13vw' : '0vw'])

  // In the story the stage is on screen for every chapter, so watch the whole story.
  useEffect(() => {
    const el = pinned ? storyRef.current : track.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '10% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [pinned])

  // Where the reader is among the chapters drives the camera and the screen.
  const lastChapter = useRef<[number, number]>([0, 0])
  useChapters(flowRef, pinned, (pos, local) => {
    lastChapter.current = [pos, local]
    sceneRef.current?.setChapter(pos, local)
  })

  // Clear stopping points: when the reader comes to rest just short of a chapter's title card,
  // the page eases the rest of the way so the card sits square on the screen.
  useEffect(() => {
    const flow = flowRef.current
    if (!pinned || !flow) return
    return installStoryScroll({
      stops: () => Array.from(flow.querySelectorAll<HTMLElement>('[data-chapter]'), docTop),
    })
  }, [pinned])

  // The hero is the first screen, so the 3D starts loading right after the first paint.
  useEffect(() => {
    if (mode !== 'idle') return
    const id = requestAnimationFrame(() => setMode(canRunWebGL() ? 'loading' : 'poster'))
    return () => cancelAnimationFrame(id)
  }, [mode])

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
        // Draw at the canvas's own size: on phones the canvas sits in a shorter box than the
        // stage, and drawing for the stage there would stretch the figure sideways.
        handle.resize(canvas.clientWidth, canvas.clientHeight, wideRef.current && pinnedRef.current)
        handle.setProgress(pinnedRef.current ? scrollYProgress.get() : manual.get())
        handle.setChapter(...lastChapter.current)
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

  // Size the drawing to the canvas's own box (its layout size, so the figure's scroll zoom doesn't
  // count). That box hangs off the stage, which is 100svh, so iOS Safari's toolbar showing and
  // hiding doesn't resize it (and doesn't make the canvas reallocate mid-scroll).
  useEffect(() => {
    const el = canvasRef.current
    if (!el || mode !== 'ready') return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      sceneRef.current?.resize(width, height, wideRef.current && pinnedRef.current)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [mode, wide, pinned])

  // Only render while on screen, the tab is visible and the intro has finished (so the opening
  // dolly plays where it can be seen).
  useEffect(() => {
    if (mode !== 'ready') return
    const update = () => sceneRef.current?.setRunning(visible && introDone && document.visibilityState === 'visible')
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [visible, mode, introDone])

  // Unpinned: play the story once when it first comes into view.
  useEffect(() => {
    if (pinned) return
    if (reduced) {
      manual.set(1)
      return
    }
    if (!visible || !introDone || manual.get() > 0) return
    const controls = animate(manual, 1, { duration: AUTOPLAY_S, ease: 'linear' })
    return () => controls.stop()
  }, [pinned, reduced, visible, introDone, manual])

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

  // ── Pointer: the head follows the cursor, or a finger as it scrolls, or a tilt on Android ──
  useEffect(() => {
    if (reduced || mode !== 'ready') return
    const toScene = (x: number, y: number) =>
      sceneRef.current?.setPointer((x / window.innerWidth) * 2 - 1, (y / window.innerHeight) * 2 - 1)
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') toScene(e.clientX, e.clientY)
    }
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0]
      if (t) toScene(t.clientX, t.clientY)
    }
    // Back to rest, gently, when the pointer leaves the window or the finger lifts.
    const onTouchEnd = () => sceneRef.current?.setPointer(0, 0)
    const onLeave = (e: MouseEvent) => {
      if (!e.relatedTarget) sceneRef.current?.setPointer(0, 0)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('mouseout', onLeave)
    window.addEventListener('blur', onTouchEnd)
    const el = stage.current
    el?.addEventListener('touchmove', onTouch, { passive: true })
    el?.addEventListener('touchend', onTouchEnd, { passive: true })
    // Tilt, where the browser gives it without a permission prompt (Android Chrome). iOS asks
    // for permission, so it is skipped there rather than interrupting with a prompt.
    const Orientation = window.DeviceOrientationEvent as unknown as { requestPermission?: unknown } | undefined
    const tilt = !fine && Orientation && typeof Orientation.requestPermission !== 'function'
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      sceneRef.current?.setPointer(e.gamma / 35, (e.beta - 50) / 40)
    }
    if (tilt) window.addEventListener('deviceorientation', onTilt, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('mouseout', onLeave)
      window.removeEventListener('blur', onTouchEnd)
      el?.removeEventListener('touchmove', onTouch)
      el?.removeEventListener('touchend', onTouchEnd)
      if (tilt) window.removeEventListener('deviceorientation', onTilt)
    }
  }, [reduced, mode, fine])

  // Parallax for the name's layers, from the pointer, as CSS variables (no React re-render).
  useEffect(() => {
    if (reduced || !fine) return
    const el = stage.current
    if (!el) return
    let raf = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3))
        el.style.setProperty('--py', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3))
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [reduced, fine])

  // ── Easter eggs ──────────────────────────────────────────────────────────────────────
  useEffect(() => {
    sceneRef.current?.setHacker(hacker || matrix)
  }, [hacker, matrix, mode])

  useKeySequence(NAME_SEQUENCE, () => {
    setDecrypt((n) => n + 1)
    sceneRef.current?.reveal(FIRST_NAME)
  })

  useEffect(() => {
    console.info(
      '%c</> apurva.space%c\nYou opened the console, so here are some secrets:\n· tap the hood, the headphones or the MacBook\n· long-press the figure\n· type "apurva" anywhere, "sudo" or ~ for a terminal, or the Konami code',
      'color:#ff2a2a;font:700 14px JetBrains Mono,monospace',
      'color:inherit;font:12px JetBrains Mono,monospace',
    )
  }, [])

  const press = useRef<{ x: number; y: number; t: number; id: number; timer: number; long: boolean } | null>(null)
  const lastTap = useRef({ t: 0, part: '' })
  const hoverAt = useRef(0)

  const pickAt = useCallback((clientX: number, clientY: number) => {
    const el = canvasRef.current
    const scene = sceneRef.current
    if (!el || !scene) return null
    // The box on screen can be zoomed by the scroll; map back to the canvas's own pixels.
    const rect = el.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return null
    return scene.pick(((clientX - rect.left) / rect.width) * el.clientWidth, ((clientY - rect.top) / rect.height) * el.clientHeight)
  }, [])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== 'ready' || (e.target as HTMLElement).closest('a,button')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const part = pickAt(e.clientX, e.clientY)
    if (!part) return
    const timer = window.setTimeout(() => {
      if (!press.current) return
      press.current.long = true
      setHacker((h) => !h)
      setPoked(true)
      navigator.vibrate?.(30)
    }, LONG_PRESS_MS)
    press.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, timer, long: false }
  }

  const cancelPress = () => {
    if (press.current) window.clearTimeout(press.current.timer)
    press.current = null
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = press.current
    if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > TAP_SLOP) cancelPress()
    // A pointer cursor over the figure, on mouse, checked a few times a second.
    if (e.pointerType === 'mouse' && mode === 'ready' && stage.current) {
      const now = performance.now()
      if (now - hoverAt.current > 120) {
        hoverAt.current = now
        stage.current.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : ''
      }
    }
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = press.current
    cancelPress()
    if (!p || p.long || p.id !== e.pointerId) return
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > TAP_SLOP) return
    const part = pickAt(e.clientX, e.clientY)
    const scene = sceneRef.current
    if (!part || !scene) return
    const now = performance.now()
    const double = part === 'laptop' && lastTap.current.part === 'laptop' && now - lastTap.current.t < DOUBLE_TAP_MS
    lastTap.current = { t: double ? 0 : now, part }
    scene.poke(double ? 'laptop-double' : part)
    setPoked(true)
  }

  const scrollOn = () => {
    window.scrollBy({ top: window.innerHeight * 0.9, behavior: reduced ? 'auto' : 'smooth' })
  }

  const showAll = !pinned
  const current = WORK_STEPS[active]

  const story = (
    <motion.div
      className="ws-copy"
      style={pinned ? { opacity: storyLeave, y: storyY, pointerEvents: storyEvents } : undefined}
    >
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
    </motion.div>
  )

  const stageEl = (
    <div
      ref={stage}
      className={`ws-stage ${pinned ? 'story-stage' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={cancelPress}
      onPointerLeave={cancelPress}
      onContextMenu={(e) => press.current && e.preventDefault()}
    >
      <div aria-hidden className="ws-signal" />
      <div aria-hidden className="ws-grid" />

      <motion.div
        aria-hidden
        className="ws-name"
        style={pinned ? { scale: nameScaleScroll, y: nameYScroll, x: nameXScroll, opacity: nameOpacity } : undefined}
      >
        <HeroName word={FIRST_NAME} reduced={reduced} decrypt={decrypt} />
      </motion.div>

      <motion.div
        className="ws-figure"
        aria-hidden={mode !== 'poster'}
        style={pinned ? { scale: figureScale } : undefined}
      >
        {mode !== 'ready' && (
          <div className={`ws-poster ${mode === 'loading' ? 'is-loading' : ''}`}>
            <HoodiePoster />
          </div>
        )}
        {(mode === 'loading' || mode === 'ready') && (
          <canvas ref={canvasRef} className={`ws-canvas ${mode === 'ready' ? 'is-ready' : ''}`} />
        )}
      </motion.div>

      <motion.div
        className="ws-hero"
        style={pinned ? { opacity: heroOpacity, y: heroY } : undefined}
        initial={reduced ? false : { opacity: 0, y: 16 }}
        animate={introDone ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.9, ease: appleEase, delay: 0.2 }}
      >
        <p className="font-mono text-sm text-accent">
          <ScrambleText text={site.greeting} play={introDone} className="cursor-default" />
        </p>
        <h1 id="home-title" className="ws-hero-title">
          {site.name}
        </h1>
        <p className="ws-hero-line">Software engineer at Mind Webs, Kolkata. I build web and phone apps end to end.</p>
      </motion.div>

      {pinned && (
        <motion.button
          type="button"
          onClick={scrollOn}
          className="ws-cue"
          style={{ opacity: cueOpacity }}
          initial={{ opacity: 0 }}
          animate={introDone ? { opacity: 1 } : undefined}
          transition={{ delay: 1.1, duration: 0.6 }}
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.18em]">Scroll to open</span>
          <TbArrowDown aria-hidden className="ws-cue-arrow h-4 w-4" />
        </motion.button>
      )}

      {mode === 'ready' && !poked && (
        <motion.p aria-hidden className="ws-hint font-mono" style={pinned ? { opacity: hintOpacity } : undefined}>
          psst… {fine ? 'click' : 'tap'} the hood, the headphones or the MacBook
        </motion.p>
      )}

      {pinned && story}

      {pinned && (
        <motion.p aria-hidden className="ws-counter font-mono" style={{ opacity: storyLeave }}>
          <span className="text-accent">0{active + 1}</span>
          <span className="text-muted"> / 0{WORK_STEPS.length}</span>
          {wide && <span className="ml-3 text-muted">~/apurva $ {current.cmd}</span>}
        </motion.p>
      )}
      <p className="sr-only">
        A stylised 3D figure in a black Bluorng hoodie and headphones, with scrolling code where the face would be, holds a
        MacBook. As you scroll, the lid opens and the screen moves from a design file, to code being typed, to a deploy
        log, to Visor running live.
      </p>
    </div>
  )

  if (pinned) {
    return (
      <div ref={storyRef} className="story">
        {stageEl}
        <div ref={flowRef} className="story-flow">
          <section id="home" ref={track} aria-labelledby="home-title" className="ws-track ws-pinned story-hero">
            <a
              href="#intro"
              className="sr-only z-30 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-6 focus:top-24"
            >
              Skip the 3D scene
            </a>
          </section>
          {children}
        </div>
        <ChapterGuide flowRef={flowRef} />
      </div>
    )
  }

  return (
    <>
      <section id="home" ref={track} aria-labelledby="home-title" className="ws-track relative w-full">
        <a
          href="#intro"
          className="sr-only z-30 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-6 focus:top-24"
        >
          Skip the 3D scene
        </a>

        {stageEl}
        <div className="ws-story-flow">{story}</div>
      </section>
      {children}
    </>
  )
}
