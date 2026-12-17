import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { TbArrowDown } from 'react-icons/tb'
import { appleEase } from '../../../lib/motion'
import { useFinePointer } from '../../../hooks/useFinePointer'
import { useIntro } from '../../../hooks/useIntro'
import { useKeySequence } from '../../../hooks/useKeySequence'
import { useUi } from '../../../lib/ui'
import { site } from '../../../data/site'
import { ScrambleText } from '../HeroEffects'
import { canRunWebGL } from './webgl'
import { HoodiePoster } from './HoodiePoster'
import { HeroName } from './HeroName'
import { NightCity } from './NightCity'
import type { SceneHandle } from './scene'

type Mode = 'idle' | 'loading' | 'ready' | 'poster'

const FIRST_NAME = site.name.split(' ')[0].toUpperCase()
const NAME_SEQUENCE = FIRST_NAME.toLowerCase().split('')
const TAP_SLOP = 8
const LONG_PRESS_MS = 600

/**
 * The hero, one screen tall and nothing more: a faceless hooded figure in headphones stands in
 * the middle with a shut MacBook in his left hand and his right hand in his pocket, a night city
 * behind him and the name set huge behind that. His head follows the mouse (or a finger, or a
 * tilt on Android); scrolling lifts him a little as the hero leaves, and the scene stops there.
 *
 * Kept light on purpose: the 3D renders only while the hero is on screen and the tab is visible,
 * and falls back to a still picture of the same shot without WebGL 2, when the GPU drops the
 * context, or when frames stay slow at the lowest resolution. Reduced motion gets the still scene.
 *
 * Easter eggs: tap the hood (he shakes his head), the headphones (a headbang) or the MacBook;
 * long-press the figure; type the name anywhere.
 */
