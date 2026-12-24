import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { projects, type ShelfCategory } from '../../../data/projects'
import { iosSpring } from '../../../lib/motion'

const INK = '#0b0a0d'
const LINE = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

const Cat = memo(function Cat() {
  return (
    <svg viewBox="0 0 124 74" className="block w-full overflow-visible">
      <g {...LINE}>
        <path d="M12 70C2 60 6 30 38 24C62 19 88 24 98 42C104 54 102 66 96 70Z" fill="#e0913f" />
        <path d="M70 70C74 54 84 46 98 46C104 56 102 66 96 70Z" fill="#b56a27" stroke="none" />
        <path d="M12 70C2 60 6 30 38 24C62 19 88 24 98 42C104 54 102 66 96 70Z" fill="none" />
        <path d="M66 44L68 26L80 34C86 32 94 32 100 34L112 26L114 46C118 56 112 70 90 70C70 70 62 58 66 44Z" fill="#eda04c" />
        <path d="M14 62C-2 60 -2 44 10 42" fill="none" stroke={INK} strokeWidth="11" />
        <path d="M14 62C-2 60 -2 44 10 42" fill="none" stroke="#e0913f" strokeWidth="5.500" />
      </g>
      <path d="M34 26L36 36M46 23L48 34M58 23L59 32" stroke="#8f4f1a" strokeWidth="3" strokeLinecap="round" />
      <path className="ks-eyes" d="M76 50Q80 54 84 50M96 50Q100 54 104 50" fill="none" stroke={INK} strokeWidth="2.600" strokeLinecap="round" />
      <path d="M88 56L92 56L90 59ZM84 62Q87 65 90 61Q93 65 96 62" fill="#6b2f14" stroke={INK} strokeWidth="1.800" strokeLinejoin="round" />
      <path d="M22 34C28 30 36 28 44 28" fill="none" stroke="#ffd59a" strokeWidth="2.600" strokeLinecap="round" />
    </svg>
  )
})

const Radio = memo(function Radio() {
  return (
    <svg viewBox="0 0 112 84" className="block w-full overflow-visible">
      <path d="M84 20L104 -8" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M84 20L104 -8" stroke="#c3c9c8" strokeWidth="2" strokeLinecap="round" />
      <g {...LINE}>
        <rect x="6" y="18" width="100" height="60" rx="9" fill="#2f7f86" />
        <path d="M78 18H97Q106 18 106 27V69Q106 78 97 78H72Z" fill="#1f5a60" stroke="none" />
        <rect x="6" y="18" width="100" height="60" rx="9" fill="none" />
        <circle cx="34" cy="50" r="19" fill="#f0e2c0" />
        <rect x="62" y="30" width="36" height="16" rx="2" fill="#ffe7a8" />
        <circle cx="72" cy="61" r="7" fill="#f0e2c0" />
        <circle cx="91" cy="61" r="7" fill="#f0e2c0" />
      </g>
      <path d="M24 40H44M21 46H47M20 52H48M22 58H46M27 64H41" stroke={INK} strokeWidth="2" />
      <path d="M66 40V36M72 40V34M78 40V36M84 40V34M90 40V36" stroke="#8a5a1c" strokeWidth="1.600" />
      <path d="M81 31V45" stroke="#c0201a" strokeWidth="2" />
      <path d="M14 24H70" stroke="#9fe0e2" strokeWidth="2.400" strokeLinecap="round" />
    </svg>
  )
})

const Joystick = memo(function Joystick() {
  return (
    <svg viewBox="0 0 92 92" className="block w-full overflow-visible">
      <g {...LINE}>
        <g className="ks-stick">
          <path d="M42 58L44 26H50L52 58Z" fill="#2b2f36" />
          <circle cx="47" cy="18" r="14" fill="#d2281f" />
          <path d="M53 6A14 14 0 0 1 50 31.500C57 26 59 14 53 6Z" fill="#8f150f" stroke="none" />
          <circle cx="47" cy="18" r="14" fill="none" />
          <path d="M38 14C39 10 42 8 45 7.500" fill="none" stroke="#ffb3a4" strokeWidth="3" />
        </g>
        <path d="M34 56H60L64 64H30Z" fill="#4a5059" />
        <path d="M12 64H80L88 86H4Z" fill="#39404a" />
        <path d="M62 64H80L88 86H68Z" fill="#262b33" stroke="none" />
        <path d="M12 64H80L88 86H4Z" fill="none" />
        <circle cx="72" cy="74" r="5" fill="#f2b632" />
      </g>
      <path d="M16 68H54" stroke="#97a3b3" strokeWidth="2.200" strokeLinecap="round" />
    </svg>
  )
})

