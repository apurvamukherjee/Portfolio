import { useState } from 'react'
import { useScrollSpy } from '../../hooks/useScrollSpy'
import { jumpToSection } from '../../lib/sectionTransition'
import { FLOORS, floorOf } from './floors'
import { LiftCab } from './LiftCab'

const IDS = FLOORS.map((f) => f.id)

/**
 * The lift, on screens with room for it: it hangs from the red string and rides down beside you with
 * me in it. Sticky, so the browser moves it, not a script. The buttons go to every floor.
 */
export function Lift() {
  // The very top of the page counts as a floor too, so the dial does not stay at the bottom after a jump up.
  const active = useScrollSpy(IDS, -1)
  // Between two floors nothing is active, and the dial stays on the floor it just left.
  const [last, setLast] = useState('projects')
  if (active && active !== last) setLast(active)
  const here = floorOf(last)
  return (
    <div className="lf">
      <div className="lf-car">
        <span aria-hidden className="lf-cable" />
        <LiftCab floor={here.no} empty={here.id === 'contact'} />
        <nav aria-label="Lift: floors" className="lf-panel">
          {FLOORS.map((f) => (
            <a
              key={f.id}
              href={`#${f.id}`}
              aria-label={`${f.room} (${f.tag})`}
              title={`${f.room} · ${f.tag}`}
              aria-current={f.id === here.id ? 'location' : undefined}
              className="lf-btn"
              onClick={(e) => {
                if (jumpToSection(f.id)) e.preventDefault()
              }}
            >
              {f.no}
            </a>
          ))}
        </nav>
      </div>
    </div>
  )
}
