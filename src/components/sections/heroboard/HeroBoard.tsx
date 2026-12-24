import { useCallback, useEffect, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { TbArrowDown } from 'react-icons/tb'
import { projects } from '../../../data/projects'
import { site } from '../../../data/site'
import { BOARD_BUGS, BOARD_ITEMS, BOARD_STRINGS, CASE_NO, HB_H, HB_W, QUESTIONS, type NoteAction, type PinColor } from '../../../data/heroBoard'
import { useIntro } from '../../../hooks/useIntro'
import { useKeySequence } from '../../../hooks/useKeySequence'
import { INTRO_K } from '../../../lib/introSpeed'
import { useUi } from '../../../lib/ui'
import { openNotch } from '../../layout/visor-notch/openNotch'
import { OpenBook } from '../bookshelf/OpenBook'
import { BoardName } from './BoardName'
import { Bug, ItemBody, Splat } from './BoardPaper'
import { EvidenceBox } from './case/EvidenceBox'
import { HiddenInk, Microprint } from './case/HiddenInk'
import { Magnifier } from './case/Magnifier'
import { preloadPicture } from './case/picture'
import { Reveal } from './case/Reveal'
import { cascade, tick } from './case/sound'
import { Strings } from './case/Strings'
import { hasRung, rememberClosed, rememberRung, useVisits, wasClosed } from './case/useVisits'
import { CityMap } from './CityMap'
import { Figure, FigureSilhouette } from './Figure'
import { isLoose, pinDelay, pinPoint } from './geometry'
import { CASE_AUTO, LOOK_AUTO, LOOK_K, LOOK_MS, MOTHS_AUTO } from './mothParams'
import { MothScene } from './MothScene'
import { HAND, u } from './paper'
import { BoxOnFloor, Clock, Mug, Phone, RadioSet, Recorder } from './room/Floor'
import { TorchArt } from './room/Props'
import { Outside, Panes } from './room/Room'
import { useCalm } from './room/useCalm'
import { useWeather } from './room/useWeather'
import './room/room.css'

const FIRST_NAME = site.name.split(' ')[0].toUpperCase()
/** How long the pointer rests on one item before the board dims around it. */
const HOVER_DELAY_MS = 1200
/** The phone rings once a visit, after this long with the board up. */
const RING_AFTER_MS = 26_000
const RING_FOR_MS = 9_000
const NAME_SEQUENCE = FIRST_NAME.toLowerCase().split('')

const PIN_FILL: Record<PinColor, string> = {
  red: '#d7261e',
  yellow: '#e8b514',
  blue: '#2f6fd1',
  green: '#2e9e5b',
}

/** Already on the board when the bulb first flickers, so the flashes catch the poster in the dark. */
const ALREADY_UP = new Set(['poster', 'macbook'])
const LENS = BOARD_ITEMS.find((i) => i.kind === 'lens')!

const LINES = [
  'oh. hey.',
  "it's all on the board.",
  'the poster is where it started.',
  'click any photo, it opens the book.',
  'that torch on the hook? purple.',
  'five bugs are hiding on there.',
  'the bulb has a switch, you know.',
  'go on, pull a string.',
]

/** Paper that hangs loose enough to stir in the draught. */
const SWAYS = new Set(['note', 'sticker', 'photo', 'tab', 'headphones', 'tag', 'receipt', 'calendar'])

// Dust in the bulb's light. Fixed so it doesn't shift between renders.
const DUST = Array.from({ length: 18 }, (_, i) => ({
  x: 38 + ((i * 37) % 24),
  y: 8 + ((i * 53) % 58),
  s: 1.5 + (i % 3),
  delay: -((i * 1.7) % 9),
  dur: 9 + (i % 5) * 2.2,
}))

/** Visits, kept the way a prisoner would: four strokes and one across. */
function Tally({ n }: { n: number }) {
  const shown = Math.min(n, 20)
  const strokes = Array.from({ length: shown }, (_, i) => {
    const set = Math.floor(i / 5)
    const x = set * 42 + (i % 5) * 7
    return i % 5 === 4 ? `M${set * 42 - 6} 22L${set * 42 + 28} 4` : `M${x} ${2 + (i % 3)}L${x - 1 + (i % 2) * 2} 25`
  }).join('')
  return (
    <g transform="translate(392 966) rotate(-3)">
      <path d={strokes} fill="none" stroke="#c0201a" strokeWidth="3" strokeLinecap="round" />
      <text x={Math.ceil(shown / 5) * 42 + 2} y="22" fontSize="19">
        you came back.
      </text>
    </g>
  )
}

/**
 * Red marker on the cork: a ring round the poster, arrows, question marks and notes to self. It
 * draws itself in once the board has gone up.
 */
function Scribbles({ draw, reduced, visits }: { draw: boolean; reduced: boolean; visits: number }) {
  const stroke = { fill: 'none', stroke: '#c0201a', strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const t = (delay: number) => (reduced ? { duration: 0 } : { duration: 0.8 * INTRO_K, delay: delay * 0.55 * INTRO_K, ease: [0.65, 0, 0.35, 1] as const })
  const paths: [string, number][] = [
    // Loose ring round the poster.
    ['M 652 44 C 632 170 634 480 676 574 C 750 616 880 612 936 566 C 968 450 966 150 946 52 C 900 14 724 10 662 36', 1.4],
    // From the note to self over to the poster.
    ['M 556 16 C 590 6 620 8 646 22', 2],
    ['M 632 12 L 648 23 L 630 30', 2.2],
    // Under the bug hunt.
    ['M 1098 328 C 1140 336 1190 330 1232 322', 2.4],
    // A circle round the tic-tac-toe title.
    ['M 486 724 C 520 712 640 712 660 728 C 672 744 630 752 560 750 C 500 748 476 738 490 722', 2.6],
    // Round the photo that isn't there, more than once.
    ['M 912 848 C 960 832 1030 846 1034 910 C 1038 976 980 990 936 982 C 896 972 892 880 926 850 C 962 826 1040 852 1038 918', 2.8],
  ]
  return (
    <svg aria-hidden viewBox={`0 0 ${HB_W} ${HB_H}`} className="pointer-events-none absolute inset-0 z-[35] h-full w-full">
      {paths.map(([d, delay]) => (
        <motion.path
          key={d}
          d={d}
          {...stroke}
          opacity={0.8}
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: draw ? 1 : 0 }}
          transition={t(delay)}
        />
      ))}
      <g fill="#c0201a" fontFamily={HAND} opacity={0.85}>
        <text x="420" y="22" fontSize="22" transform="rotate(-4 420 22)">start here →</text>
        <text x="420" y="300" fontSize="30" transform="rotate(10 420 300)">??</text>
        <text x="1286" y="366" fontSize="17" transform="rotate(-3 1286 366)">all real. promise.</text>
        <text x="1050" y="988" fontSize="20" transform="rotate(-3 1050 988)">← one missing</text>
        <text x="200" y="604" fontSize="18" transform="rotate(4 200 604)">built for me first ↓</text>
        {visits > 1 && <Tally n={visits} />}
      </g>
    </svg>
  )
}

