import { useState } from 'react'
import { leadershipEvents } from '../../data/leadership'
import { Room } from '../story/Room'
import { Bike } from './street/Bike'
import { PosterArt, Steps, StreetLamp } from './street/StreetArt'
import './street/street.css'

/** Ground floor: out on the street. Four posters on the wall, the bike, and the steps to the darkroom. */
export function Leadership() {
  const [dark, setDark] = useState(false)

  return (
    <Room id="leadership">
      <ul className="st-wall">
        {leadershipEvents.map(({ title, rolePill, seal, org, description }) => (
          <li key={title} className="po">
            <PosterArt seal={seal} />
            <span aria-hidden className="po-seal">
              {seal}
            </span>
            <div className="po-words">
              <p className="po-role">{rolePill}</p>
              <h3>{title}</h3>
              <p className="po-org">{org}</p>
              <p>{description}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="st-kerb" data-dark={dark || undefined}>
        <span aria-hidden className="st-lamp">
          <StreetLamp />
        </span>
        <span aria-hidden className="st-pool" />
        <div className="st-ride">
          <span aria-hidden className="st-beam" />
          <button
            type="button"
            className="st-bike"
            aria-label="My black Honda CBR250R. Switch the headlight"
            aria-pressed={!dark}
            data-cursor={dark ? 'start it' : 'lights off'}
            onClick={() => setDark((d) => !d)}
          >
            <Bike />
          </button>
        </div>
        <a href="#contact" className="st-steps" aria-label="Down the steps to the darkroom">
          <Steps />
        </a>
        <span aria-hidden className="st-rain" />
      </div>
    </Room>
  )
}
