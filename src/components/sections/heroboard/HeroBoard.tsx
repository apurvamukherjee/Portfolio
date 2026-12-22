import { memo, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { TbArrowDown } from 'react-icons/tb'
import { projects } from '../../../data/projects'
import { site } from '../../../data/site'
import { BOARD_BUGS, BOARD_ITEMS, BOARD_STRINGS, HB_H, HB_W, LOOSE, type BoardItem, type NoteAction, type PinColor } from '../../../data/heroBoard'
import { useIntro } from '../../../hooks/useIntro'
import { useKeySequence } from '../../../hooks/useKeySequence'
import { INTRO_K } from '../../../lib/introSpeed'
import { useUi } from '../../../lib/ui'
import { openNotch } from '../../layout/visor-notch/openNotch'
import { OpenBook } from '../bookshelf/OpenBook'
import { BoardMap } from '../pinboard/BoardMap'
import { BoardName } from './BoardName'
import { TicTacToe } from './BoardGames'
import { Figure, FigureSilhouette } from './Figure'
import { LOOK_AUTO, LOOK_K, LOOK_MS, MOTHS_AUTO } from './mothParams'
import { MothMask, MothScene } from './MothScene'
import { Portrait } from './Portrait'

const FIRST_NAME = site.name.split(' ')[0].toUpperCase()
/** How long the pointer rests on one item before the board dims around it. */
const HOVER_DELAY_MS = 1200
const NAME_SEQUENCE = FIRST_NAME.toLowerCase().split('')

/** Board units to a share of the board's width, so type and paper scale with the board. */
const u = (n: number) => `${((n / HB_W) * 100).toFixed(3)}cqw`

const HAND = "'Bradley Hand', 'Segoe Print', 'Marker Felt', 'Comic Neue', cursive"
const SERIF = "Rockwell, 'Roboto Slab', Georgia, 'Times New Roman', serif"
const PAPER_SHADOW = '0 1px 1px rgba(0,0,0,0.3), 0 12px 20px -10px rgba(0,0,0,0.7)'

const PIN_FILL: Record<PinColor, string> = {
  red: '#d7261e',
  yellow: '#e8b514',
  blue: '#2f6fd1',
  green: '#2e9e5b',
}

const BY_ID = Object.fromEntries(BOARD_ITEMS.map((i) => [i.id, i]))

// Anything on a string keeps its pin. Taped-on photos and stickers with no string can be dragged.
const ON_STRING = new Set(BOARD_STRINGS.flat())
const isLoose = (item: BoardItem) => LOOSE.has(item.kind) && !ON_STRING.has(item.id)

/** Strips of masking tape across the top corners of a taped-on photo. */
function Tape() {
  const strip: CSSProperties = {
    position: 'absolute',
    top: u(-8),
    width: u(46),
    height: u(16),
    background: 'rgba(240, 232, 205, 0.78)',
    boxShadow: '0 1px 2px rgba(0,0,0,0.25)',
  }
  return (
    <>
      <span aria-hidden style={{ ...strip, left: u(-12), transform: 'rotate(-32deg)' }} />
      <span aria-hidden style={{ ...strip, right: u(-12), transform: 'rotate(30deg)' }} />
    </>
  )
}

/** Items turn about their top centre, so the pin stays put whatever the angle. */
const pinPoint = (item: BoardItem) => ({ x: item.x + item.w / 2, y: item.y + 10 })

/** A slack piece of string from pin to pin: it sags a little more the longer it runs. */
/** Already on the board when the bulb first flickers, so the flashes catch the poster in the dark. */
const ALREADY_UP = new Set(['poster', 'macbook'])
/** Where the light comes from, in board units: the bulb hangs just above the top of the frame. */
const LIGHT = { x: HB_W / 2, y: -60 }
const FAR = Math.hypot(HB_W / 2, HB_H + 60)
/** Seconds after the bulb comes on: things nearer the bulb are lit, and so pinned up, first. */
function pinDelay(x: number, y: number) {
  return (0.05 + (Math.hypot(x - LIGHT.x, y - LIGHT.y) / FAR) * 0.75) * INTRO_K
}

function stringPath(a: BoardItem, b: BoardItem) {
  const p = pinPoint(a)
  const q = pinPoint(b)
  const sag = Math.min(70, Math.hypot(q.x - p.x, q.y - p.y) * 0.09)
  return `M ${p.x} ${p.y} Q ${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + sag} ${q.x} ${q.y}`
}

// The story line reads in a thicker red; the shelves hang off the MacBook in a thinner one.
const STORY = new Set(['poster', 'case-file', 'kiit', 'mindwebs', 'imc', 'driveblaze', 'macbook'])
const isStory = (a: string, b: string) => STORY.has(a) && STORY.has(b)

const LINES = [
  'oh. hey.',
  "it's all on the board.",
  'the poster is where it started.',
  'click any photo, it opens the book.',
  'five bugs are hiding on there.',
  'the bulb has a switch, you know.',
]

/**
 * My MacBook Air, drawn: the sky blue M4, open, in the same ink-and-flat-colour style as the rest
 * of the board. Its screen shows a tiny copy of this board.
 */
function Rig() {
  const ink = '#15171c'
  const sky = '#bcd3e6'
  const skyShade = '#9ebbd3'
  const skyDeep = '#86a5bf'
  return (
    <svg viewBox="0 0 260 168" className="block w-full" aria-hidden>
      <rect width="260" height="168" fill="#efe7d8" />
      {/* Desk lines, like the sketch was done on lined paper. */}
      <g stroke="#d9cdb6" strokeWidth="1">
        <path d="M0 40 H260 M0 72 H260 M0 104 H260 M0 136 H260" />
      </g>
      <ellipse cx="130" cy="152" rx="112" ry="8" fill="#000" opacity="0.18" />

      <g stroke={ink} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {/* Lid, with the shadow side flat-shaded. */}
        <rect x="54" y="12" width="152" height="102" rx="8" fill={sky} />
        <path d="M170 13 H198 A8 8 0 0 1 206 21 V106 A8 8 0 0 1 198 114 H182 Z" fill={skyShade} stroke="none" />
        <rect x="54" y="12" width="152" height="102" rx="8" fill="none" />
        {/* Screen and notch. */}
        <rect x="61" y="19" width="138" height="88" rx="4" fill="#0d1016" />
      </g>
      {/* A tiny copy of this board on the screen. */}
      <rect x="66" y="27" width="128" height="76" rx="2" fill="#a87b4f" />
      <g fill="#f8f6f1">
        <rect x="72" y="33" width="18" height="13" transform="rotate(-6 81 39)" />
        <rect x="95" y="31" width="18" height="13" transform="rotate(5 104 37)" />
        <rect x="150" y="32" width="18" height="13" transform="rotate(4 159 38)" />
        <rect x="170" y="35" width="17" height="13" transform="rotate(-5 178 41)" />
        <rect x="74" y="74" width="18" height="13" transform="rotate(5 83 80)" />
        <rect x="160" y="72" width="18" height="13" transform="rotate(-6 169 78)" />
      </g>
      <rect x="120" y="33" width="22" height="34" fill="#f2e3c2" transform="rotate(-2 131 50)" />
      <rect x="124" y="41" width="14" height="12" fill="#b3261e" transform="rotate(-2 131 47)" />
      <g stroke="#d7261e" strokeWidth="1" fill="none">
        <path d="M81 40 Q 105 52 131 42 M104 38 Q 118 46 131 42 M159 39 Q 145 47 131 42 M83 81 Q 108 70 131 64 M169 79 Q 150 70 131 64" />
      </g>
      <rect x="66" y="27" width="128" height="76" rx="2" fill="url(#hb-glare)" />
      <rect x="122" y="19" width="16" height="6" rx="3" fill="#0d1016" />
      <defs>
        <linearGradient id="hb-glare" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g stroke={ink} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {/* Keyboard deck, then the thin front edge with its finger notch. */}
        <path d="M44 114 H216 L236 136 H24 Z" fill={skyShade} />
        <path d="M24 136 H236 V139 Q 236 144 230 144 H30 Q 24 144 24 139 Z" fill={skyDeep} />
      </g>
      {/* Keys and trackpad. */}
      <g fill="#3a4250">
        {[0, 1, 2].map((row) => (
          <g key={row}>
            {Array.from({ length: 12 }, (_, k) => {
              const w0 = 120 + row * 12
              const x0 = 130 - w0 / 2
              return <rect key={k} x={x0 + k * (w0 / 12) + 0.6} y={117 + row * 4.6} width={w0 / 12 - 1.6} height="3.2" rx="0.8" />
            })}
          </g>
        ))}
      </g>
      <rect x="108" y="131" width="44" height="3.6" rx="1.8" fill="#aac4da" stroke={ink} strokeWidth="1.4" />
      <path d="M118 139.5 Q 130 142.5 142 139.5" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />

      {/* Shine on the lid, and a little sparkle. */}
      <g stroke="#ffffff" strokeLinecap="round" fill="none">
        <path d="M60 104 L 64 98" strokeWidth="2.4" opacity="0.8" />
        <path d="M66 104 L 68 101" strokeWidth="2" opacity="0.6" />
      </g>
      <g fill="#ffffff" stroke={ink} strokeWidth="1.2" strokeLinejoin="round">
        <path d="M222 22 L 225 30 L 233 33 L 225 36 L 222 44 L 219 36 L 211 33 L 219 30 Z" />
        <path d="M34 46 L 36 51 L 41 53 L 36 55 L 34 60 L 32 55 L 27 53 L 32 51 Z" />
      </g>
    </svg>
  )
}

/**
 * My headphones, drawn in the same style as the MacBook: the ULT 900 in forest grey, with two
 * notes floating out of them.
 */
function Cans() {
  const ink = '#15171c'
  const body = '#5c6b62'
  const pad = '#3b4540'
  const light = '#7c8a81'
  return (
    <svg viewBox="0 0 200 172" className="block w-full" aria-hidden>
      <rect width="200" height="172" fill="#efe7d8" />
      <g stroke="#d9cdb6" strokeWidth="1">
        <path d="M0 40 H200 M0 72 H200 M0 104 H200 M0 136 H200" />
      </g>
      <ellipse cx="100" cy="158" rx="80" ry="7" fill="#000" opacity="0.18" />

      <g stroke={ink} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {/* Headband, its padded underside, and the sliders. */}
        <path d="M34 98 C 30 40 64 14 100 14 C 136 14 170 40 166 98 L 152 98 C 154 50 130 30 100 30 C 70 30 46 50 48 98 Z" fill={body} />
        <path d="M52 70 C 58 44 78 34 100 34 C 122 34 142 44 148 70 C 140 52 122 42 100 42 C 78 42 60 52 52 70 Z" fill={pad} />
        <rect x="34" y="88" width="14" height="22" rx="4" fill={light} />
        <rect x="152" y="88" width="14" height="22" rx="4" fill={light} />
        {/* Ear cups, with the cushions turned in. */}
        <rect x="16" y="104" width="46" height="58" rx="20" fill={body} />
        <path d="M50 108 Q 64 110 64 126 V 142 Q 64 158 50 160" fill={pad} />
        <rect x="138" y="104" width="46" height="58" rx="20" fill={body} />
        <path d="M150 108 Q 136 110 136 126 V 142 Q 136 158 150 160" fill={pad} />
      </g>
      <path d="M19 120 Q 18 106 34 105 L 40 105 Q 24 110 24 130 V 150 Q 18 146 19 136 Z" fill={light} opacity="0.7" />
      <path d="M38 96 C 36 52 60 22 92 17" fill="none" stroke="#8b998f" strokeWidth="3" strokeLinecap="round" opacity="0.9" />
      {/* Buttons and a mic hole. */}
      <g fill="#2a312d">
        <circle cx="161" cy="148" r="2.4" />
        <rect x="172" y="122" width="3.2" height="12" rx="1.6" />
        <circle cx="27" cy="150" r="1.8" />
      </g>

      <path d="M158 112 Q 170 112 174 122" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
      <g fill="#ffffff" stroke={ink} strokeWidth="1.2" strokeLinejoin="round">
        <path d="M178 24 L 181 31 L 188 34 L 181 37 L 178 44 L 175 37 L 168 34 L 175 31 Z" />
        <path d="M18 34 L 20 39 L 25 41 L 20 43 L 18 48 L 16 43 L 11 41 L 16 39 Z" />
      </g>
      <g className="hb-notes" fill={ink} stroke={ink} strokeWidth="1.6" strokeLinecap="round">
        <path d="M86 66 V 52 L 98 49 V 63" fill="none" />
        <ellipse cx="83.5" cy="66.5" rx="3.2" ry="2.4" stroke="none" />
        <ellipse cx="95.5" cy="63.5" rx="3.2" ry="2.4" stroke="none" />
        <path d="M112 78 V 64 Q 118 66 118 72" fill="none" />
        <ellipse cx="109.5" cy="78.5" rx="3.2" ry="2.4" stroke="none" />
      </g>
    </svg>
  )
}

/**
 * A hero's mask, hung up on the board by its tie: black cloth, crumpled, with forest grey
 * stitching round the edge and the bulb catching its top. Original, mine, nobody else's.
 */
const MASK_PATH =
  'M52 70 C 76 62 100 60 118 72 C 136 84 148 104 146 126 C 144 140 132 150 118 150 C 106 150 98 142 90 136 C 82 142 72 146 62 142 C 46 136 38 118 40 100 C 41 88 45 78 52 70 Z'

function Mask() {
  return (
    <svg viewBox="0 0 170 210" className="block w-full overflow-visible" aria-hidden>
      {/* Its shadow on the cork, thrown down and to the right by the bulb. */}
      <path d={MASK_PATH} transform="translate(8 11)" fill="#1a0e06" opacity="0.4" />
      <path d="M86 12 C 82 30 70 50 58 72 C 50 96 56 124 62 150 C 64 162 58 176 50 190" transform="translate(6 8)" fill="none" stroke="#1a0e06" strokeWidth="5" opacity="0.3" />
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M86 12 C 98 26 106 44 112 66" fill="none" stroke="#141418" strokeWidth="5" />
        <path d="M86 12 C 82 30 70 50 58 72 C 50 96 56 124 62 150 C 64 162 58 176 50 190" fill="none" stroke="#141418" strokeWidth="5" />
        <path d={MASK_PATH} fill="#17171c" stroke="#0b0b0d" strokeWidth="2.6" />
        {/* Eye holes, with the cork showing through. */}
        <path d="M60 96 C 66 88 80 88 86 98 C 82 108 66 110 60 96 Z" fill="#a87b4f" stroke="#0b0b0d" strokeWidth="2.6" />
        <path d="M100 104 C 108 96 124 100 128 112 C 122 122 104 120 100 104 Z" fill="#9c7146" stroke="#0b0b0d" strokeWidth="2.6" />
      </g>
      {/* Folds: light ridges and dark valleys. */}
      <g fill="none" strokeLinecap="round">
        <g stroke="#3a3b44" strokeWidth="2">
          <path d="M56 76 C 70 74 86 74 98 78" />
          <path d="M92 84 C 96 92 96 100 94 106" />
          <path d="M48 112 C 54 122 62 128 74 130" />
          <path d="M108 136 C 118 134 128 128 136 118" />
          <path d="M112 76 C 126 84 136 96 140 108" />
          <path d="M64 118 C 72 116 80 118 86 124" />
        </g>
        <g stroke="#050506" strokeWidth="2.4">
          <path d="M70 80 C 74 86 76 90 74 94" />
          <path d="M88 120 C 92 126 92 132 90 136" />
          <path d="M46 96 C 50 100 54 102 58 102" />
          <path d="M130 130 C 128 136 124 142 120 146" />
          <path d="M104 86 C 110 88 114 92 116 98" />
        </g>
      </g>
      <path d="M55 74 C 78 66 100 65 116 76 C 132 87 142 104 141 124 C 139 137 129 145 118 145 C 107 145 99 138 90 131 C 82 137 72 141 63 137 C 50 131 44 116 45 101 C 46 90 49 81 55 74 Z" fill="none" stroke="#6f7f75" strokeWidth="1.4" strokeDasharray="3 3" />
      <path d="M60 70 C 80 63 100 63 114 71" fill="none" stroke="#ffd9a8" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
      <path d="M138 128 C 146 140 140 152 148 162" fill="none" stroke="#c0261e" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

/** A detective's magnifying glass, left lying on the board. */
function Lens() {
  return (
    <svg viewBox="0 0 120 120" className="block w-full overflow-visible" aria-hidden style={{ filter: 'drop-shadow(4px 8px 5px rgba(0,0,0,0.5))' }}>
      <rect x="70" y="70" width="16" height="48" rx="7" transform="rotate(-45 78 94)" fill="#3a2414" stroke="#120a05" strokeWidth="3" />
      <rect x="72" y="70" width="12" height="10" rx="2" transform="rotate(-45 78 75)" fill="#b9a27a" stroke="#120a05" strokeWidth="2.4" />
      <circle cx="46" cy="46" r="36" fill="rgba(200,230,255,0.18)" stroke="#120a05" strokeWidth="9" />
      <circle cx="46" cy="46" r="36" fill="none" stroke="#c9b48a" strokeWidth="4" />
      <path d="M24 34 C 28 24 38 18 48 18" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

/** The first version, balled up and thrown at the board. */
function Ball() {
  return (
    <svg viewBox="0 0 60 60" className="block w-full overflow-visible" aria-hidden style={{ filter: 'drop-shadow(3px 5px 3px rgba(0,0,0,0.45))' }}>
      <path d="M30 4 L 44 9 L 54 20 L 56 34 L 49 48 L 36 56 L 21 55 L 9 46 L 4 32 L 8 17 L 18 8 Z" fill="#f3efe4" stroke="#8b8270" strokeWidth="1.6" strokeLinejoin="round" />
      <g fill="none" stroke="#b3aa95" strokeWidth="1.2" strokeLinecap="round">
        <path d="M18 8 L 26 22 L 44 9 M26 22 L 22 38 L 9 46 M22 38 L 40 40 L 49 48 M40 40 L 54 20 M26 22 L 40 40 M4 32 L 22 38 L 21 55 M40 40 L 36 56" />
      </g>
      <text x="27" y="33" fontSize="11" fontFamily="'Bradley Hand', 'Segoe Print', cursive" fill="#b3261e" transform="rotate(-12 27 33)">v1</text>
    </svg>
  )
}

function Bug({ rot }: { rot: number }) {
  return (
    <svg viewBox="0 0 24 24" className="block h-full w-full" style={{ transform: `rotate(${rot}deg)` }} aria-hidden>
      <g stroke="#1a1410" strokeWidth="1.4" strokeLinecap="round">
        <path d="M7 9 L3 7 M7 13 L2.5 13 M7 17 L3 19 M17 9 L21 7 M17 13 L21.5 13 M17 17 L21 19 M10 5 L8 2 M14 5 L16 2" />
      </g>
      <ellipse cx="12" cy="14" rx="5.5" ry="7" fill="#2a1d14" />
      <circle cx="12" cy="6.5" r="3" fill="#1a1410" />
      <path d="M12 7.5 L12 21" stroke="#5a3d28" strokeWidth="1" />
    </svg>
  )
}

function Splat() {
  return (
    <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
      <path
        d="M12 4 C 14 7 17 5 18 8 C 21 9 19 12 21 14 C 19 15 20 19 16 18 C 14 21 11 18 9 20 C 8 17 4 18 5 15 C 2 13 5 11 4 9 C 7 8 8 4 12 4 Z"
        fill="#3a2a1d"
        opacity="0.55"
      />
    </svg>
  )
}

function Paper({ children, style, className = '' }: { children: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <div className={`relative ${className}`} style={{ boxShadow: PAPER_SHADOW, ...style }}>
      {children}
    </div>
  )
}

/** One piece of paper. Memoised: hovering re-renders the board, but no paper needs redrawing for it. */
const ItemBody = memo(function ItemBody({ item, squashed }: { item: BoardItem; squashed: number }) {
  switch (item.kind) {
    case 'poster':
      return (
        <Paper
          className="text-center text-[#2e2014]"
          style={{ padding: u(14), background: 'radial-gradient(120% 90% at 50% 38%, #f6e9c9 50%, #d8bf8e 100%)' }}
        >
          <p style={{ fontFamily: SERIF, fontWeight: 900, fontSize: u(58), letterSpacing: '0.1em', lineHeight: 0.95 }}>WANTED</p>
          <p
            className="mx-auto font-mono font-bold uppercase text-[#f6e9c9]"
            style={{ background: '#b3261e', fontSize: u(15), letterSpacing: '0.32em', padding: `${u(4)} 0`, margin: `${u(8)} ${u(-4)} ${u(10)}` }}
          >
            the origin
          </p>
          <div style={{ border: `${u(4)} solid #2e2014` }}>
            <Portrait />
          </div>
          <h1 id="home-title" style={{ fontFamily: SERIF, fontWeight: 900, lineHeight: 1, marginTop: u(10) }}>
            <span className="block" style={{ fontSize: u(42), letterSpacing: '0.12em' }}>
              {FIRST_NAME}
            </span>
            <span className="block" style={{ fontSize: u(22), letterSpacing: '0.2em', marginTop: u(3) }}>
              {site.name.split(' ').slice(1).join(' ').toUpperCase()}
            </span>
          </h1>
          <p className="font-mono uppercase" style={{ fontSize: u(12.5), letterSpacing: '0.16em', marginTop: u(5) }}>
            software engineer · kolkata
          </p>
          <p
            className="font-mono"
            style={{ fontSize: u(12), letterSpacing: '0.06em', borderTop: '1px solid #2e201455', paddingTop: u(6), marginTop: u(7) }}
          >
            for shipping {projects.length} projects and counting
          </p>
          <p aria-hidden style={{ fontSize: u(14), letterSpacing: '0.5em', marginTop: u(4), color: '#b3261e' }}>
            ★★★★★
          </p>
        </Paper>
      )
    case 'laptop':
      return (
        <Paper className="bg-[#f8f6f1]" style={{ padding: `${u(10)} ${u(10)} ${u(8)}` }}>
          {item.photo ? (
            <img src={item.photo} alt="" loading="lazy" decoding="async" className="block aspect-[260/168] w-full object-cover" />
          ) : (
            <Rig />
          )}
          <p className="text-[#2b2724]" style={{ fontFamily: HAND, fontSize: u(17), lineHeight: 1.2, marginTop: u(7) }}>
            {item.caption}
          </p>
        </Paper>
      )
    case 'headphones':
      return (
        <Paper className="bg-[#f8f6f1]" style={{ padding: `${u(8)} ${u(8)} ${u(6)}` }}>
          <Cans />
          <p className="text-[#2b2724]" style={{ fontFamily: HAND, fontSize: u(16), lineHeight: 1.15, marginTop: u(6) }}>
            {item.caption}
          </p>
        </Paper>
      )
    case 'mask':
      return <Mask />
    case 'mothmask':
      return <MothMask />
    case 'tag':
      return (
        <div className="relative text-center" style={{ paddingTop: u(14) }}>
          {/* Key ring and the key, on its tag. */}
          <svg viewBox="0 0 40 40" aria-hidden className="absolute left-1/2 -translate-x-1/2" style={{ top: u(-2), width: u(34) }}>
            <circle cx="20" cy="12" r="9" fill="none" stroke="#8e9196" strokeWidth="3" />
            <path d="M20 21 V 38 M20 30 H 26 M20 35 H 24" stroke="#c9ccd1" strokeWidth="3.4" strokeLinecap="round" />
          </svg>
          <div
            className="font-mono font-bold text-[#f4efe2]"
            style={{ marginTop: u(16), background: '#b3261e', borderRadius: `${u(6)} ${u(6)} ${u(14)} ${u(14)}`, padding: `${u(7)} ${u(4)} ${u(8)}`, boxShadow: PAPER_SHADOW, fontSize: u(11), letterSpacing: '0.06em' }}
          >
            <span className="mx-auto block rounded-full bg-[#7a1712]" style={{ width: u(8), height: u(8), marginBottom: u(4) }} />
            {item.text}
            <span className="block font-normal opacity-80" style={{ fontFamily: HAND, fontSize: u(12), letterSpacing: 0 }}>
              {item.sub}
            </span>
          </div>
        </div>
      )
    case 'receipt':
      return (
        <div
          className="font-mono text-[#2b2724]"
          style={{
            background: '#fbfaf5',
            padding: `${u(8)} ${u(7)} ${u(12)}`,
            fontSize: u(9),
            lineHeight: 1.4,
            whiteSpace: 'nowrap',
            filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.4))',
            clipPath: 'polygon(0 0, 100% 0, 100% 96%, 92% 100%, 84% 96%, 76% 100%, 68% 96%, 60% 100%, 52% 96%, 44% 100%, 36% 96%, 28% 100%, 20% 96%, 12% 100%, 4% 96%, 0 100%)',
          }}
        >
          <p className="text-center font-bold" style={{ letterSpacing: '0.12em' }}>
            {item.title}
          </p>
          <p className="text-center opacity-60">* * * * *</p>
          {item.rows.map(([k, v]) => (
            <p key={k} className="flex justify-between gap-1">
              <span>{k}</span>
              <span>{v}</span>
            </p>
          ))}
          <p className="flex justify-between gap-1 font-bold" style={{ borderTop: '1px dashed #2b272466', marginTop: u(3), paddingTop: u(3) }}>
            <span>{item.total[0]}</span>
            <span>{item.total[1]}</span>
          </p>
        </div>
      )
    case 'lens':
      return <Lens />
    case 'ball':
      return <Ball />
    case 'project': {
      const p = projects.find((x) => x.name === item.project)
      return (
        <Paper className="bg-[#f8f6f1]" style={{ padding: `${u(8)} ${u(8)} ${u(6)}` }}>
          <Extra id={item.id} />
          <img
            src={item.thumb}
            alt=""
            loading="lazy"
            decoding="async"
            width={320}
            height={200}
            className="block aspect-[16/10] w-full object-cover object-top"
            style={{ filter: 'saturate(0.9) contrast(1.02)' }}
          />
          <p className="flex items-baseline justify-between gap-1 text-[#2b2724]" style={{ fontFamily: HAND, fontSize: u(17), lineHeight: 1.15, marginTop: u(5) }}>
            <span className="truncate">{item.project}</span>
            {p?.status === 'Ongoing' && (
              <span className="shrink-0 text-[#b3261e]" style={{ fontSize: u(12) }}>
                wip
              </span>
            )}
          </p>
        </Paper>
      )
    }
    case 'tab':
      return (
        <div
          className="text-center font-mono font-bold text-[#1d1d1f]"
          style={{ background: '#f1ece0', padding: `${u(9)} ${u(6)} ${u(5)}`, fontSize: u(12.5), letterSpacing: '0.14em', boxShadow: PAPER_SHADOW }}
        >
          {item.label}
        </div>
      )
    case 'idcard':
      return (
        <Paper className="bg-[#fbfaf6] font-mono text-[#1d1d1f]" style={{ padding: u(12) }}>
          <p className="flex items-baseline justify-between font-bold" style={{ fontSize: u(13), letterSpacing: '0.16em', borderBottom: '2px solid #1d1d1f', paddingBottom: u(5), marginBottom: u(6) }}>
            <span>CASE FILE</span>
            <span className="text-[#b3261e]" style={{ fontSize: u(11) }}>
              #0001
            </span>
          </p>
          <dl style={{ fontSize: u(12.5), lineHeight: 1.65 }}>
            {item.rows.map(([k, v]) => (
              <div key={k} className="flex gap-[0.4em]">
                <dt className="shrink-0 text-[#7a7368]" style={{ width: u(54) }}>
                  {k}
                </dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Paper>
      )
    case 'card':
      return (
        <Paper className="bg-white text-[#1d1d1f]" style={{ padding: `${u(14)} ${u(11)} ${u(11)}` }}>
          {item.stamp && (
            <span
              className="absolute grid place-items-center rounded-full font-mono font-bold text-[#b3261e]"
              style={{ right: u(8), top: u(8), width: u(30), height: u(30), fontSize: u(12), border: `${u(2)} solid #b3261e`, transform: 'rotate(-12deg)' }}
            >
              {item.stamp}
            </span>
          )}
          <p className="font-mono font-bold" style={{ fontSize: u(13), letterSpacing: '0.1em', paddingRight: u(30) }}>
            {item.title}
          </p>
          <ul style={{ fontFamily: HAND, fontSize: u(16), lineHeight: 1.3, marginTop: u(6) }}>
            {item.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </Paper>
      )
    case 'ticket':
      return (
        <Paper
          className="font-mono text-[#26241f]"
          style={{
            background: '#f3dfb0',
            padding: `${u(10)} ${u(14)}`,
            fontSize: u(12),
            WebkitMask: 'radial-gradient(circle at 0 50%, transparent 8%, #000 8.5%) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 8%, #000 8.5%) right / 51% 100% no-repeat',
            mask: 'radial-gradient(circle at 0 50%, transparent 8%, #000 8.5%) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 8%, #000 8.5%) right / 51% 100% no-repeat',
          }}
        >
          <p className="font-bold" style={{ letterSpacing: '0.08em', lineHeight: 1.2 }}>
            {item.title}
          </p>
          <p style={{ borderTop: '1px dashed #26241f88', marginTop: u(5), paddingTop: u(4) }}>{item.sub}</p>
          <p style={{ fontFamily: HAND, fontSize: u(15), marginTop: u(2) }}>{item.note}</p>
        </Paper>
      )
    case 'note': {
      const tone = { yellow: '#fbe36a', pink: '#f7a8b8', blue: '#a9d4f5' }[item.tone]
      return (
        <div
          className="text-[#2b2724]"
          style={{
            background: tone,
            padding: `${u(18)} ${u(10)} ${u(12)}`,
            fontFamily: HAND,
            fontSize: u(17),
            lineHeight: 1.22,
            boxShadow: '0 1px 1px rgba(0,0,0,0.25), 0 12px 14px -10px rgba(0,0,0,0.6)',
          }}
        >
          {item.text}
        </div>
      )
    }
    case 'bugs': {
      const done = squashed >= BOARD_BUGS.length
      return (
        <Paper className="bg-[#fbfaf6] font-mono text-[#1d1d1f]" style={{ padding: u(10) }}>
          <p className="font-bold" style={{ fontSize: u(12), letterSpacing: '0.14em' }}>
            BUG HUNT
          </p>
          <p aria-live="polite" style={{ fontSize: u(26), fontWeight: 700, lineHeight: 1.1, marginTop: u(4), color: done ? '#2e9e5b' : '#b3261e' }}>
            {done ? 'ship it ✓' : `${squashed}/${BOARD_BUGS.length}`}
          </p>
          <p style={{ fontFamily: HAND, fontSize: u(14), lineHeight: 1.2, marginTop: u(4) }}>
            {done ? 'zero bugs. as if.' : 'some are hiding on this board'}
          </p>
        </Paper>
      )
    }
    case 'photo':
      return (
        <div className="relative bg-[#fbfaf6]" style={{ padding: `${u(8)} ${u(8)} ${u(6)}`, boxShadow: PAPER_SHADOW }}>
          <Tape />
          <img
            src={item.src}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="block w-full object-cover"
            style={{ aspectRatio: item.aspect, filter: 'contrast(1.04) saturate(0.92)' }}
          />
          <p className="text-[#2b2724]" style={{ fontFamily: HAND, fontSize: u(15), lineHeight: 1.15, marginTop: u(5) }}>
            {item.caption}
          </p>
        </div>
      )
    case 'sticker':
      return (
        <img
          src={item.src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className={`block w-full ${item.round ? 'aspect-square rounded-full object-cover' : ''}`}
          style={{
            border: item.round ? `${u(3)} solid #fff` : undefined,
            filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.45))',
          }}
        />
      )
    case 'stamp':
      return (
        <p
          className="text-center font-mono font-black uppercase"
          style={{
            color: 'rgba(179, 38, 30, 0.72)',
            border: `${u(3)} solid rgba(179, 38, 30, 0.72)`,
            borderRadius: u(4),
            padding: `${u(3)} ${u(6)}`,
            fontSize: u(17),
            letterSpacing: '0.16em',
          }}
        >
          {item.text}
        </p>
      )
    case 'clip':
      return (
        <Paper style={{ background: '#ece6d6', padding: u(9) }}>
          <p className="font-bold uppercase text-[#1d1d1f]" style={{ fontFamily: SERIF, fontSize: u(13.5), lineHeight: 1.1, letterSpacing: '0.02em' }}>
            {item.headline}
          </p>
          <div className="grid grid-cols-2" style={{ gap: u(6), marginTop: u(6) }}>
            {Array.from({ length: item.lines * 2 }, (_, i) => (
              <span key={i} className="block bg-[#1d1d1f]/25" style={{ height: u(4), width: i % 3 === 2 ? '70%' : '100%' }} />
            ))}
          </div>
        </Paper>
      )
    case 'ttt':
      return (
        <Paper style={{ background: '#fbf7ee', padding: u(10) }}>
          <TicTacToe size={u} />
        </Paper>
      )
  }
})

/** One small extra on some project photos, picked from the name: tape, a paperclip or a coffee ring. */
function Extra({ id }: { id: string }) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  const pick = h % 6
  if (pick === 0)
    return (
      <span
        aria-hidden
        className="absolute z-[1]"
        style={{ left: '30%', top: u(-7), width: u(48), height: u(15), background: 'rgba(240, 232, 205, 0.8)', transform: `rotate(${(h % 9) - 4}deg)`, boxShadow: '0 1px 2px rgba(0,0,0,0.25)' }}
      />
    )
  if (pick === 1)
    return (
      <svg aria-hidden viewBox="0 0 14 40" className="absolute z-[1]" style={{ right: u(14), top: u(-12), width: u(11) }}>
        <path d="M4 30 V 8 A 4 4 0 0 1 12 8 V 34 A 5 5 0 0 1 2 34 V 14" fill="none" stroke="#8e9196" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  if (pick === 2)
    return (
      <span
        aria-hidden
        className="pointer-events-none absolute z-[1] rounded-full"
        style={{ right: u(-14), bottom: u(-12), width: u(52), height: u(52), border: `${u(3)} solid rgba(110, 66, 30, 0.28)` }}
      />
    )
  return null
}

/** Paper that hangs loose enough to stir in the draught. */
const SWAYS = new Set(['note', 'sticker', 'photo', 'tab', 'headphones', 'tag', 'receipt'])

// Dust in the bulb's light. Fixed so it doesn't shift between renders.
const DUST = Array.from({ length: 18 }, (_, i) => ({
  x: 38 + ((i * 37) % 24),
  y: 8 + ((i * 53) % 58),
  s: 1.5 + (i % 3),
  delay: -((i * 1.7) % 9),
  dur: 9 + (i % 5) * 2.2,
}))

/**
 * Red marker on the cork: a ring round the poster, arrows, question marks and notes to self. It
 * draws itself in once the board has gone up.
 */
function Scribbles({ draw, reduced }: { draw: boolean; reduced: boolean }) {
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
  ]
  return (
    <svg aria-hidden viewBox={`0 0 ${HB_W} ${HB_H}`} className="pointer-events-none absolute inset-0 z-[35] h-full w-full">
      {/* Coffee rings, before anything else was pinned up. */}
      <circle cx="160" cy="950" r="44" fill="none" stroke="#6b4423" strokeOpacity="0.25" strokeWidth="5" />
      <circle cx="176" cy="944" r="40" fill="none" stroke="#6b4423" strokeOpacity="0.12" strokeWidth="3" />
      <circle cx="1540" cy="150" r="38" fill="none" stroke="#6b4423" strokeOpacity="0.2" strokeWidth="4" />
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
        <text x="1330" y="362" fontSize="17" transform="rotate(-3 1330 362)">all real. promise.</text>
        <text x="980" y="996" fontSize="19" transform="rotate(-2 980 996)">more coming…</text>
        <text x="200" y="604" fontSize="18" transform="rotate(4 200 604)">built for me first ↓</text>
      </g>
    </svg>
  )
}

const NOTE_ACTION: Record<NoteAction, { label: string; run: () => void }> = {
  palette: { label: 'Open the command palette', run: () => useUi.getState().setOverlay('palette') },
  terminal: { label: 'Open the terminal', run: () => useUi.getState().setOverlay('terminal') },
  notch: { label: 'Open the music notch', run: () => openNotch() },
}

/**
 * The hero: a dark room with one bulb over an evidence board. The wanted poster in the middle is
 * the origin, the red string runs from it through school and work to the MacBook, and from the
 * MacBook out to every shelf of projects. I stand in front of it with my back to you. My name is
 * set huge on the wall behind.
 *
 * Things to find: every photo opens its book from the library; the sticky notes open the palette,
 * the terminal and the music notch; five bugs hide on the board; there is noughts and crosses on
 * a napkin; the bulb is a switch; I turn round if you poke me; typing the name scrambles it.
 */
export function HeroBoard() {
  const reduced = useReducedMotion() ?? false
  const introDone = useIntro()
  const unlockMatrix = useUi((s) => s.unlockMatrix)

  const stage = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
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
  const [lightsOff, setLightsOff] = useState(false)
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
  // Weak devices get the board without the ambient motion (dust, moth, swaying paper, flicker).
  const [lite] = useState(() => {
    const nav = navigator as Navigator & { deviceMemory?: number }
    return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4
  })
  const section = useRef<HTMLElement>(null)

  // Ambient animation stops once the hero has scrolled away, so the rest of the page scrolls free.
  useEffect(() => {
    const el = section.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const openProject = openName ? (projects.find((p) => p.name === openName) ?? null) : null
  const squashCount = squashed.filter(Boolean).length

  const linked = new Set<string>()
  if (active) {
    for (const [a, b] of BOARD_STRINGS) {
      if (a === active) linked.add(b)
      if (b === active) linked.add(a)
    }
  }

  // On a narrow screen the board scrolls sideways: start it on the poster in the middle, and
  // again when the screen turns (portrait to landscape changes how much of it fits).
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const centre = () => {
      if (el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
    }
    centre()
    const turn = matchMedia('(orientation: portrait)')
    turn.addEventListener('change', centre)
    return () => turn.removeEventListener('change', centre)
  }, [])

  // The name on the wall drifts a touch with the pointer, as CSS variables (no re-render).
  useEffect(() => {
    if (reduced || !matchMedia('(pointer: fine)').matches) return
    const el = stage.current
    if (!el) return
    let raf = 0
    const onMove = (e: PointerEvent) => {
      // Scrolled past: these variables restyle the whole board, and nobody can see it.
      if (window.scrollY >= el.offsetHeight) return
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
  }, [reduced])

  // Lights out: a torch follows the pointer (or a finger) across the dark room.
  useEffect(() => {
    if (!lightsOff) return
    const el = stage.current
    if (!el) return
    let raf = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        el.style.setProperty('--fx', `${Math.round(e.clientX - r.left)}px`)
        el.style.setProperty('--fy', `${Math.round(e.clientY - r.top)}px`)
      })
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerdown', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onMove)
    }
  }, [lightsOff])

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
      '%c</> apurva.space%c\nYou opened the console, so here are some secrets:\n· the bulb is a switch\n· five bugs hide on the board\n· the sticky notes do things\n· type "apurva" anywhere, "sudo" or ~ for a terminal, or the Konami code',
      'color:#ff2a2a;font:700 14px JetBrains Mono,monospace',
      'color:inherit;font:12px JetBrains Mono,monospace',
    )
  }, [])

  const wakeMoths = useCallback(() => {
    if (mothBusy.current) return
    mothBusy.current = true
    setLightsOff(false)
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

  const poke = () => {
    if (looking) return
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

  return (
    <section
      id="home"
      ref={section}
      aria-labelledby="home-title"
      className={`hb-section ${lightsOff ? 'is-off' : ''} ${onScreen ? '' : 'is-paused'} ${lite ? 'is-lite' : ''} ${looking ? 'is-look' : ''}`}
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

        <div aria-hidden className="hb-name">
          <BoardName word={FIRST_NAME} reduced={reduced} decrypt={decrypt} />
        </div>

        {/* The one bulb, on its cord. It is also the light switch. */}
        <div className="hb-lamp">
          <span aria-hidden className="hb-cord" />
          <span aria-hidden className="hb-moth">
            <svg viewBox="0 0 20 14" className="block h-full w-full">
              <path className="hb-moth-wing" d="M10 7 C 6 0 0 1 1 6 C 2 10 7 10 10 7 Z" fill="#cfc6b4" />
              <path className="hb-moth-wing is-right" d="M10 7 C 14 0 20 1 19 6 C 18 10 13 10 10 7 Z" fill="#bdb3a0" />
              <ellipse cx="10" cy="7.5" rx="1.4" ry="3.2" fill="#5a4f40" />
            </svg>
          </span>
          <button
            type="button"
            className="hb-bulb"
            aria-pressed={lightsOff}
            aria-label={lightsOff ? 'Turn the light back on' : 'Turn the light off'}
            onClick={() => setLightsOff((v) => !v)}
          >
            <svg viewBox="0 0 40 64" aria-hidden className="block h-full w-full overflow-visible">
              <rect x="13" y="0" width="14" height="14" rx="2" fill="#3a3a40" />
              <path d="M14 4 H 26 M14 8 H 26 M14 12 H 26" stroke="#55555c" strokeWidth="1.2" />
              <path className="hb-glass" d="M14 14 C 14 22 4 26 4 40 C 4 54 13 62 20 62 C 27 62 36 54 36 40 C 36 26 26 22 26 14 Z" />
              <path className="hb-filament" d="M16 34 C 18 28 22 28 24 34 M17 34 L 17 22 M23 34 L 23 22" fill="none" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div aria-hidden className="hb-cone" />
        <div aria-hidden className="hb-dust">
          {DUST.map((d, i) => (
            <span key={i} style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.s, height: d.s, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
          ))}
        </div>

        <div ref={scroller} className="hb-scroller thin-scrollbar">
          <div className="hb-frame">
            <div
              ref={boardRef}
              className="hb-board"
              style={{ aspectRatio: `${HB_W} / ${HB_H}`, containerType: 'inline-size' } as CSSProperties}
              onMouseLeave={hoverOut}
            >
              <BoardMap w={HB_W} h={HB_H} />

              {BOARD_ITEMS.map((item, i) => {
                const dimmed = active !== null && active !== item.id && !linked.has(item.id)
                const up = ALREADY_UP.has(item.id)
                const action = item.kind === 'note' ? item.action : undefined
                const opens = item.kind === 'project' || item.kind === 'laptop'
                const interactive = opens || action !== undefined || item.kind === 'ttt'
                const common = {
                  onMouseEnter: () => hoverIn(item.id),
                  onMouseLeave: hoverOut,
                  onFocus: () => setActive(item.id),
                  onBlur: () => setActive(null),
                  className: `absolute block text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff3b30] ${
                    opens || action ? 'cursor-pointer' : 'cursor-default'
                  }`,
                  style: {
                    left: `${(item.x / HB_W) * 100}%`,
                    top: `${(item.y / HB_H) * 100}%`,
                    width: `${(item.w / HB_W) * 100}%`,
                    transformOrigin: '50% 0',
                    zIndex: active === item.id ? 30 : item.kind === 'poster' ? 25 : isLoose(item) ? 27 : item.kind === 'headphones' ? 22 : 10 + (i % 10),
                  },
                  initial: reduced || up ? { rotate: item.rot } : { y: -18, opacity: 0, rotate: item.rot - 5 },
                  animate: {
                    y: 0,
                    rotate: item.rot,
                    scale: active === item.id ? 1.05 : 1,
                    opacity: introDone || reduced || up ? (dimmed ? 0.5 : 1) : 0,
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
                    <motion.button key={item.id} type="button" aria-label={`Open ${item.project}`} onClick={() => setOpenName(item.project)} {...common}>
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

              <Scribbles draw={introDone || reduced} reduced={reduced} />

              {/* String and pins ride above the paper, as they would on a real board. */}
              <svg aria-hidden viewBox={`0 0 ${HB_W} ${HB_H}`} className="pointer-events-none absolute inset-0 z-40 h-full w-full">
                <g style={{ filter: 'drop-shadow(0 3px 2px rgba(0,0,0,0.4))' }}>
                {BOARD_STRINGS.map(([a, b]) => {
                  const on = active !== null && (a === active || b === active)
                  const story = isStory(a, b)
                  return (
                    <motion.path
                      key={`${a}-${b}`}
                      d={stringPath(BY_ID[a], BY_ID[b])}
                      fill="none"
                      stroke={on ? '#ff2d20' : '#c0201a'}
                      strokeWidth={on ? 3.4 : story ? 3 : 1.8}
                      strokeLinecap="round"
                      initial={reduced ? false : { pathLength: 0 }}
                      animate={{ pathLength: introDone || reduced ? 1 : 0, opacity: active === null || on ? 0.95 : 0.2 }}
                      transition={reduced ? { duration: 0 } : {
                              duration: settled ? 0.3 : 0.8 * INTRO_K,
                              delay: active || settled ? 0 : 0.15 * INTRO_K + pinDelay((BY_ID[a].x + BY_ID[b].x) / 2, (BY_ID[a].y + BY_ID[b].y) / 2) * 1.15,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                    />
                  )
                })}
                </g>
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

              <div aria-hidden className="hb-board-light" />
            </div>
          </div>
        </div>

        {/* Me, at the board. Poke me and I turn round. */}
        <div className="hb-figure">
          {/* My shadow on the board, thrown by the red lamp in the lights-on intro. */}
          <div aria-hidden className="hb-fig-cast">
            <FigureSilhouette />
          </div>
          {/* Gone at once while he looks back, so no line is left half faded to come back after. */}
          {!looking && (
          <AnimatePresence>
            {turned && line >= 0 && (
              <motion.p
                key={line}
                role="status"
                className="hb-bubble"
                initial={reduced ? false : { opacity: 0, y: 6, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                transition={{ duration: 0.2 }}
              >
                {LINES[line]}
              </motion.p>
            )}
          </AnimatePresence>
          )}
          <button type="button" className="hb-figure-btn" aria-label="Say hi to me" onClick={poke} onMouseEnter={() => !looking && setTurned(true)}>
            <Figure turned={turned} />
          </button>
        </div>

        {/* The room dims while he looks back, with a little light left on him. */}
        <div aria-hidden className="hb-look-dim" key={`dim-${looking}`} />

        <MothScene run={mothRun} stage={stage} lite={lite} reduced={reduced} onDone={mothsDone} />

        <div aria-hidden className="hb-dark">
          <p className="hb-dark-note">lights out. still shipping.</p>
        </div>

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
          A dark room lit by one bulb. On the wall is an evidence board: a wanted poster of me in the middle with my name, red string
          running from it through KIIT, Mind Webs Venture, India Mobile Congress and the DriveBlaze hackathon to my MacBook, and from
          the MacBook out to photos of all {projects.length} projects, sorted into Mac apps, browser and web tools, games, offline-first
          apps, and the lab. I stand in front of it in a black hoodie and headphones, my back to you.
        </p>
      </div>

      <AnimatePresence>
        {openProject && <OpenBook key={openProject.name} project={openProject} fromShelf={false} onClose={() => setOpenName(null)} />}
      </AnimatePresence>
    </section>
  )
}
