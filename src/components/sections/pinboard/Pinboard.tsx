import { useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { projects } from '../../../data/projects'
import { BOARD_H, BOARD_W, PIN_ITEMS, PIN_STRINGS, type PinColor, type PinItem } from '../../../data/pinboard'
import { viewportOnce } from '../../../lib/motion'
import { OpenBook } from '../bookshelf/OpenBook'
import { BoardMap } from './BoardMap'

/** Board units to a share of the board's width, so type and paper scale with the board. */
const u = (n: number) => `${((n / BOARD_W) * 100).toFixed(3)}cqw`

const HAND = "'Bradley Hand', 'Segoe Print', 'Marker Felt', 'Comic Neue', cursive"
const SERIF = "Rockwell, 'Roboto Slab', Georgia, 'Times New Roman', serif"

const PIN_FILL: Record<PinColor, string> = {
  red: '#d7261e',
  yellow: '#e8b514',
  blue: '#2f6fd1',
  green: '#2e9e5b',
}

/** Where an item's pin sits. Items turn about their top centre, so the pin stays put whatever the angle. */
function pinPoint(item: PinItem) {
  return { x: item.x + item.w / 2, y: item.y + 10 }
}

const BY_ID = Object.fromEntries(PIN_ITEMS.map((i) => [i.id, i]))

/** A slack piece of string from pin to pin: it sags a little more the longer it runs. */
function stringPath(a: PinItem, b: PinItem) {
  const p = pinPoint(a)
  const q = pinPoint(b)
  const len = Math.hypot(q.x - p.x, q.y - p.y)
  const sag = Math.min(60, len * 0.08)
  return `M ${p.x} ${p.y} Q ${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + sag} ${q.x} ${q.y}`
}

const PAPER_SHADOW = '0 1px 1px rgba(0,0,0,0.25), 0 10px 18px -8px rgba(0,0,0,0.55)'

function Tag({ children }: { children: ReactNode }) {
  return (
    <span
      className="absolute font-mono font-bold tracking-wider text-white"
      style={{ right: u(-6), top: u(18), background: '#b3261e', padding: `${u(2)} ${u(6)}`, fontSize: u(12), transform: 'rotate(4deg)' }}
    >
      {children}
    </span>
  )
}

function Laptop() {
  return (
    <svg viewBox="0 0 260 170" className="block w-full" aria-hidden>
      <defs>
        <linearGradient id="pin-lid" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#d9dbe0" />
          <stop offset="1" stopColor="#aeb2ba" />
        </linearGradient>
        <linearGradient id="pin-screen" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#14141c" />
          <stop offset="1" stopColor="#060609" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="260" height="170" fill="#1b1b22" />
      <rect x="40" y="18" width="180" height="116" rx="8" fill="url(#pin-lid)" />
      <rect x="46" y="24" width="168" height="104" rx="4" fill="url(#pin-screen)" />
      <rect x="112" y="24" width="36" height="6" rx="3" fill="#000" />
      <text x="60" y="58" fill="#ff3b30" fontFamily="ui-monospace, Menlo, monospace" fontSize="10">$ ls ~/library</text>
      <g fill="#ffffff" opacity="0.18">
        <rect x="60" y="68" width="110" height="5" rx="2.5" />
        <rect x="60" y="80" width="86" height="5" rx="2.5" />
        <rect x="60" y="92" width="120" height="5" rx="2.5" />
        <rect x="60" y="104" width="70" height="5" rx="2.5" />
      </g>
      <path d="M 22 134 L 238 134 L 250 144 Q 250 148 244 148 L 16 148 Q 10 148 10 144 Z" fill="url(#pin-lid)" />
      <rect x="112" y="134" width="36" height="4" rx="2" fill="#8d9199" />
    </svg>
  )
}

function ItemBody({ item }: { item: PinItem }) {
  switch (item.kind) {
    case 'photo':
    case 'laptop':
      return (
        <div className="relative bg-[#f8f6f1]" style={{ padding: `${u(10)} ${u(10)} ${u(8)}`, boxShadow: PAPER_SHADOW }}>
          {item.kind === 'photo' ? (
            <img src={item.image} alt="" loading="lazy" decoding="async" className="block aspect-[16/10] w-full object-cover object-top" />
          ) : (
            <Laptop />
          )}
          <p className="text-[#2b2724]" style={{ fontFamily: HAND, fontSize: u(18), lineHeight: 1.2, marginTop: u(8) }}>
            {item.caption}
          </p>
          {item.tag && <Tag>{item.tag}</Tag>}
        </div>
      )
    case 'poster':
      return (
        <div
          className="relative text-center text-[#3a2a1a]"
          style={{
            padding: u(12),
            background: 'radial-gradient(120% 90% at 50% 40%, #f4e6c6 55%, #d9c294 100%)',
            boxShadow: PAPER_SHADOW,
          }}
        >
          <p style={{ fontFamily: SERIF, fontWeight: 800, fontSize: u(36), letterSpacing: '0.08em', lineHeight: 1 }}>WANTED</p>
          <p className="font-mono uppercase" style={{ fontSize: u(12), letterSpacing: '0.18em', margin: `${u(4)} 0 ${u(8)}` }}>
            for {item.wantedFor}
          </p>
          <img
            src={item.image}
            alt=""
            loading="lazy"
            decoding="async"
            className="block aspect-[4/3] w-full object-cover"
            style={{ filter: 'sepia(0.55) contrast(1.05)', border: `${u(3)} solid #3a2a1a` }}
          />
          <p style={{ fontFamily: SERIF, fontWeight: 800, fontSize: u(26), letterSpacing: '0.06em', marginTop: u(8) }}>{item.name}</p>
          <p className="font-mono uppercase" style={{ fontSize: u(12), letterSpacing: '0.14em', borderTop: '1px solid #3a2a1a55', paddingTop: u(5), marginTop: u(4) }}>
            reward: {item.reward}
          </p>
        </div>
      )
    case 'printout':
      return (
        <div className="relative bg-white text-[#1d1d1f]" style={{ padding: u(12), boxShadow: PAPER_SHADOW }}>
          {/* Binder clip holding the sheet. */}
          <span
            aria-hidden
            className="absolute left-1/2 -translate-x-1/2 rounded-sm bg-[#1c1c1e]"
            style={{ top: u(-10), width: u(56), height: u(18), boxShadow: 'inset 0 -3px 0 rgba(255,255,255,0.15)' }}
          />
          <p className="font-mono font-bold uppercase" style={{ fontSize: u(14), letterSpacing: '0.16em', marginBottom: u(8) }}>
            {item.title}
          </p>
          {item.image && (
            <img src={item.image} alt="" loading="lazy" decoding="async" className="block aspect-[16/7] w-full object-cover" style={{ filter: 'saturate(0.85)' }} />
          )}
          <ul className="font-mono" style={{ fontSize: u(13.5), lineHeight: 1.55, marginTop: u(8) }}>
            {item.lines.map((line) => (
              <li key={line}>— {line}</li>
            ))}
          </ul>
        </div>
      )
    case 'note': {
      const tone = { yellow: '#fbe36a', pink: '#f7a8b8', blue: '#a9d4f5' }[item.tone]
      return (
        <div
          className="text-[#2b2724]"
          style={{
            background: tone,
            padding: `${u(18)} ${u(12)} ${u(14)}`,
            fontFamily: HAND,
            fontSize: u(19),
            lineHeight: 1.25,
            boxShadow: '0 1px 1px rgba(0,0,0,0.2), 0 12px 14px -10px rgba(0,0,0,0.5)',
          }}
        >
          {item.text}
        </div>
      )
    }
    case 'receipt':
      return (
        <div
          className="bg-[#fbfbf8] font-mono text-[#26241f]"
          style={{
            padding: `${u(14)} ${u(12)} ${u(20)}`,
            fontSize: u(13.5),
            boxShadow: PAPER_SHADOW,
            clipPath:
              'polygon(0 0, 100% 0, 100% calc(100% - 6px), 95% 100%, 90% calc(100% - 6px), 85% 100%, 80% calc(100% - 6px), 75% 100%, 70% calc(100% - 6px), 65% 100%, 60% calc(100% - 6px), 55% 100%, 50% calc(100% - 6px), 45% 100%, 40% calc(100% - 6px), 35% 100%, 30% calc(100% - 6px), 25% 100%, 20% calc(100% - 6px), 15% 100%, 10% calc(100% - 6px), 5% 100%, 0 calc(100% - 6px))',
          }}
        >
          <p className="text-center font-bold" style={{ letterSpacing: '0.2em', marginBottom: u(8) }}>
            {item.title}
          </p>
          {item.rows.map(([name, price]) => (
            <p key={name} className="flex justify-between">
              <span>{name}</span>
              <span>{price}</span>
            </p>
          ))}
          <p className="flex justify-between font-bold" style={{ borderTop: '1px dashed #26241f', marginTop: u(6), paddingTop: u(6) }}>
            <span>{item.total[0]}</span>
            <span>{item.total[1]}</span>
          </p>
        </div>
      )
    case 'clipboard':
      return (
        <div className="relative rounded-md bg-[#8a5a32]" style={{ padding: `${u(26)} ${u(12)} ${u(14)}`, boxShadow: PAPER_SHADOW }}>
          <span
            aria-hidden
            className="absolute left-1/2 -translate-x-1/2 rounded-sm"
            style={{ top: u(6), width: u(80), height: u(22), background: 'linear-gradient(#e3e5ea, #9ea3ab)' }}
          />
          <div className="bg-white font-mono text-[#1d1d1f]" style={{ padding: u(10), fontSize: u(13.5) }}>
            <p className="font-bold" style={{ letterSpacing: '0.14em', marginBottom: u(6), borderBottom: '2px solid #1d1d1f', paddingBottom: u(4) }}>
              {item.title}
            </p>
            {item.rows.map(([name, status]) => (
              <p key={name} className="flex justify-between" style={{ lineHeight: 1.7 }}>
                <span>{name}</span>
                <span className={status === 'in the making' ? 'text-[#b3261e]' : 'text-[#555]'}>{status}</span>
              </p>
            ))}
          </div>
        </div>
      )
  }
}

/**
 * The tools and products I use and make, pinned to one board over a made-up city map and tied together
 * with string. Hover anything to pull its strings tight; anything with a book in the library opens it.
 */
export function Pinboard() {
  const reduced = useReducedMotion() ?? false
  const [active, setActive] = useState<string | null>(null)
  const [openName, setOpenName] = useState<string | null>(null)
  const openProject = openName ? (projects.find((p) => p.name === openName) ?? null) : null

  const linked = new Set<string>()
  if (active) {
    for (const [a, b] of PIN_STRINGS) {
      if (a === active) linked.add(b)
      if (b === active) linked.add(a)
    }
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-mono text-xs text-muted">
            <span className="text-accent">$</span> open ~/desk/pinboard
          </p>
          <h3 className="mt-1 text-2xl font-semibold tracking-[-0.01em] text-ink md:text-3xl">The tools I use and make</h3>
        </div>
        <p className="font-mono text-[0.7rem] text-muted">hover to follow the string · click a pin to open its book</p>
      </div>

      {/* Narrow screens scroll the board sideways, like the shelves, so nothing on it shrinks past reading. */}
      <div className="thin-scrollbar w-full overflow-x-auto overflow-y-hidden pb-2">
        <div
          className="relative min-w-[880px] rounded-[10px] p-[1.4%]"
          style={{
            background: 'linear-gradient(135deg, #5b3a22, #3b2414)',
            boxShadow: '0 30px 60px -30px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
        >
          <div
            className="relative w-full overflow-hidden rounded-[4px]"
            style={{ aspectRatio: `${BOARD_W} / ${BOARD_H}`, containerType: 'inline-size', background: '#a87b4f' } as CSSProperties}
            onMouseLeave={() => setActive(null)}
          >
            <BoardMap />

            {PIN_ITEMS.map((item, i) => {
              const dimmed = active !== null && active !== item.id && !linked.has(item.id)
              const common = {
                onMouseEnter: () => setActive(item.id),
                onFocus: () => setActive(item.id),
                onBlur: () => setActive(null),
                className: `absolute block text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d7261e] ${
                  item.project ? 'cursor-pointer' : 'cursor-default'
                }`,
                style: {
                  left: `${(item.x / BOARD_W) * 100}%`,
                  top: `${(item.y / BOARD_H) * 100}%`,
                  width: `${(item.w / BOARD_W) * 100}%`,
                  transformOrigin: '50% 0',
                  zIndex: active === item.id ? 30 : 10 + i,
                },
                initial: reduced ? { rotate: item.rot } : { y: -14, rotate: item.rot - 4 },
                whileInView: { y: 0, rotate: item.rot },
                animate: { scale: active === item.id ? 1.04 : 1, opacity: dimmed ? 0.55 : 1 },
                viewport: viewportOnce,
                transition: reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 240, damping: 22, delay: active ? 0 : i * 0.04 },
              }
              return item.project ? (
                <motion.button
                  key={item.id}
                  type="button"
                  aria-label={`Open ${item.project} in the library`}
                  onClick={() => setOpenName(item.project ?? null)}
                  {...common}
                >
                  <ItemBody item={item} />
                </motion.button>
              ) : (
                <motion.div key={item.id} aria-hidden {...common}>
                  <ItemBody item={item} />
                </motion.div>
              )
            })}

            {/* String and pins ride above the paper, as they would on a real board. */}
            <svg
              aria-hidden
              viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
              className="pointer-events-none absolute inset-0 z-40 h-full w-full"
            >
              {PIN_STRINGS.map(([a, b]) => {
                const on = active !== null && (a === active || b === active)
                return (
                  <motion.path
                    key={`${a}-${b}`}
                    d={stringPath(BY_ID[a], BY_ID[b])}
                    fill="none"
                    stroke={on ? '#ff2d20' : '#c0201a'}
                    strokeWidth={on ? 3 : 2}
                    strokeLinecap="round"
                    style={{ filter: 'drop-shadow(0 3px 2px rgba(0,0,0,0.35))' }}
                    initial={reduced ? false : { pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    animate={{ opacity: active === null || on ? 0.95 : 0.25 }}
                    viewport={viewportOnce}
                    transition={reduced ? { duration: 0 } : { duration: 1.1, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  />
                )
              })}
              {PIN_ITEMS.map((item) => {
                const p = pinPoint(item)
                return (
                  <g key={item.id}>
                    <ellipse cx={p.x + 3} cy={p.y + 6} rx={8} ry={4} fill="rgba(0,0,0,0.35)" />
                    <circle cx={p.x} cy={p.y} r={8} fill={PIN_FILL[item.pin]} />
                    <circle cx={p.x - 2.5} cy={p.y - 2.5} r={2.6} fill="rgba(255,255,255,0.65)" />
                  </g>
                )
              })}
            </svg>

            {/* Warm lamp light from above and a darker edge, like a board in a lit room. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-50"
              style={{
                background:
                  'radial-gradient(70% 60% at 50% 30%, rgba(255,196,120,0.14), transparent 70%), radial-gradient(120% 100% at 50% 50%, transparent 60%, rgba(20,10,4,0.45) 100%)',
              }}
            />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {openProject && <OpenBook key={openProject.name} project={openProject} fromShelf={false} onClose={() => setOpenName(null)} />}
      </AnimatePresence>
    </div>
  )
}