const NOTE_ACTION: Record<NoteAction, { label: string; run: () => void }> = {
  palette: { label: 'Open the command palette', run: () => useUi.getState().setOverlay('palette') },
  terminal: { label: 'Open the terminal', run: () => useUi.getState().setOverlay('terminal') },
  notch: { label: 'Open the music notch', run: () => openNotch() },
}

/** What lights the room: the bulb, a plain torch once it is off, or the purple one. */
type Light = 'bulb' | 'torch' | 'purple'

/**
 * The hero: a dark room with one bulb over an evidence board, and Kolkata outside the window behind
 * it. The wanted poster in the middle is the origin, the red string runs from it through school and
 * work to the MacBook, and from the MacBook out to every shelf of projects. I stand in front of it
 * with my back to you. My name is a sign on the roofs outside.
 *
 * There is a case to solve. One photo is missing and its string goes into my pocket. The purple
 * torch shows four questions written on the board, the answers open the evidence box on the floor,
 * and then all 24 photos turn over into one picture. The phone has hints.
 *
 * Other things to find: every photo opens its book from the library; the strings can be plucked;
 * the magnifying glass works; the tape plays; the clock is right; the sticky notes open the palette,
 * the terminal and the music notch; five bugs hide on the board; there is noughts and crosses on a
 * napkin; the bulb is a switch; the moth mask wakes; I turn round if you poke me; someone is on the
 * roof opposite, but only when there's lightning; typing the name scrambles it.
 */
