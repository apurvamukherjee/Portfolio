import type { ReactNode } from 'react'
import { floorBelow, floorOf } from './floors'
import { jumpToSection } from '../../lib/sectionTransition'
import { useRoom } from './useRoom'
import './story.css'

interface RoomProps {
  id: string
  className?: string
  /** The room itself, behind everything: walls, windows, lamps. Decorative. */
  scene?: ReactNode
  labelledBy?: string
  /** Leaves the sign's own heading out when the room has a heading of its own. */
  plainSign?: boolean
  children: ReactNode
}

/** One floor of the building: its walls, the sign over the door, what is in it, and the way down. */
export function Room({ id, className = '', scene, labelledBy, plainSign, children }: RoomProps) {
  const ref = useRoom<HTMLElement>()
  return (
    <section ref={ref} id={id} data-room={id} aria-labelledby={labelledBy ?? `${id}-sign`} className={`rm ${className}`}>
      <div aria-hidden className="rm-scene">
        {scene}
      </div>
      <div className="rm-in">
        <Sign id={id} plain={plainSign} />
        {children}
        <CaseNote from={id} />
      </div>
    </section>
  )
}

/** The enamel plate each floor hangs by the red string: its number, the menu's name for it, and the room. */
function Sign({ id, plain }: { id: string; plain?: boolean }) {
  const floor = floorOf(id)
  const Name = plain ? 'p' : 'h2'
  return (
    <header className="sg">
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="sg-strings">
        <path d="M50 -8L7 100M50 -8L93 100" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="sg-plate">
        <span aria-hidden className="sg-no">
          {floor.no}
        </span>
        <div className="sg-words">
          <Name id={`${id}-sign`} className="sg-name">
            <span className="sg-tag">{`</${floor.tag}>`}</span> <span className="sg-room">{floor.room}</span>
          </Name>
          {floor.kicker && <p className="sg-kicker">{floor.kicker}</p>}
        </div>
        <span aria-hidden className="sg-chip is-a" />
        <span aria-hidden className="sg-chip is-b" />
      </div>
    </header>
  )
}

/** The last line of the notes for this floor, pinned by the hole the string leaves through. */
function CaseNote({ from }: { from: string }) {
  const { note } = floorOf(from)
  const below = floorBelow(from)
  if (!note || !below) return null
  return (
    <div className="cn">
      <a
        href={`#${below.id}`}
        className="cn-card"
        data-cursor="go down"
        onClick={(e) => {
          if (jumpToSection(below.id)) e.preventDefault()
        }}
      >
        <span aria-hidden className="cn-pin" />
        <span className="cn-text">{note}</span>
        <span className="cn-next">
          {below.no === 'B' ? 'basement' : below.no === 'G' ? 'ground floor' : `floor ${below.no}`}: {below.room.toLowerCase()}
          <svg aria-hidden viewBox="0 0 16 22" className="cn-arrow">
            <path d="M8 1C5 6 11 10 8 20M2.500 14.500L8 20.500L13.500 14" />
          </svg>
        </span>
      </a>
      <span aria-hidden className="cn-string" />
    </div>
  )
}
