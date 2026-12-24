import { useState } from 'react'
import type { ExperienceRole } from '../../../data/experience'
import { filterByTech, hasProjects } from '../../../lib/tech'
import { LateShift } from './OfficeArt'

interface DoorProps extends ExperienceRole {
  no: string
}

/** One job, one door: the name on the glass, and what was done there on the paper taped under it. */
export function Door({ no, role, time, status, points, tech }: DoorProps) {
  const now = status === 'Current'
  const [knocked, setKnocked] = useState(false)

  return (
    <article className="of-bay" data-now={now || undefined}>
      <div aria-hidden className="of-frame">
        <span className="of-transom">{no}</span>
        <span className="of-leaf">
          <span className="of-letterbox" />
          <span className="of-kick" />
        </span>
      </div>

      <header className="of-glass">
        {now && <LateShift />}
        <h4>{role}</h4>
        <p>{time}</p>
        <span className="of-slide">
          <span aria-hidden className="of-dot" />
          {status}
        </span>
      </header>

      <div className="of-paper on-paper">
        <ul>
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <div className="of-tech">
          {tech.map((t) =>
            hasProjects(t) ? (
              <button key={t} type="button" data-cursor="built with it" aria-label={`${t}: show projects built with it`} onClick={() => filterByTech(t)}>
                {t}
              </button>
            ) : (
              <span key={t}>{t}</span>
            ),
          )}
        </div>
      </div>

      {now ? (
        <button type="button" className="of-knob" aria-label="Knock on the door" aria-expanded={knocked} data-cursor="knock" onClick={() => setKnocked((k) => !k)} />
      ) : (
        <span aria-hidden className="of-knob" />
      )}
      {now && (
        <p className="of-slip" role="status">
          {knocked && (
            <>
              shipping something. <a href="#contact">leave a note in the basement</a>, I read all of them.
            </>
          )}
        </p>
      )}
    </article>
  )
}