export function HeroBoard() {
  const reduced = useReducedMotion() ?? false
  const introDone = useIntro()
  const unlockMatrix = useUi((s) => s.unlockMatrix)

  const stage = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const figure = useRef<HTMLDivElement>(null)
  const city = useRef<HTMLDivElement>(null)
  const dark = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<string | null>(null)
  // Hovering only pulls focus once the pointer has rested on one item, so passing over the board
  // keeps the whole of it in view. Keyboard focus is meant, so it lights up at once.
  const hoverTimer = useRef<number | undefined>(undefined)
  const hoverIn = (id: string) => {
    window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => setActive(id), HOVER_DELAY_MS)
  }
  const hoverOut = () => {
    window.clearTimeout(hoverTimer.current)
    setActive(null)
  }
  useEffect(() => () => window.clearTimeout(hoverTimer.current), [])
  const [openName, setOpenName] = useState<string | null>(null)
  const [light, setLight] = useState<Light>('bulb')
  // Bumped each time someone touches the bulb, so it swings on its cord for a while.
  const [knock, setKnock] = useState(0)
  const [swing, setSwing] = useState(0)
  // The moth scene: bumped to play it; ignored while it plays, so a second tap can't stack it.
  const [mothRun, setMothRun] = useState(0)
  const [mothsOn, setMothsOn] = useState(false)
  const mothBusy = useRef(false)
  const [turned, setTurned] = useState(false)
  const [line, setLine] = useState(-1)
  // Every third poke he looks back over his shoulder instead of talking. Pokes during it are ignored.
  const pokes = useRef(0)
  const [looking, setLooking] = useState(0)
  const [squashed, setSquashed] = useState<boolean[]>(() => BOARD_BUGS.map(() => false))
  const [decrypt, setDecrypt] = useState(0)
  const [onScreen, setOnScreen] = useState(true)
  const [tape, setTape] = useState(false)
  const [ringing, setRinging] = useState(false)
  const visits = useVisits()
  // The case: the box up close, whether it has ever been opened, and the picture on the photos' backs.
  const [boxUp, setBoxUp] = useState(false)
  const [closed, setClosed] = useState(wasClosed)
  const [reveal, setReveal] = useState<'out' | 'back' | null>(null)
  const [landed, setLanded] = useState(false)
  const lite = useCalm(introDone && onScreen)
  const section = useRef<HTMLElement>(null)

  // Ambient animation stops once the hero has scrolled away, so the rest of the page scrolls free.
  useEffect(() => {
    const el = section.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useWeather(section, introDone && onScreen && !reduced, !lite)
  const openProject = openName ? (projects.find((p) => p.name === openName) ?? null) : null
  const squashCount = squashed.filter(Boolean).length

  const linked = new Set<string>()
  if (active) {
    for (const [a, b] of BOARD_STRINGS) {
      if (a === active) linked.add(b)
      if (b === active) linked.add(a)
    }
  }

  // On a narrow screen the room scrolls sideways: start it on the poster in the middle, and
  // again when the screen turns (portrait to landscape changes how much of it fits). The city
  // outside slides a little less than the room does, being further away.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const pan = () => {
      const off = el.scrollWidth > el.clientWidth ? (el.scrollWidth - el.clientWidth) / 2 - el.scrollLeft : 0
      city.current?.style.setProperty('translate', off ? `${Math.round(off * 0.85)}px 0` : 'none')
    }
    const centre = () => {
      if (el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
      pan()
    }
    centre()
    const turn = matchMedia('(orientation: portrait)')
    turn.addEventListener('change', centre)
    el.addEventListener('scroll', pan, { passive: true })
    return () => {
      turn.removeEventListener('change', centre)
      el.removeEventListener('scroll', pan)
    }
  }, [])

  // The sign outside drifts a touch with the pointer, as CSS variables (no re-render).
  useEffect(() => {
    if (reduced || !matchMedia('(pointer: fine)').matches) return
    const el = stage.current
    const sign = el?.querySelector<HTMLElement>('.hb-name')
    if (!el || !sign) return
    let raf = 0
    const onMove = (e: PointerEvent) => {
      if (window.scrollY >= el.offsetHeight) return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        sign.style.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3))
        sign.style.setProperty('--py', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3))
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [reduced])

  // Lights out: the torch follows the pointer (or a finger) across the dark room.
  const aim = useCallback((clientX: number, clientY: number) => {
    const r = stage.current?.getBoundingClientRect()
    if (!r) return
    dark.current?.style.setProperty('--fx', `${Math.round(clientX - r.left)}px`)
    dark.current?.style.setProperty('--fy', `${Math.round(clientY - r.top)}px`)
  }, [])
  useEffect(() => {
    if (light === 'bulb') return
    const el = stage.current
    if (!el) return
    let raf = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => aim(e.clientX, e.clientY))
    }
    // With the keyboard, the beam goes wherever the focus does.
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement
      if (!t.matches(':focus-visible')) return
      const r = t.getBoundingClientRect()
      aim(r.left + r.width / 2, r.top + r.height / 2)
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerdown', onMove, { passive: true })
    el.addEventListener('focusin', onFocus)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onMove)
      el.removeEventListener('focusin', onFocus)
    }
  }, [light, aim])

  const flipBulb = () => {
    setKnock((n) => n + 1)
    setLight((v) => (v === 'bulb' ? 'torch' : 'bulb'))
  }
  const takeTorch = () => {
    tick(3200, 0.25)
    if (light === 'purple') {
      setLight('bulb')
      return
    }
    // Start the beam on whichever question is nearest the middle of the screen.
    const box = boardRef.current?.getBoundingClientRect()
    if (box) {
      const spots = QUESTIONS.map((q) => ({ x: box.left + ((q.x + 90) / HB_W) * box.width, y: box.top + ((q.y - 8) / HB_H) * box.height }))
      const mid = window.innerWidth / 2
      const near = spots.reduce((a, b) => (Math.abs(b.x - mid) < Math.abs(a.x - mid) ? b : a))
      aim(near.x, near.y)
    }
    setLight('purple')
  }

  // He turns back to the board a few seconds after the last poke.
  useEffect(() => {
    if (!turned) return
    const id = window.setTimeout(() => setTurned(false), 3800)
    return () => window.clearTimeout(id)
  }, [turned, line])

  useEffect(() => {
    if (squashCount === BOARD_BUGS.length) unlockMatrix()
  }, [squashCount, unlockMatrix])

  useKeySequence(NAME_SEQUENCE, () => setDecrypt((n) => n + 1))

  useEffect(() => {
    console.info(
      '%c</> apurva.space%c\nYou opened the console, so here are some secrets:\n· one photo on the board is missing. the purple torch knows more\n· the strings are in tune\n· the magnifying glass works\n· the bulb is a switch\n· five bugs hide on the board\n· watch the roofs when there is lightning\n· type "apurva" anywhere, "sudo" or ~ for a terminal, or the Konami code',
      'color:#ff2a2a;font:700 14px JetBrains Mono,monospace',
      'color:inherit;font:12px JetBrains Mono,monospace',
    )
  }, [])

  const wakeMoths = useCallback(() => {
    if (mothBusy.current) return
    mothBusy.current = true
    setLight('bulb')
    setMothsOn(true)
    setMothRun((n) => n + 1)
  }, [])
  const mothsDone = useCallback(() => {
    mothBusy.current = false
    setMothsOn(false)
  }, [])
  useEffect(() => {
    if (!MOTHS_AUTO || !introDone) return
    const id = window.setTimeout(wakeMoths, 900)
    return () => window.clearTimeout(id)
  }, [introDone, wakeMoths])

  const startLook = useCallback(() => {
    setTurned(false)
    setLine(-1)
    setLooking((n) => n + 1)
  }, [])
  const stopLook = useCallback(() => setLooking(0), [])
  // The look ends on its own, or at once on Escape or when the board scrolls away.
  useEffect(() => {
    if (!looking) return
    const root = document.documentElement
    root.dataset.look = ''
    root.style.setProperty('--look-dur', `${(LOOK_MS * LOOK_K) / 1000}s`)
    const id = window.setTimeout(stopLook, LOOK_MS * LOOK_K)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stopLook()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('keydown', onKey)
      delete root.dataset.look
    }
  }, [looking, stopLook])
  useEffect(() => {
    if (!onScreen) stopLook()
  }, [onScreen, stopLook])
  useEffect(() => {
    if (!LOOK_AUTO || !introDone) return
    const id = window.setTimeout(startLook, 1200)
    return () => window.clearTimeout(id)
  }, [introDone, startLook])

  // The phone rings once, if the board is up, in view, and nobody has found the torch yet.
  const mayRing = introDone && onScreen && !closed && light === 'bulb' && !boxUp && !mothsOn
  useEffect(() => {
    if (!mayRing || hasRung()) return
    const id = window.setTimeout(() => {
      rememberRung()
      setRinging(true)
    }, RING_AFTER_MS)
    return () => window.clearTimeout(id)
  }, [mayRing])
  useEffect(() => {
    if (!ringing) return
    const id = window.setTimeout(() => setRinging(false), RING_FOR_MS)
    return () => window.clearTimeout(id)
  }, [ringing])

  // ── The end of the case.
  const closeCase = useCallback(() => {
    setBoxUp(false)
    setClosed(true)
    rememberClosed()
    setLight('bulb')
    setActive(null)
    setTurned(false)
    setLine(-1)
    setLooking(0)
    setLanded(false)
    setReveal('out')
    const el = scroller.current
    if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: (el.scrollWidth - el.clientWidth) / 2, behavior: 'smooth' })
  }, [])
  const lookInBox = () => {
    preloadPicture()
    if (closed) {
      cascade(12, 700)
      closeCase()
    } else setBoxUp(true)
  }
  const putBack = () => {
    setLanded(false)
    setReveal('back')
  }
  const backUp = useCallback(() => {
    setReveal(null)
    stage.current?.querySelector<HTMLElement>('[data-box]')?.focus({ preventScroll: true })
  }, [])
  const nextLink = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (landed) nextLink.current?.focus({ preventScroll: true })
  }, [landed])
  useEffect(() => {
    if (!CASE_AUTO || !introDone) return
    preloadPicture()
    const id = window.setTimeout(closeCase, 3200)
    return () => window.clearTimeout(id)
  }, [introDone, closeCase])

  const poke = () => {
    if (looking || reveal) return
    pokes.current += 1
    if (pokes.current % 3 === 0 && introDone && !mothBusy.current) {
      startLook()
      return
    }
    setTurned(true)
    setLine((n) => (n + 1) % LINES.length)
  }

  const squash = (i: number) => setSquashed((s) => s.map((v, j) => (j === i ? true : v)))

  const play = !reduced && !lite && introDone
  // The entrance staggers each card and string in; after it, hover changes must apply at once
  // (without this, letting go of a card waited out its entrance delay again before un-dimming).
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (!introDone) return
    const id = window.setTimeout(() => setSettled(true), 2600 * INTRO_K)
    return () => window.clearTimeout(id)
  }, [introDone])

  const up = introDone || reduced
  const flags = [
    light !== 'bulb' && 'is-off',
    light === 'purple' && 'is-uv',
    !onScreen && 'is-paused',
    lite && 'is-lite',
    looking > 0 && 'is-look',
    reveal && 'is-reveal',
    reveal === 'back' && 'is-back',
    landed && 'is-stare',
    tape && 'is-tape',
    ringing && 'is-alert',
  ]
  const speech = landed ? 'took you long enough.' : turned && line >= 0 ? LINES[line] : null

  return (
    <section
      id="home"
      ref={section}
      aria-labelledby="home-title"
      className={`hb-section ${flags.filter(Boolean).join(' ')}`}
      style={{ '--look-dur': `${(LOOK_MS * LOOK_K) / 1000}s` } as CSSProperties}
    >
      <a
        href="#projects"
        className="sr-only z-50 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-6 focus:top-24"
      >
        Skip the board
      </a>

      <div ref={stage} className="hb-stage">
        <div aria-hidden className="hb-wall" />
        <Outside pan={city} />

        <div aria-hidden className="hb-name">
          <BoardName word={FIRST_NAME} reduced={reduced} decrypt={decrypt} />
        </div>

        <Panes frame={frame} falling={!reduced && !lite && onScreen} />

        {/* The one bulb, on its cord. It is also the light switch. */}
        <div className={`hb-lamp ${knock ? (knock % 2 ? 'is-knocked' : 'is-knocked-again') : ''}`}>
          <span aria-hidden className="hb-cord" />
          <span aria-hidden className="hb-moth">
            <svg viewBox="0 0 20 14" className="block h-full w-full">
              <path className="hb-moth-wing" d="M10 7 C 6 0 0 1 1 6 C 2 10 7 10 10 7 Z" fill="#cfc6b4" />
              <path className="hb-moth-wing is-right" d="M10 7 C 14 0 20 1 19 6 C 18 10 13 10 10 7 Z" fill="#bdb3a0" />
              <ellipse cx="10" cy="7.5" rx="1.4" ry="3.2" fill="#5a4f40" />
            </svg>
          </span>
          <button type="button" className="hb-bulb" aria-pressed={light !== 'bulb'} aria-label={light === 'bulb' ? 'Turn the light off' : 'Turn the light back on'} onClick={flipBulb}>
            <svg viewBox="0 0 40 64" aria-hidden className="block h-full w-full overflow-visible">
              <rect x="13" y="0" width="14" height="14" rx="2" fill="#3a3a40" />
              <path d="M14 4 H 26 M14 8 H 26 M14 12 H 26" stroke="#55555c" strokeWidth="1.2" />
              <path className="hb-glass" d="M14 14 C 14 22 4 26 4 40 C 4 54 13 62 20 62 C 27 62 36 54 36 40 C 36 26 26 22 26 14 Z" />
              <path className="hb-filament" d="M16 34 C 18 28 22 28 24 34 M17 34 L 17 22 M23 34 L 23 22" fill="none" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div aria-hidden className={`hb-cone ${knock ? (knock % 2 ? 'is-knocked' : 'is-knocked-again') : ''}`} />
        <div aria-hidden className="hb-dust">
          {DUST.map((d, i) => (
            <span key={i} style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.s, height: d.s, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
          ))}
        </div>

        <div ref={scroller} className="hb-scroller thin-scrollbar">
          <div className="hb-room">
            <div aria-hidden className="hb-floor" />
            <div ref={frame} className="hb-frame">
              <span aria-hidden className="hb-corner is-tl" />
              <span aria-hidden className="hb-corner is-tr" />
              <span aria-hidden className="hb-corner is-bl" />
              <span aria-hidden className="hb-corner is-br" />
              <div
                ref={boardRef}
                className="hb-board"
                style={{ aspectRatio: `${HB_W} / ${HB_H}`, containerType: 'inline-size' } as CSSProperties}
                onMouseLeave={hoverOut}
              >
                <CityMap />

                <div className="hb-items">
                  {BOARD_ITEMS.map((item, i) => {
                    if (item.kind === 'lens') return null
                    const dimmed = active !== null && active !== item.id && !linked.has(item.id)
                    const already = ALREADY_UP.has(item.id)
                    const action = item.kind === 'note' ? item.action : undefined
                    const opens = item.kind === 'project' || item.kind === 'laptop'
                    const interactive = opens || action !== undefined || item.kind === 'ttt'
                    const common = {
                      onMouseEnter: () => hoverIn(item.id),
                      onMouseLeave: hoverOut,
                      // Not when a click put it there, or the board would stay dim after a book closes.
                      onFocus: (e: ReactFocusEvent<HTMLElement>) => e.currentTarget.matches(':focus-visible') && setActive(item.id),
                      onBlur: () => setActive(null),
                      className: `absolute block text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff3b30] ${
                        opens || action ? 'cursor-pointer' : 'cursor-default'
                      }`,
                      style: {
                        left: `${(item.x / HB_W) * 100}%`,
                        top: `${(item.y / HB_H) * 100}%`,
                        width: `${(item.w / HB_W) * 100}%`,
                        transformOrigin: '50% 0',
                        zIndex: active === item.id ? 30 : item.kind === 'poster' ? 25 : item.kind === 'clipping' ? 8 : isLoose(item) ? 27 : item.kind === 'headphones' || item.kind === 'blank' ? 22 : 10 + (i % 10),
                      },
                      initial: reduced || already ? { rotate: item.rot } : { y: -18, opacity: 0, rotate: item.rot - 5 },
                      animate: {
                        y: 0,
                        rotate: item.rot,
                        scale: active === item.id ? 1.05 : 1,
                        opacity: up || already ? (dimmed ? 0.5 : 1) : 0,
                      },
                      transition: reduced
                        ? { duration: 0 }
                        : { type: 'spring' as const, stiffness: 240, damping: 22, delay: active || settled || !play ? 0 : pinDelay(item.x + item.w / 2, item.y) },
                    }
                    const body = SWAYS.has(item.kind) ? (
                      <div className="hb-sway" style={{ animationDelay: `${-(i % 7) * 0.9}s` }}>
                        <ItemBody item={item} squashed={squashCount} />
                      </div>
                    ) : (
                      <ItemBody item={item} squashed={squashCount} />
                    )
                    if (isLoose(item))
                      return (
                        <motion.div
                          key={item.id}
                          aria-hidden
                          drag={!reduced}
                          dragConstraints={boardRef}
                          dragMomentum={false}
                          dragElastic={0.15}
                          whileDrag={{ scale: 1.08, rotate: item.rot * 0.4, zIndex: 60, cursor: 'grabbing' }}
                          {...common}
                          className={`${common.className} hb-loose touch-none`}
                        >
                          {body}
                        </motion.div>
                      )
                    if (item.kind === 'project')
                      return (
                        <motion.button key={item.id} type="button" data-photo aria-label={`Open ${item.project}`} onClick={() => setOpenName(item.project)} {...common}>
                          <ItemBody item={item} squashed={squashCount} />
                        </motion.button>
                      )
                    if (item.kind === 'laptop')
                      return (
                        <motion.a key={item.id} href="#projects" aria-label="The MacBook: go to the library of everything built on it" {...common}>
                          <ItemBody item={item} squashed={squashCount} />
                        </motion.a>
                      )
                    if (item.kind === 'mask')
                      return (
                        <motion.button key={item.id} type="button" aria-label="Swing the mask" onClick={() => setSwing((n) => n + 1)} {...common}>
                          <div key={swing} className={swing && !reduced ? 'hb-swing' : undefined}>
                            <div className="hb-sway" style={{ animationDelay: '-2s' }}>
                              <ItemBody item={item} squashed={squashCount} />
                            </div>
                          </div>
                        </motion.button>
                      )
                    if (item.kind === 'mothmask')
                      return (
                        <motion.button
                          key={item.id}
                          type="button"
                          data-mothmask
                          aria-label="Wake the moths"
                          aria-disabled={mothsOn || !introDone}
                          onClick={() => introDone && wakeMoths()}
                          {...common}
                          className={`${common.className} hb-mothmask ${mothsOn ? 'is-waking' : ''}`}
                        >
                          <ItemBody item={item} squashed={squashCount} />
                        </motion.button>
                      )
                    if (action)
                      return (
                        <motion.button key={item.id} type="button" aria-label={NOTE_ACTION[action].label} onClick={NOTE_ACTION[action].run} {...common}>
                          {body}
                        </motion.button>
                      )
                    return (
                      <motion.div key={item.id} aria-hidden={interactive ? undefined : item.kind === 'tab'} {...common}>
                        {body}
                      </motion.div>
                    )
                  })}

                  <Scribbles draw={up} reduced={reduced} visits={visits} />
                  <Microprint />
                </div>

                <Strings
                  board={boardRef}
                  scroller={scroller}
                  figure={figure}
                  active={active}
                  drawn={up}
                  fallen={reveal !== null}
                  reduced={reduced}
                  lite={lite}
                  onScreen={onScreen}
                  audible={tape}
                />

                <div className="hb-over">
                  {/* Pins ride above the string, as they would on a real board. */}
                  <svg aria-hidden viewBox={`0 0 ${HB_W} ${HB_H}`} className="pointer-events-none absolute inset-0 z-[41] h-full w-full">
                    {BOARD_ITEMS.filter((item) => !isLoose(item)).map((item) => {
                      const p = pinPoint(item)
                      return (
                        <g key={item.id}>
                          <ellipse cx={p.x + 3} cy={p.y + 6} rx={7.5} ry={3.6} fill="rgba(0,0,0,0.4)" />
                          <circle cx={p.x} cy={p.y} r={7.5} fill={PIN_FILL[item.pin]} />
                          <circle cx={p.x - 2.4} cy={p.y - 2.4} r={2.4} fill="rgba(255,255,255,0.65)" />
                        </g>
                      )
                    })}
                  </svg>

                  {/* Five bugs. Squash them all. */}
                  {BOARD_BUGS.map((b, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={squashed[i]}
                      aria-label={squashed[i] ? 'Squashed bug' : 'Squash this bug'}
                      onClick={() => squash(i)}
                      className={`hb-bug absolute z-[45] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ff3b30] ${squashed[i] ? 'is-squashed' : ''}`}
                      style={{ left: `${((b.x - 12) / HB_W) * 100}%`, top: `${((b.y - 12) / HB_H) * 100}%`, width: u(24), height: u(24) }}
                    >
                      {squashed[i] ? <Splat /> : <Bug rot={b.rot} />}
                    </button>
                  ))}

                  <Magnifier item={LENS} board={boardRef} squashed={squashCount} shown={up} />
                </div>

                {light === 'purple' && <HiddenInk />}
                {reveal && <Reveal phase={reveal} reduced={reduced} onLanded={() => setLanded(true)} onBack={backUp} />}

                <div aria-hidden className="hb-board-flash" />
                <div aria-hidden className="hb-board-light" />
              </div>
            </div>

            <span aria-hidden className="hb-caution">
              do not deploy on friday ▪ do not deploy on friday ▪ do not deploy on friday
            </span>

            {/* Hung on the end of the frame, and what's on the floor. */}
            <button
              type="button"
              className="hb-torch"
              aria-pressed={light === 'purple'}
              aria-label={light === 'purple' ? 'Hang the purple torch back up' : 'Take the purple torch: it shows hidden ink'}
              onClick={takeTorch}
            >
              <TorchArt />
            </button>
            <Recorder playing={tape} onToggle={() => setTape((v) => !v)} onScreen={onScreen} />
            <Clock onScreen={onScreen} />
            <Mug />
            <RadioSet />
            <Phone ringing={ringing} onAnswer={() => setRinging(false)} closed={closed} />
            <BoxOnFloor open={closed} onLook={lookInBox} />
          </div>
        </div>

        {/* Me, at the board. Poke me and I turn round. */}
        <div ref={figure} className="hb-figure">
          {/* My shadow on the board: from the bulb, and from the red lamp in the lights-on intro. */}
          <div aria-hidden className="hb-fig-shade">
            <FigureSilhouette />
          </div>
          <div aria-hidden className="hb-fig-cast">
            <FigureSilhouette />
          </div>
          {/* Gone at once while he looks back, so no line is left half faded to come back after. */}
          {!looking && (
            <AnimatePresence>
              {speech && (
                <motion.p
                  key={speech}
                  role="status"
                  className="hb-bubble"
                  initial={reduced ? false : { opacity: 0, y: 6, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                >
                  {speech}
                </motion.p>
              )}
            </AnimatePresence>
          )}
          <button type="button" className="hb-figure-btn" aria-label="Say hi to me" onClick={poke} onMouseEnter={() => !looking && !reveal && setTurned(true)}>
            <Figure turned={turned} caseNo={CASE_NO} />
          </button>
        </div>

        {/* The room dims while he looks back, with a little light left on him. */}
        <div aria-hidden className="hb-look-dim" key={`dim-${looking}`} />

        <MothScene run={mothRun} stage={stage} lite={lite} reduced={reduced} onDone={mothsDone} />

        <div ref={dark} aria-hidden className="hb-dark">
          <p className="hb-dark-note">lights out. still shipping.</p>
        </div>
        <p role="status" className="sr-only">
          {light === 'purple'
            ? `Purple light. Four questions glow on the board, in order: ${QUESTIONS.map((q) => q.ask).join('; ')}. The answers open the evidence box on the floor.`
            : ''}
        </p>

        {boxUp && <EvidenceBox onClose={() => setBoxUp(false)} onOpen={() => { cascade(14, 900); closeCase() }} />}

        {landed && (
          <div role="group" aria-label="Case closed" className="hb-verdict" onKeyDown={(e) => e.key === 'Escape' && putBack()}>
            <p>It was him all along. He was pulling the strings.</p>
            <a ref={nextLink} href="#contact" className="hb-verdict-go">
              Start number {CASE_NO}
            </a>
            <button type="button" onClick={putBack}>
              Put it all back
            </button>
          </div>
        )}

        <motion.a
          href="#projects"
          className="ws-cue hb-cue"
          initial={reduced ? false : { opacity: 0 }}
          animate={introDone ? { opacity: 1 } : undefined}
          transition={{ delay: 1.4 * INTRO_K, duration: 0.6 }}
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.18em]">More below</span>
          <TbArrowDown aria-hidden className="ws-cue-arrow h-4 w-4" />
        </motion.a>

        <p className="sr-only">
          A dark room lit by one bulb, with Kolkata at night outside the window. On the wall is an evidence board: a wanted poster of me
          in the middle with my name, red string running from it through KIIT, Mind Webs Venture, India Mobile Congress and the
          DriveBlaze hackathon to my MacBook, and from the MacBook out to photos of all {projects.length} projects, sorted into Mac apps,
          browser and web tools, games, offline-first apps, and the lab. One photo, number {CASE_NO}, is empty. On the floor are a tape
          recorder, a clock, a phone and a locked evidence box, and a purple torch hangs from the frame. I stand in front of it all in a
          black hoodie and headphones, my back to you.
        </p>
      </div>

      <AnimatePresence>
        {openProject && <OpenBook key={openProject.name} project={openProject} fromShelf={false} onClose={() => setOpenName(null)} />}
      </AnimatePresence>
    </section>
  )
}