const Die = memo(function Die() {
  return (
    <svg viewBox="0 0 58 58" className="block w-full overflow-visible">
      <g {...LINE}>
        <path d="M29 4L54 15V42L29 54L4 42V15Z" fill="#f3ead5" />
        <path d="M29 27L54 15V42L29 54Z" fill="#c9bb9a" stroke="none" />
        <path d="M4 15L29 27L54 15M29 27V54M29 4L54 15V42L29 54L4 42V15Z" fill="none" />
      </g>
      <g fill="#b3201a">
        <ellipse cx="29" cy="15.500" rx="4.600" ry="2.700" />
        <ellipse cx="11" cy="26" rx="2.400" ry="3.300" />
        <ellipse cx="22" cy="44" rx="2.400" ry="3.300" />
        <ellipse cx="36" cy="32" rx="2.400" ry="3.300" />
        <ellipse cx="41.500" cy="35" rx="2.400" ry="3.300" />
        <ellipse cx="47" cy="38" rx="2.400" ry="3.300" />
      </g>
    </svg>
  )
})

const Mug = memo(function Mug() {
  return (
    <svg viewBox="0 0 66 62" className="block w-full overflow-visible">
      <g {...LINE}>
        <path d="M46 24C62 22 62 46 44 46" fill="none" stroke={INK} strokeWidth="9" />
        <path d="M46 24C62 22 62 46 44 46" fill="none" stroke="#efe4cb" strokeWidth="3.600" />
        <path d="M6 14H48L44 58H10Z" fill="#efe4cb" />
        <path d="M34 14H48L44 58H32Z" fill="#c4b492" stroke="none" />
        <path d="M6 14H48L44 58H10Z" fill="none" />
        <ellipse cx="27" cy="14" rx="21" ry="4.800" fill="#3b2013" />
      </g>
      <text x="26" y="42" textAnchor="middle" fontSize="13" fontWeight="800" fontFamily="'JetBrains Mono', ui-monospace, monospace" fill="#b3201a">
        {'{}'}
      </text>
    </svg>
  )
})

