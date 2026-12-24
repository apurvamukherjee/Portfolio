import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { BOARD_ITEMS, BOARD_STRINGS, HB_H, HB_W, type BoardItem } from '../../../../data/heroBoard'
import { ItemBody, Lens } from '../BoardPaper'
import { CityMap } from '../CityMap'
import { BY_ID, stringPath } from '../geometry'
import { u } from '../paper'
import { Microprint } from './HiddenInk'
import { tick } from './sound'

/** How much bigger things look through the glass. */
const POWER = 2.5
/** The glass's radius on the board while it is in your hand, in board units. */
const GLASS = 104
/** From the middle of the glass to the hand on its handle. */
const HAND_AT = { x: 152, y: 152 }

/** The whole board again, larger, for the glass to show a piece of. Pictures only. */
function BoardCopy({ squashed }: { squashed: number }) {
  return (
    <div className="absolute inset-0" style={{ containerType: 'inline-size' }}>
      <CityMap />
      {BOARD_ITEMS.map((item, i) => (
        <div
          key={item.id}
          className="absolute"
          style={{
            left: `${(item.x / HB_W) * 100}%`,
            top: `${(item.y / HB_H) * 100}%`,
            width: `${(item.w / HB_W) * 100}%`,
            transform: `rotate(${item.rot}deg)`,
            transformOrigin: '50% 0',
            zIndex: item.kind === 'poster' ? 25 : item.kind === 'clipping' ? 8 : 10 + (i % 10),
          }}
        >
          <ItemBody item={item} squashed={squashed} copy />
        </div>
      ))}
      <Microprint />
      <svg viewBox={`0 0 ${HB_W} ${HB_H}`} className="absolute inset-0 z-40 h-full w-full">
        <g fill="none" stroke="#c8211a" strokeWidth="2">
          {BOARD_STRINGS.map(([a, b]) => (
            <path key={`${a}-${b}`} d={stringPath(BY_ID[a], BY_ID[b])} />
          ))}
        </g>
      </svg>
    </div>
  )
}

interface MagnifierProps {
  item: BoardItem
  board: RefObject<HTMLDivElement | null>
  squashed: number
  shown: boolean
}

/**
 * The magnifying glass lying on the board, and it works. Press to pick it up (or drag it); it comes
 * with the pointer and what's under the glass really is larger, down to print nobody could read
 * otherwise. Press again, or Escape, to put it down. The arrow keys move it.
 */
export function Magnifier({ item, board, squashed, shown }: MagnifierProps) {
  // The second board is only built when someone reaches for the glass.
  const [near, setNear] = useState(false)
  const [held, setHeld] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<HTMLDivElement>(null)
  const spot = useRef({ x: item.x + item.w * 0.38, y: item.y + item.w * 0.38 })
  const button = useRef<HTMLButtonElement>(null)

  const place = (x: number, y: number) => {
    const p = { x: Math.max(0, Math.min(HB_W, x)), y: Math.max(0, Math.min(HB_H, y)) }
    spot.current = p
    root.current?.style.setProperty('translate', `${u(p.x)} ${u(p.y)}`)
    view.current?.style.setProperty('translate', `${u(GLASS - p.x * POWER)} ${u(GLASS - p.y * POWER)}`)
  }
  useEffect(() => place(spot.current.x, spot.current.y))

  useEffect(() => {
    if (!held) return
    const host = board.current
    if (!host) return
    const downAt = performance.now()
    let moved = 0
    const follow = (e: PointerEvent) => {
      const box = host.getBoundingClientRect()
      const k = HB_W / box.width
      moved += Math.abs(e.movementX) + Math.abs(e.movementY)
      place((e.clientX - box.left) * k - HAND_AT.x, (e.clientY - box.top) * k - HAND_AT.y)
    }
    // A short press leaves it in your hand; a drag puts it down where it ends.
    const up = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && moved < 8 && performance.now() - downAt < 350) return
      setHeld(false)
    }
    const again = () => {
      if (performance.now() - downAt > 350) setHeld(false)
    }
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setHeld(false)
    }
    window.addEventListener('pointermove', follow)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('pointerdown', again, true)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('pointerdown', again, true)
      window.removeEventListener('keydown', key)
    }
  }, [held, board])

  const pickUp = (e: ReactPointerEvent) => {
    if (held) return
    setNear(true)
    setHeld(true)
    tick(1800, 0.08)
    // The page must not start scrolling under a finger that has the glass.
    if (e.pointerType !== 'mouse') (e.target as Element).releasePointerCapture?.(e.pointerId)
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setNear(true)
      setHeld((v) => !v)
      return
    }
    const by = { ArrowLeft: [-34, 0], ArrowRight: [34, 0], ArrowUp: [0, -34], ArrowDown: [0, 34] }[e.key]
    if (!by || !held) return
    e.preventDefault()
    place(spot.current.x + by[0], spot.current.y + by[1])
  }

  return (
    <div ref={root} className={`hb-glass-tool ${held ? 'is-held' : ''}`} style={{ opacity: shown ? 1 : 0 }}>
      <div className="hb-glass-size">
        {near && (
          <div aria-hidden inert className="hb-glass-view" style={{ width: u(GLASS * 2), height: u(GLASS * 2) }}>
            <div ref={view} className="absolute left-0 top-0" style={{ width: u(HB_W * POWER), height: u(HB_H * POWER) }}>
              <BoardCopy squashed={squashed} />
            </div>
          </div>
        )}
        <button
          ref={button}
          type="button"
          className="hb-glass-btn"
          aria-label={held ? 'Put the magnifying glass down' : 'Pick up the magnifying glass'}
          aria-pressed={held}
          onPointerEnter={() => setNear(true)}
          onFocus={() => setNear(true)}
          onPointerDown={pickUp}
          onKeyDown={onKey}
        >
          <Lens />
        </button>
      </div>
    </div>
  )
}