export function Workstation() {
  const reduced = !!useReducedMotion()
  const introDone = useIntro()
  const fine = useFinePointer()
  const matrix = useUi((s) => s.matrix)

  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<SceneHandle | null>(null)
  const [mode, setMode] = useState<Mode>('idle')
  const [visible, setVisible] = useState(true)
  const [decrypt, setDecrypt] = useState(0)
  const [hacker, setHacker] = useState(false)
  const [poked, setPoked] = useState(false)

  // 0 with the hero in full view, 1 once it has scrolled off the top.
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] })
  // The words lift and fade a little faster than the figure, so the next section reads clean.
  const copyOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0])
  const copyY = useTransform(scrollYProgress, [0, 0.45], ['0rem', '-2rem'])
  const nameY = useTransform(scrollYProgress, [0, 1], ['0%', '-10%'])
  const cueOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0])

  useEffect(() => {
    const el = section.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // The hero is the first screen, so the 3D starts loading right after the first paint.
  useEffect(() => {
    if (mode !== 'idle') return
    const id = requestAnimationFrame(() => setMode(canRunWebGL() ? 'loading' : 'poster'))
    return () => cancelAnimationFrame(id)
  }, [mode])

  // Create the scene once its canvas exists. Rebuilt only if reduced motion flips; torn down if
  // the GPU drops the context or frames stay too slow (mode → poster).
  const wantScene = mode === 'loading' || mode === 'ready'
  useEffect(() => {
    if (!wantScene) return
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    let handle: SceneHandle | null = null
    const toPoster = () => {
      if (!cancelled) setMode('poster')
    }
    import('./scene')
      .then(({ createScene }) => {
        if (cancelled) return
        const lite =
          window.matchMedia('(max-width: 767px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4
        handle = createScene(canvas, {
          reduced,
          lite,
          onContextLost: toPoster,
          onSlow: () => {
            console.info('[workstation] frames are slow on this device, showing the still picture instead')
            toPoster()
          },
        })
        sceneRef.current = handle
        handle.resize(canvas.clientWidth, canvas.clientHeight)
        handle.setScroll(scrollYProgress.get())
        // The still picture stays up until the figure model has loaded, and stays if it can't.
        return handle.ready.then(() => {
          if (!cancelled) setMode('ready')
        })
      })
      .catch((err: unknown) => {
        console.warn('[workstation] 3D scene unavailable, showing the poster', err)
        toPoster()
      })
    return () => {
      cancelled = true
      handle?.dispose()
      sceneRef.current = null
    }
  }, [wantScene, reduced, scrollYProgress])

  // Draw at the canvas's own size. Its box is sized in svh, so iOS Safari's toolbar showing and
  // hiding does not resize it mid-scroll.
  useEffect(() => {
    const el = canvasRef.current
    if (!el || mode !== 'ready') return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      sceneRef.current?.resize(width, height)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [mode])

  // Only render while the hero is on screen, the tab is visible and the intro has finished (so
  // the opening dolly plays where it can be seen).
  useEffect(() => {
    if (mode !== 'ready') return
    const update = () => sceneRef.current?.setRunning(visible && introDone && document.visibilityState === 'visible')
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [visible, mode, introDone])

  useMotionValueEvent(scrollYProgress, 'change', (v) => sceneRef.current?.setScroll(v))

  // ── Pointer: the head follows the cursor, or a finger on the hero, or a tilt on Android ──
  useEffect(() => {
    if (reduced || mode !== 'ready') return
    const el = stage.current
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
    const toRest = () => sceneRef.current?.setPointer(0, 0)
    const onLeave = (e: MouseEvent) => {
      if (!e.relatedTarget) toRest()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('mouseout', onLeave)
    window.addEventListener('blur', toRest)
    el?.addEventListener('touchmove', onTouch, { passive: true })
    el?.addEventListener('touchend', toRest, { passive: true })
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
      window.removeEventListener('blur', toRest)
      el?.removeEventListener('touchmove', onTouch)
      el?.removeEventListener('touchend', toRest)
      if (tilt) window.removeEventListener('deviceorientation', onTilt)
    }
  }, [reduced, mode, fine])

  // Parallax for the name and the city, from the pointer, as CSS variables (no React re-render).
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

  const press = useRef<{ x: number; y: number; id: number; timer: number; long: boolean } | null>(null)
  const hoverAt = useRef(0)

  const pickAt = useCallback((clientX: number, clientY: number) => {
    const el = canvasRef.current
    const scene = sceneRef.current
    if (!el || !scene) return null
    const rect = el.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return null
    return scene.pick(((clientX - rect.left) / rect.width) * el.clientWidth, ((clientY - rect.top) / rect.height) * el.clientHeight)
  }, [])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== 'ready' || (e.target as HTMLElement).closest('a,button')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (!pickAt(e.clientX, e.clientY)) return
    const timer = window.setTimeout(() => {
      if (!press.current) return
      press.current.long = true
      setHacker((h) => !h)
      setPoked(true)
      navigator.vibrate?.(30)
    }, LONG_PRESS_MS)
    press.current = { x: e.clientX, y: e.clientY, id: e.pointerId, timer, long: false }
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
    if (!part) return
    sceneRef.current?.poke(part)
    setPoked(true)
  }

  return (
    <section id="home" ref={section} aria-labelledby="home-title" className="ws-hero-section">
      <a
        href="#intro"
        className="sr-only z-30 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-6 focus:top-24"
      >
        Skip the 3D scene
      </a>

      <div
        ref={stage}
        className="ws-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={cancelPress}
        onPointerLeave={cancelPress}
        onContextMenu={(e) => press.current && e.preventDefault()}
      >
        <NightCity />
        <div aria-hidden className="ws-signal" />

        <motion.div aria-hidden className="ws-name" style={reduced ? undefined : { y: nameY }}>
          <HeroName word={FIRST_NAME} reduced={reduced} decrypt={decrypt} />
        </motion.div>

        <div className="ws-figure" aria-hidden={mode !== 'poster'}>
          {mode !== 'ready' && (
            <div className={`ws-poster ${mode === 'loading' ? 'is-loading' : ''}`}>
              <HoodiePoster />
            </div>
          )}
          {(mode === 'loading' || mode === 'ready') && (
            <canvas ref={canvasRef} className={`ws-canvas ${mode === 'ready' ? 'is-ready' : ''}`} />
          )}
        </div>

        <motion.div className="ws-copy-wrap" style={reduced ? undefined : { opacity: copyOpacity, y: copyY }}>
          <motion.div
            className="ws-hero"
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
        </motion.div>

        <motion.a
          href="#intro"
          className="ws-cue"
          style={{ opacity: cueOpacity }}
          initial={reduced ? false : { opacity: 0 }}
          animate={introDone ? { opacity: 1 } : undefined}
          transition={{ delay: 1.1, duration: 0.6 }}
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.18em]">More below</span>
          <TbArrowDown aria-hidden className="ws-cue-arrow h-4 w-4" />
        </motion.a>

        {mode === 'ready' && !poked && (
          <p aria-hidden className="ws-hint font-mono">
            psst… {fine ? 'click' : 'tap'} the hood, the headphones or the MacBook
          </p>
        )}

        <p className="sr-only">
          A stylised 3D figure in a black Bluorng hoodie and headphones, with scrolling code where the face would be, stands
          against a city at night. He holds a shut MacBook in his left hand and keeps his right hand in his pocket, and his
          head turns to follow your pointer.
        </p>
      </div>
    </section>
  )
}