const Cactus = memo(function Cactus() {
  return (
    <svg viewBox="0 0 74 108" className="block w-full overflow-visible">
      <g {...LINE}>
        <path d="M27 74V22C27 6 49 6 49 22V74Z" fill="#3f8a55" />
        <path d="M27 52H16C8 52 8 44 8 38V34C8 27 18 27 18 34V41H27" fill="#3f8a55" />
        <path d="M49 44H58C58 44 58 36 58 30C58 23 68 23 68 30V44C68 54 60 55 49 55" fill="#2c6a40" />
        <path d="M40 12C46 14 49 18 49 24V74H40Z" fill="#2c6a40" stroke="none" />
        <path d="M27 74V22C27 6 49 6 49 22V74" fill="none" />
        <path d="M16 74H60L55 104H21Z" fill="#b5552e" />
        <path d="M44 74H60L55 104H42Z" fill="#873b1d" stroke="none" />
        <path d="M12 70H64V80H12Z" fill="#c96a3d" />
        <path d="M16 74H60L55 104H21ZM12 70H64V80H12Z" fill="none" />
        <path d="M38 10C32 4 34 -2 38 1C42 -2 44 4 38 10Z" fill="#f08aa6" strokeWidth="2" />
      </g>
      <path d="M33 22L31 20M33 34L30 33M33 46L30 47M43 28L46 26M43 40L46 41M43 54L46 53M13 36L11 34" stroke="#d9f0c8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
})

const Flask = memo(function Flask() {
  return (
    <svg viewBox="0 0 80 104" className="block w-full overflow-visible">
      <g {...LINE}>
        <path d="M31 8V40L8 88Q4 98 14 98H66Q76 98 72 88L49 40V8Z" fill="#cfe6e4" fillOpacity="0.32" />
        <path d="M21 62H59L71 87Q75 97 65 97H15Q5 97 9 87Z" fill="#8bd23f" stroke="none" />
        <path d="M46 62H59L71 87Q75 97 65 97H52Z" fill="#5d9d22" stroke="none" />
        <path d="M31 8V40L8 88Q4 98 14 98H66Q76 98 72 88L49 40V8M26 8H54" fill="none" />
      </g>
      <g className="ks-bubbles" fill="#d8f7a4" stroke={INK} strokeWidth="1.800">
        <circle cx="30" cy="84" r="4.500" />
        <circle cx="46" cy="76" r="3.400" />
        <circle cx="38" cy="66" r="2.600" />
      </g>
      <path d="M35 14V38L22 66" fill="none" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" opacity="0.8" />
    </svg>
  )
})

interface Keepsake {
  id: string
  art: ReactNode
  /** Width on the shelf in px. */
  w: number
  label: string
  quip: string
}

/** What he keeps at the end of each shelf. Poke one and it has something to say. */
const KEEPSAKES: Record<ShelfCategory, Keepsake> = {
  mac: { id: 'mug-mac', art: <Mug />, w: 58, label: 'a coffee mug', quip: 'compiled in 26 hours. caffeine did the rest.' },
  web: { id: 'radio', art: <Radio />, w: 98, label: 'an old radio', quip: 'now playing: nothing. still listening.' },
  games: { id: 'joystick', art: <Joystick />, w: 82, label: 'an old joystick', quip: 'insert coin to continue.' },
  native: { id: 'mug', art: <Mug />, w: 58, label: 'a second mug', quip: "still warm. don't tell React Native." },
  apps: { id: 'cactus', art: <Cactus />, w: 66, label: 'a small cactus', quip: 'works offline. like everything on this shelf.' },
  exp: { id: 'flask', art: <Flask />, w: 74, label: 'a bubbling flask', quip: 'do not shake. (already shaken.)' },
}
const DIE: Keepsake = { id: 'die', art: <Die />, w: 48, label: 'a lucky die', quip: "rolled a 1. rent's due anyway." }

const CAT: Keepsake = { id: 'cat', art: <Cat />, w: 116, label: 'the archive cat', quip: 'sat on the trackpad. changed the volume.' }

/** Things on the first group's behalf always stand there; the second group's only when there is room. */
export function Keepsakes({ categories }: { categories: ShelfCategory[] }) {
  const full = categories.length > 1
  const spare = (c: ShelfCategory) => full && (c === 'mac' || c === 'web' || c === 'native' || c === 'exp')
  return (
    <div className="ks" data-full={full || undefined}>
      {categories.includes('exp') && (
        <a href="#contact" className="ks-gap" aria-label={`File ${projects.length + 1} is not taken. Get in touch to start it.`}>
          <span>
            no. {projects.length + 1}
            <br />
            this space is yours
          </span>
        </a>
      )}
      {categories.map((c) => (
        <Piece key={KEEPSAKES[c].id} thing={KEEPSAKES[c]} spare={spare(c)} />
      ))}
      {categories.includes('games') && <Piece thing={DIE} />}
    </div>
  )
}

/** Asleep on top of the bookcase, where it is warm. */
export function ArchiveCat() {
  return (
    <div className="bc-cat">
      <Piece thing={CAT} />
    </div>
  )
}

function Piece({ thing, spare }: { thing: Keepsake; spare?: boolean }) {
  const reduced = useReducedMotion()
  const [poked, setPoked] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <button
      type="button"
      data-spare={spare || undefined}
      data-cursor="poke"
      aria-label={`Poke ${thing.label}`}
      className={`ks-thing ${poked ? 'is-poked' : ''}`}
      style={{ width: thing.w }}
      onClick={() => {
        clearTimeout(timer.current)
        setPoked((n) => n + 1)
        timer.current = setTimeout(() => setPoked(0), 2600)
      }}
    >
      <AnimatePresence>
        {poked > 0 && (
          <motion.span
            key="quip"
            role="status"
            className="ks-quip"
            initial={reduced ? false : { opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={iosSpring}
          >
            {thing.quip}
          </motion.span>
        )}
      </AnimatePresence>
      <span key={poked} aria-hidden className={`block ${poked ? 'ks-hop' : ''}`}>
        {thing.art}
      </span>
    </button>
  )
}
