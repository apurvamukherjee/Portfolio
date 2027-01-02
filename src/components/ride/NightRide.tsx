import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useReducedMotion } from 'framer-motion'
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll'
import { play, toggleSound } from '../../lib/foley'
import { jumpToSection } from '../../lib/sectionTransition'
import { audio, useMuted } from '../../lib/sound'
import { useUi } from '../../lib/ui'
import { BikeInParts } from '../sections/street/Bike'
import { Speaker } from '../shared/SoundToggle'
import { Clock, MapScrap, type Reading } from './Dash'
import { startDrive, type Caught, type Drive, type Options } from './drive'
import { CHAPTERS } from './route'
import './ride.css'

/** How far a finger slides before he changes lane, seen from the side; and until the bars are right over, from behind. */
const SLIDE = 34
const FULL_LOCK = 70
const LEAVE_MS = 340

/** The light everything opens from: the bike's own headlight if it is on the page, or the middle of it. */
function lampSpot() {
  const box = document.querySelector('.st-light')?.getBoundingClientRect()
  const seen = box && box.bottom > 0 && box.top < innerHeight
  return { '--x': `${seen ? box.left + box.width / 2 : innerWidth / 2}px`, '--y': `${seen ? box.top + box.height / 2 : innerHeight * 0.6}px` } as CSSProperties
}

const Icon = ({ children }: { children: ReactNode }) => (
  <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)

/** One key, for those who have them. */
const Key = ({ children }: { children: ReactNode }) => (
  <kbd aria-hidden className="nr-key">
    {children}
  </kbd>
)

/**
 * About a minute through Kolkata at night on my own bike, from the front door to the middle of Howrah
 * Bridge, where a camera is waiting. Hold to ride; let go and he rolls to a stop. Whoever is behind him steers
 * with left and right; where the machine only carries the flat ride, seen from the side, right is the throttle.
 * With motion turned down the same road is a set of still pictures.
 */
