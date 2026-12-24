import { useState, type CSSProperties } from 'react'
import type { Project } from '../../../data/projects'
import { CoverFace } from './CoverFace'
import { Foil } from './Foil'
import { bindingOf, bookSize, callNumber, clothOf, COVER_TURN, COVER_W, SPINE_SHOWN, SPINE_TURN } from './geometry'

const TURN = 'transform 520ms cubic-bezier(0.32, 0.72, 0, 1), margin 520ms cubic-bezier(0.32, 0.72, 0, 1)'

interface BookProps {
  project: Project
  /** Cover turned out toward the reader. Exactly one book per board is. */
  open: boolean
  /** Filtered out by the tech filter: stays on the shelf, pushed back. */
  dimmed: boolean
  reduced: boolean
  onActivate: () => void
  onOpen: () => void
}

/**
 * One book. Closed it shows its spine; pulled, the spine swings away and the front board turns
 * out with a screenshot, the name and a one-line blurb, so a project can be read without opening
 * anything. A click on the cover opens the full spread.
 */
export function Book({ project, open, dimmed, reduced, onActivate, onOpen }: BookProps) {
  // Covers load their screenshot the first time they turn out, not all of them up front.
  const [seen, setSeen] = useState(open)
  if (open && !seen) setSeen(true)

  const { width } = bookSize(project.name)
  const [shelfMark, number] = callNumber(project)
  const turn = reduced ? undefined : TURN

  const spineStyle: CSSProperties = {
    width,
    transformOrigin: 'right center',
    transform: `rotateY(${open ? -SPINE_TURN : 0}deg)`,
    // Pulls the turned spine's empty left half out of the row so neighbours close the gap.
    marginLeft: open ? -Math.round(width * (1 - SPINE_SHOWN)) : 0,
    transition: turn,
  }
  const coverStyle: CSSProperties = {
    width: COVER_W,
    fontSize: '1rem',
    transformOrigin: 'left center',
    transform: `rotateY(${open ? COVER_TURN : 89}deg)`,
    transition: turn,
  }

  return (
    <button
      type="button"
      // OpenBook measures the slot from these, and flies the book out of it and back.
      data-spine-w={width}
      onClick={open ? onOpen : onActivate}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onActivate()}
      // Keyboard focus only: a tap also focuses on Android, which would open the cover and the spread in one touch.
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && onActivate()}
      aria-label={open ? `Open ${project.name}` : `Show the cover of ${project.name}`}
      data-cursor={open ? 'open' : undefined}
      style={{ perspective: 1100 }}
      className={`group absolute inset-0 flex touch-manipulation text-left transition-[opacity,filter] duration-300 [-webkit-tap-highlight-color:transparent] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffd27a] focus-visible:outline-offset-4 ${
        dimmed ? 'opacity-35 saturate-0' : ''
      }`}
    >
      <span style={spineStyle} data-binding={bindingOf(project.name)} className="bk-spine">
        <span aria-hidden className={`bk-cloth ${clothOf(project.name).className}`} />
        <span aria-hidden className="bk-build" />
        <Foil name={project.name} className="bk-foil" />
        <span className="bk-title">{project.name}</span>
        {project.spineLogo && <img src={project.spineLogo} alt="" loading="lazy" decoding="async" className="bk-logo" />}
        <span aria-hidden className="bk-call">
          {shelfMark}
          <b>{number}</b>
        </span>
        <span aria-hidden className="bk-light" />
        {/* The turned spine faces away from the lamp. */}
        <span aria-hidden className={`bk-away ${open ? 'is-away' : ''}`} />
      </span>

      <span
        style={coverStyle}
        aria-hidden={!open}
        className="bk-cover"
      >
        <CoverFace project={project} picture={seen} />
      </span>
    </button>
  )
}
