import { useEffect, useRef, useState } from 'react'
import { leadershipEvents } from '../../data/leadership'
import { Room } from '../story/Room'
import { audio } from '../../lib/sound'
import { useUi } from '../../lib/ui'
import { loadRide } from '../ride/loadRide'
import { Bike } from './street/Bike'
import { KeyOnNail, PosterArt, Steps, StreetLamp } from './street/StreetArt'
import { Fire, Puff } from './street/Fire'
import { fetchEngine } from './street/engineSound'
import { warmUp } from './street/warmUp'
import './street/street.css'

const PUFFS = Array.from({ length: 10 }, (_, i) => i)

/** My bike. A press starts it, another stops it; the headlight has a switch of its own. */
function Ride({ dark, onLight }: { dark: boolean; onLight: () => void }) {
  const [running, setRunning] = useState(false)
  const ride = useRef<HTMLDivElement>(null)
  const key = useRef<(() => void) | null>(null)

  const press = () => {
    if (running) key.current?.()
    // Started here and not in an effect: a phone only lets sound begin inside the press itself.
    key.current = running ? null : warmUp(ride.current!)
    // Whoever starts it may well want to ride it.
    if (!running) void loadRide()
    setRunning(!running)
  }
  const go = () => {
    audio()
    key.current?.()
    key.current = null
    // It is put away once the ride covers it (see the observer above): not a moment to paint it again.
    useUi.getState().setOverlay('ride')
  }
  // It does not run where nobody can see it, and never starts again by itself.
  useEffect(() => {
    if (!running) return
    const stop = () => {
      key.current?.()
      key.current = null
      setRunning(false)
    }
    const away = () => document.hidden && stop()
    const seen = new IntersectionObserver(([entry]) => !entry.isIntersecting && stop())
    seen.observe(ride.current!)
    document.addEventListener('visibilitychange', away)
    return () => {
      seen.disconnect()
      document.removeEventListener('visibilitychange', away)
    }
  }, [running])
  useEffect(() => () => key.current?.(), [])
  // Its sound is a recording: fetched when the bike is a screen or so away, or at the latest under the pointer.
  useEffect(() => {
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        void fetchEngine()
      },
      { rootMargin: '100% 0px' },
    )
    near.observe(ride.current!)
    return () => near.disconnect()
  }, [])

  return (
    <div ref={ride} className="st-ride" data-running={running || undefined}>
      <span aria-hidden className="st-beam" />
      <span aria-hidden data-lit className="st-flash" />
      <button
        type="button"
        className="st-bike"
        aria-label={running ? 'Stop my bike' : 'Start my bike, a black Honda CBR250R'}
        data-cursor={running ? 'stop it' : 'start it'}
        onPointerEnter={() => void fetchEngine()}
        onClick={press}
      >
        <Bike />
        <span aria-hidden className="st-key">
          <KeyOnNail />
          <span className="st-key-tag">{running ? 'stop it' : 'start it'}</span>
        </span>
      </button>
      {running && (
        <button type="button" className="st-go" data-cursor="ride" onClick={go}>
          take it for a ride
        </button>
      )}
      <Fire />
      <span aria-hidden className="st-smoke">
        {PUFFS.map((i) => (
          <span key={i} className="st-puff">
            <Puff kind={i} />
          </span>
        ))}
      </span>
      <button
        type="button"
        className="st-light"
        aria-label="Headlight"
        aria-pressed={!dark}
        data-cursor={dark ? 'lights on' : 'lights off'}
        onClick={onLight}
      />
    </div>
  )
}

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
        <Ride dark={dark} onLight={() => setDark((d) => !d)} />
        <a href="#contact" className="st-steps" aria-label="Down the steps to the darkroom">
          <Steps />
        </a>
        <span aria-hidden className="st-rain" />
      </div>
    </Room>
  )
}