export function NightRide({ dusk, onClose }: { dusk: boolean; onClose: () => void }) {
  const still = useReducedMotion() ?? false
  const muted = useMuted()
  const hang = useUi((s) => s.setRidePhoto)
  const [spot] = useState(lampSpot)
  const [swallowed, setSwallowed] = useState(still)
  const [view, setView] = useState<Drive['view'] | null>(null)
  const [plain, setPlain] = useState(false)
  const [closed, setClosed] = useState(false)
  const [progress, setProgress] = useState(0)
  const [chapter, setChapter] = useState(0)
  const [waiting, setWaiting] = useState(true)
  const [lights, setLights] = useState(true)
  const [cruising, setCruising] = useState(false)
  const [caught, setCaught] = useState<Caught | null>(null)
  const [leaving, setLeaving] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const road = useRef<HTMLDivElement>(null)
  const sheets = useRef<HTMLDivElement>(null)
  const clock = useRef<Reading>(null)
  const map = useRef<Reading>(null)
  const drive = useRef<Drive | null>(null)

  // Not a moment before the page is covered: locking it makes the browser paint all of it again.
  useLockBodyScroll(swallowed && !leaving)

  useEffect(() => {
    let over = false
    const options: Options = {
      road: road.current!,
      sheets: [...sheets.current!.querySelectorAll('svg')],
      dusk,
      still,
      onProgress: setProgress,
      onFrame(glance) {
        clock.current?.read(glance)
        map.current?.read(glance)
      },
      onChapter: setChapter,
      onWaiting: setWaiting,
      onCaught(shot) {
        setCaught(shot)
        setCruising(false)
      },
    }
    // The graphics card can walk out half way. Then he starts again, drawn flat.
    const onLost = () => {
      if (over) return
      setView(null)
      setCaught(null)
      setCruising(false)
      setPlain(true)
    }
    void startDrive(options, { plain, onLost }).then(
      (started) => {
        if (over) return started.stop()
        drive.current = started
        setView(started.view)
      },
      () => setClosed(true),
    )
    return () => {
      over = true
      drive.current?.stop()
      drive.current = null
    }
  }, [dusk, still, plain])

  // Once the light has swallowed it, the page behind rests: nothing on it is laid out, painted or moved
  // until he is home, and then it is where it was and has the focus back.
  useEffect(() => {
    if (!swallowed || leaving) return
    const page = document.getElementById('root')
    if (!page) return
    page.style.height = `${page.offsetHeight}px`
    document.documentElement.dataset.riding = ''
    return () => {
      delete document.documentElement.dataset.riding
      page.style.height = ''
    }
  }, [swallowed, leaving])
  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const wide = innerWidth
    root.current!.focus({ preventScroll: true })
    return () => {
      // The tag he left by is gone: it only hangs there while the bike runs.
      const back = before?.matches('.st-go') ? document.querySelector<HTMLElement>('.st-bike') : before
      back?.focus({ preventScroll: true })
      // Turned the phone round on the way? Then everything on the page has moved.
      if (innerWidth !== wide) back?.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  }, [])
  useEffect(() => {
    if (caught) root.current?.querySelector<HTMLElement>('.nr-hang')?.focus({ preventScroll: true })
  }, [caught])

  const leave = (then?: () => void) => {
    if (leaving) return
    setLeaving(true)
    drive.current?.stop()
    window.setTimeout(
      () => {
        onClose()
        if (then) window.setTimeout(then, 60)
      },
      still ? 0 : LEAVE_MS,
    )
  }
  const toDarkroom = () => {
    hang(caught!.photo)
    leave(() => {
      if (!jumpToSection('contact')) document.getElementById('contact')?.scrollIntoView()
    })
  }
  const again = () => {
    setCaught(null)
    setChapter(0)
    drive.current?.again()
    root.current?.focus({ preventScroll: true })
  }
  const switchLights = () => drive.current && setLights(drive.current.switchLights())
  const cruise = (on: boolean) => {
    drive.current?.cruise(on)
    setCruising(on)
  }
  const brake = (on: boolean) => {
    drive.current?.brake(on)
    if (on) setCruising(false)
  }

  const ready = view !== null
  const behind = view === 'behind'
  const riding = ready && !still && !caught && !leaving
  // Both arrows held: the last one pressed has it, and the other takes over when it is let go.
  const turns = useRef<number[]>([])
  const turn = (way: -1 | 1, down: boolean) => {
    turns.current = [...turns.current.filter((t) => t !== way), ...(down ? [way] : [])]
    drive.current?.steer(turns.current.at(-1) ?? 0)
  }
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const down = e.type === 'keydown'
    if (e.key === 'Escape') {
      e.stopPropagation()
      if (down) leave()
      return
    }
    // Tab still walks the buttons, and a button still answers to its own keys.
    const onButton = e.target instanceof HTMLButtonElement
    if (e.key === 'Tab' || e.key === 'Enter' || (onButton && e.key === ' ')) return
    // Whatever else is typed out here is meant for the bike and not for the page.
    e.stopPropagation()
    if (!riding) return
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    const [up, left, downward, right] = [key === 'ArrowUp' || key === 'w', key === 'ArrowLeft' || key === 'a', key === 'ArrowDown' || key === 's', key === 'ArrowRight' || key === 'd']
    if (behind ? up : right || key === ' ') drive.current?.throttle(down)
    else if (behind ? downward : left) brake(down)
    else if (behind && (left || right)) {
      if (!e.repeat) turn(left ? -1 : 1, down)
    } else if (behind && key === ' ') {
      drive.current?.slide(down)
      if (down) setCruising(false)
    } else if (!behind && (up || downward)) {
      if (down && !e.repeat) drive.current?.steer(up ? -1 : 1)
    } else if (!down || e.repeat) return
    else if (key === 'h') drive.current?.horn()
    else if (key === 'l') {
      play('relay')
      switchLights()
    } else if (key === 'm') toggleSound()
    else if (key === 'c') cruise(!cruising)
    else return
    e.preventDefault()
  })
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', listener, true)
    window.addEventListener('keyup', listener, true)
    return () => {
      window.removeEventListener('keydown', listener, true)
      window.removeEventListener('keyup', listener, true)
    }
  }, [])

  // Anywhere on the road is the throttle, and sliding is the bars: across from behind him, up and down from the side.
  const finger = useRef<{ id: number; x: number; y: number } | null>(null)
  const grab = (e: ReactPointerEvent<HTMLElement>) => {
    if (!riding || finger.current || e.button > 0) return
    audio()
    finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
    drive.current?.throttle(true)
  }
  const slide = (e: ReactPointerEvent) => {
    const at = finger.current
    if (at?.id !== e.pointerId) return
    if (behind) {
      const way = (e.clientX - at.x) / FULL_LOCK
      drive.current?.steer(Math.max(-1, Math.min(1, way)))
      // The middle comes along, so that turning back is never a long way.
      if (Math.abs(way) > 1) at.x = e.clientX - Math.sign(way) * FULL_LOCK
      return
    }
    if (Math.abs(e.clientY - at.y) < SLIDE) return
    drive.current?.steer(e.clientY < at.y ? -1 : 1)
    at.y = e.clientY
  }
  const release = (e: ReactPointerEvent) => {
    if (finger.current?.id !== e.pointerId) return
    finger.current = null
    drive.current?.throttle(false)
    if (behind) drive.current?.steer(0)
  }

  const { time, place, note } = CHAPTERS[chapter]
  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="A night ride through Kolkata"
      tabIndex={-1}
      className="nr"
      style={spot}
      data-ready={ready || undefined}
      data-leaving={leaving || undefined}
      data-caught={caught ? '' : undefined}
      onContextMenu={(e) => e.preventDefault()}
      onAnimationEnd={(e) => e.animationName === 'nr-open' && setSwallowed(true)}
    >
      <div ref={sheets} hidden>
        <BikeInParts />
      </div>
      <div
        ref={road}
        className="nr-road"
        onPointerDown={grab}
        onPointerMove={slide}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      />
      <span aria-hidden className="nr-edge" />
      <span aria-hidden className="nr-flare" />

      {!ready && (
        <p role="status" className="nr-wait">
          {closed ? 'The road is closed tonight.' : 'Kicking the stand up…'}
          {!closed && <span aria-hidden style={{ scale: `${progress} 1` }} />}
        </p>
      )}

      <div className="nr-top">
        <button type="button" className="nr-tag" onClick={() => leave()}>
          back to the street
          <Key>esc</Key>
        </button>
        {ready && (
          <div className="nr-tools">
            {!still && (
              <button type="button" className="nr-tool nr-horn" aria-label="Horn" title="Horn (H)" onClick={() => drive.current?.horn()}>
                <Icon>
                  <path d="M3 14.500c0-2 1.500-3 3.500-3H9l8-5.500v14L9 15.500" />
                  <path d="M6.500 11.500a3 3 0 1 0 0 6H9v-6" />
                  <path d="M20 10v6" />
                </Icon>
              </button>
            )}
            <button type="button" className="nr-tool nr-light" aria-label="Headlight" title="Headlight (L)" aria-pressed={lights} onClick={switchLights}>
              <Icon>
                <path d="M13 6c5 0 8 2.500 8 6s-3 6-8 6c-1.500-3.500-1.500-8.500 0-12Z" />
                <path d="M3 7.500l5.500 1M3 12h5M3 16.500l5.500-1" />
              </Icon>
            </button>
            <button type="button" className="nr-tool snd-switch" aria-label={muted ? 'Turn the sound on' : 'Turn the sound off'} title="Sound (M)" onClick={toggleSound}>
              <Speaker muted={muted} />
            </button>
          </div>
        )}
      </div>

      {ready && !caught && (
        <div className="nr-slip-spot" aria-live="polite">
          <p key={chapter} className="nr-slip" data-stays={still || undefined}>
            <span className="nr-slip-time">
              {time} <b>{place}</b>
            </span>
            <span className="nr-slip-note">{note}</span>
          </p>
        </div>
      )}

      {ready && !still && (
        <div className="nr-dash">
          <MapScrap ref={map} />
          <div className="nr-hands">
            <p className="nr-hint" data-shown={(waiting && riding) || undefined}>
              <span className="nr-if-keys">
                {behind ? (
                  <>
                    hold <Key>↑</Key> or the mouse to ride, <Key>←</Key> <Key>→</Key> steer, <Key>↓</Key> brake, <Key>space</Key> slide
                  </>
                ) : (
                  <>
                    hold <Key>→</Key> or the mouse to ride, <Key>↑</Key> <Key>↓</Key> change lane, <Key>H</Key> horn
                  </>
                )}
              </span>
              <span className="nr-if-touch">hold anywhere to ride, slide {behind ? 'left or right to steer' : 'up or down to change lane'}</span>
            </p>
            <div className="nr-pedals">
              <button
                type="button"
                className="nr-brake nr-if-touch"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  brake(true)
                }}
                onPointerUp={() => brake(false)}
                onPointerCancel={() => brake(false)}
                onLostPointerCapture={() => brake(false)}
              >
                brake
              </button>
              <button type="button" className="nr-cruise" aria-pressed={cruising} onClick={() => cruise(!cruising)}>
                {cruising ? 'he has it' : 'let him ride'}
                <Key>C</Key>
              </button>
            </div>
          </div>
          <Clock ref={clock} />
        </div>
      )}
      {ready && still && !caught && (
        <div className="nr-stops">
          <button type="button" className="nr-tag" onClick={() => drive.current?.visit(chapter + 1)}>
            {chapter < CHAPTERS.length - 1 ? `next: ${CHAPTERS[chapter + 1].place}` : 'take the photo'}
          </button>
        </div>
      )}

      {caught && (
        <div className="nr-caught">
          <span aria-hidden className="nr-flash" />
          <figure className="nr-shot">
            <img src={caught.photo} width="720" height="560" alt="Me on my black bike, half way over Howrah Bridge at night, caught by a camera" />
            <figcaption>
              <span>Got him. Howrah Bridge, 2:41 AM.</span>
              {!still && (
                <small>
                  {caught.kmh} km/h at most, {caught.seconds} seconds
                </small>
              )}
            </figcaption>
          </figure>
          <div className="nr-after">
            <button type="button" className="nr-tag nr-hang" onClick={toDarkroom}>
              hang it in the darkroom
            </button>
            <button type="button" className="nr-tag" onClick={again}>
              ride again
            </button>
            <button type="button" className="nr-tag" onClick={() => leave()}>
              back to the street
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}
