import { memo, type CSSProperties, type ReactNode } from 'react'
import { projects } from '../../../data/projects'
import { site } from '../../../data/site'
import { BOARD_BUGS, BOARD_ITEMS, type BoardItem } from '../../../data/heroBoard'
import { TicTacToe } from './BoardGames'
import { MothMask } from './MothScene'
import { HAND, PAPER_SHADOW, SERIF, u } from './paper'
import { Portrait } from './Portrait'

const FIRST_NAME = site.name.split(' ')[0].toUpperCase()

/** Every photo is an exhibit, numbered in the order the shelves run. */
const EXHIBIT = Object.fromEntries(
  BOARD_ITEMS.flatMap((i) => (i.kind === 'project' ? [i.project] : [])).map((name, i) => [name, String(i + 1).padStart(2, '0')]),
)

/** Today, where I am. */
function kolkataDate() {
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...options }).format(new Date())
  return { day: part({ day: 'numeric' }), month: part({ month: 'short' }), weekday: part({ weekday: 'long' }).toLowerCase() }
}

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
export function Lens() {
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

export function Bug({ rot }: { rot: number }) {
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

export function Splat() {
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

/**
 * One piece of paper. Memoised: hovering re-renders the board, but no paper needs redrawing for it.
 * `copy` is for the second board inside the magnifying glass, which must not repeat the page's title.
 */
export const ItemBody = memo(function ItemBody({ item, squashed, copy = false }: { item: BoardItem; squashed: number; copy?: boolean }) {
  const Title = copy ? 'p' : 'h1'
  switch (item.kind) {
    case 'poster':
      return (
        <Paper
          className="text-center text-[#2e2014]"
          style={{ padding: u(14), background: 'radial-gradient(120% 90% at 50% 38%, #f6e9c9 50%, #d8bf8e 100%)' }}
        >
          <Worn />
          {/* Set to the width of the paper, whichever slab the device has. */}
          <svg viewBox="0 0 260 44" role="img" aria-label="Wanted" className="block" style={{ width: u(236), margin: `${u(7)} auto ${u(4)}` }}>
            <text x="2" y="42" textLength="256" lengthAdjust="spacingAndGlyphs" fontFamily={SERIF} fontWeight="900" fontSize="56" fill="currentColor">
              WANTED
            </text>
          </svg>
          <p
            className="mx-auto font-mono font-bold uppercase text-[#f6e9c9]"
            style={{ background: '#b3261e', fontSize: u(15), letterSpacing: '0.32em', padding: `${u(4)} 0`, margin: `${u(8)} ${u(-4)} ${u(10)}` }}
          >
            the origin
          </p>
          <div style={{ border: `${u(4)} solid #2e2014` }}>
            <Portrait />
          </div>
          <Title id={copy ? undefined : 'home-title'} style={{ fontFamily: SERIF, fontWeight: 900, lineHeight: 1, marginTop: u(10) }}>
            <span className="block" style={{ fontSize: u(42), letterSpacing: '0.12em' }}>
              {FIRST_NAME}
            </span>
            <span className="block" style={{ fontSize: u(22), letterSpacing: '0.2em', marginTop: u(3) }}>
              {site.name.split(' ').slice(1).join(' ').toUpperCase()}
            </span>
          </Title>
          <p className="whitespace-nowrap font-mono uppercase" style={{ fontSize: u(12.5), letterSpacing: '0.13em', marginTop: u(5) }}>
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
            style={{ marginTop: u(16), background: 'linear-gradient(150deg, #34353f, #17171d 60%)', borderRadius: `${u(6)} ${u(6)} ${u(14)} ${u(14)}`, padding: `${u(7)} ${u(4)} ${u(8)}`, boxShadow: PAPER_SHADOW, fontSize: u(11), letterSpacing: '0.06em' }}
          >
            <span className="mx-auto block rounded-full bg-[#0b0a0d]" style={{ width: u(8), height: u(8), marginBottom: u(4) }} />
            {item.text.slice(0, -1)}
            <span className="text-[#ff4a35]">{item.text.slice(-1)}</span>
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
    // The magnifying glass is a thing in its own right: see case/Magnifier.
    case 'lens':
      return null
    case 'ball':
      return <Ball />
    case 'project': {
      const p = projects.find((x) => x.name === item.project)
      return (
        <Paper className="bg-[#f8f6f1]" style={{ padding: `${u(8)} ${u(8)} ${u(6)}` }}>
          <Extra id={item.id} />
          <span
            aria-hidden
            className="absolute z-[1] font-mono font-bold text-[#1d1d1f]"
            style={{ left: u(4), top: u(4), padding: `${u(1.5)} ${u(4)}`, background: '#e8b514', fontSize: u(9.5), lineHeight: 1.15, transform: 'rotate(-5deg)', boxShadow: '0 1px 1px rgba(0,0,0,0.4)' }}
          >
            {EXHIBIT[item.project]}
          </span>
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
          className="whitespace-nowrap text-center font-mono font-bold text-[#1d1d1f]"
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
            // Its height before it loads, or the drag limits shift it as it grows.
            aspectRatio: item.round ? undefined : '120 / 205',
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
    case 'clipping':
      return (
        // Torn from the paper by hand: the edge is a ragged outline, so the shadow has to follow it.
        <div style={{ filter: 'drop-shadow(0 5px 5px rgba(0,0,0,0.42))' }}>
          <div
            className="text-[#1f1c18]"
            style={{
              background: 'linear-gradient(170deg, #e9e0c9, #d9cba9)',
              padding: `${u(9)} ${u(10)} ${u(12)}`,
              fontFamily: SERIF,
              clipPath:
                'polygon(0 2%, 7% 0, 18% 2%, 31% 0, 46% 2%, 60% 0, 74% 2%, 88% 0, 100% 2%, 99% 22%, 100% 41%, 98% 63%, 100% 82%, 98% 98%, 86% 96%, 73% 100%, 61% 97%, 48% 100%, 35% 96%, 22% 99%, 10% 97%, 1% 100%, 2% 78%, 0 58%, 2% 36%, 0 18%)',
            }}
          >
            <p className="flex items-baseline justify-between" style={{ fontSize: u(8), letterSpacing: '0.14em', borderBottom: `${u(1.4)} solid #1f1c18`, paddingBottom: u(2) }}>
              <span>{item.section}</span>
              <span aria-hidden>★</span>
            </p>
            <p className="font-black" style={{ fontSize: u(item.w > 150 ? 17 : 14), lineHeight: 1.04, marginTop: u(5) }}>
              {item.headline}
            </p>
            <p style={{ fontSize: u(8.2), lineHeight: 1.28, marginTop: u(5), columnCount: item.w > 150 ? 2 : 1, columnGap: u(8), textAlign: 'justify' }}>{item.body}</p>
          </div>
        </div>
      )
    case 'blank':
      return (
        <Paper className="bg-[#f8f6f1]" style={{ padding: `${u(8)} ${u(8)} ${u(6)}` }}>
          {/* A photo that never developed. */}
          <div
            className="grid aspect-[8/7] w-full place-items-center"
            style={{ background: 'radial-gradient(90% 80% at 36% 28%, #3a3440, #17141b 78%)', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.5)' }}
          >
            <span aria-hidden className="font-black text-white/25" style={{ fontFamily: SERIF, fontSize: u(46), lineHeight: 1 }}>
              ?
            </span>
          </div>
          <p className="text-[#b3261e]" style={{ fontFamily: HAND, fontSize: u(18), lineHeight: 1.1, marginTop: u(5) }}>
            {item.caption}
          </p>
        </Paper>
      )
    case 'calendar': {
      const today = kolkataDate()
      return (
        <div className="text-center text-[#1d1d1f]" style={{ background: '#fbfaf6', boxShadow: `0 ${u(3)} 0 -1px #e4ddcc, 0 ${u(6)} 0 -2px #d3cab4, ${PAPER_SHADOW}` }}>
          <p className="font-mono font-bold uppercase text-white" style={{ background: '#b3261e', fontSize: u(10.5), letterSpacing: '0.18em', padding: `${u(9)} 0 ${u(3)}` }}>
            {today.month}
          </p>
          <p className="font-black" style={{ fontFamily: SERIF, fontSize: u(40), lineHeight: 1 }}>
            {today.day}
          </p>
          <p style={{ fontFamily: HAND, fontSize: u(11.5), lineHeight: 1.1, paddingBottom: u(6) }}>{today.weekday}</p>
        </div>
      )
    }
    case 'ttt':
      return (
        <Paper style={{ background: '#fbf7ee', padding: u(10) }}>
          <TicTacToe size={u} />
        </Paper>
      )
  }
})

/** Folds and foxing on the poster: it has been in a pocket before it was on a wall. */
function Worn() {
  return (
    <svg aria-hidden viewBox="0 0 290 540" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[1] h-full w-full">
      <g fill="none">
        <path d="M0 182C80 178 190 186 290 180M0 366C90 370 200 362 290 367M146 0C143 170 149 360 145 540" stroke="#5a3d1c" strokeOpacity="0.22" strokeWidth="1.6" />
        <path d="M0 184C80 180 190 188 290 182M0 368C90 372 200 364 290 369M148 0C145 170 151 360 147 540" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.2" />
        <circle cx="238" cy="476" r="34" stroke="#7a4a1e" strokeOpacity="0.2" strokeWidth="5" />
        <path d="M206 488A34 34 0 0 0 252 507" stroke="#7a4a1e" strokeOpacity="0.28" strokeWidth="3" />
      </g>
      <g fill="#7a4a1e" fillOpacity="0.16">
        <path d="M0 0H26L0 34ZM290 540V500L252 540Z" />
        <circle cx="22" cy="430" r="3" />
        <circle cx="34" cy="444" r="1.8" />
        <circle cx="268" cy="120" r="2.4" />
        <circle cx="256" cy="106" r="1.4" />
      </g>
    </svg>
  )
}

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
