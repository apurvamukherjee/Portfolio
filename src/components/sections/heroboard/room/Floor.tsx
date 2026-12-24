import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { mumble, playTape, tick } from '../case/sound'
import { ClockArt, LockboxArt, MugArt, PhoneArt, RecorderArt } from './Props'

/** The tape recorder: rain, a slow bass and some far-off bells, made up as it plays. */
export function Recorder({ playing, onToggle, onScreen }: { playing: boolean; onToggle: () => void; onScreen: boolean }) {
  // The tape stops while nobody is in the room to hear it.
  const [away, setAway] = useState(false)
  useEffect(() => {
    const look = () => setAway(document.hidden)
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [])
  useEffect(() => {
    if (!playing || away || !onScreen) return
    return playTape()
  }, [playing, away, onScreen])
  return (
    <button
      type="button"
      className={`hb-thing hb-recorder ${playing ? 'is-playing' : ''}`}
      aria-pressed={playing}
      aria-label={playing ? 'Stop the tape' : 'Play the tape: rain and a slow bass'}
      onClick={() => {
        tick(1400, 0.35)
        onToggle()
      }}
    >
      <RecorderArt />
    </button>
  )
}

/** A clock that tells the time where I am. CSS turns the hands; this only sets it once. */
export function Clock() {
  const [set] = useState(() => {
    const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' })
      .format(new Date())
      .split(':')
      .map(Number)
    const seconds = h * 3600 + m * 60 + s
    return {
      label: `It is ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} in Kolkata`,
      style: {
        '--hour': `${-(seconds % 43200)}s`,
        '--minute': `${-(seconds % 3600)}s`,
        '--second': `${-(seconds % 60)}s`,
        '--hour-at': `${(seconds % 43200) / 120}deg`,
        '--minute-at': `${(seconds % 3600) / 10}deg`,
      } as CSSProperties,
    }
  })
  return (
    <div role="img" aria-label={set.label} title={set.label} className="hb-thing hb-clock" style={set.style}>
      <ClockArt />
    </div>
  )
}

export function Mug() {
  return (
    <div aria-hidden className="hb-thing hb-mug">
      <span className="hb-steam" />
      <span className="hb-steam is-second" />
      <MugArt />
    </div>
  )
}

const CALLS = [
  "don't say my name. take the purple torch off its hook, then look at the board again.",
  'four questions, four wheels. everything you need is pinned up in front of you.',
  'count the photos on each string. and keep an eye on the one with his back to you.',
]
const CLOSED_CALLS = ['so you opened it. nobody is going to believe you.', "number 25 won't build itself. you know where to find him."]

/** The phone. It rings once a visit if nobody touches anything; whoever is on the line has a hint. */
export function Phone({ ringing, onAnswer, closed }: { ringing: boolean; onAnswer: () => void; closed: boolean }) {
  const [call, setCall] = useState<string | null>(null)
  const calls = useRef(0)
  useEffect(() => {
    if (!call) return
    const id = window.setTimeout(() => setCall(null), 8000)
    return () => window.clearTimeout(id)
  }, [call])
  const press = () => {
    tick(700, 0.35)
    if (call) {
      setCall(null)
      return
    }
    const lines = closed ? CLOSED_CALLS : CALLS
    setCall(lines[calls.current++ % lines.length])
    mumble(1.7)
    onAnswer()
  }
  return (
    <div className={`hb-thing hb-phone ${ringing ? 'is-ringing' : ''} ${call ? 'is-off-hook' : ''}`}>
      <button
        type="button"
        className="block w-full"
        aria-label={call ? 'Hang up the phone' : ringing ? 'Answer the phone, it is ringing' : 'Pick up the phone'}
        onClick={press}
      >
        <PhoneArt />
      </button>
      {ringing && (
        <span aria-hidden className="hb-ring">
          <b>R</b>
          <b>R</b>
          <b>R</b>
          <b>I</b>
          <b>N</b>
          <b>G</b>
        </span>
      )}
      <p role="status" className={call ? 'hb-call' : 'sr-only'}>
        {call ? (
          <>
            <span>unknown caller</span>
            {call}
          </>
        ) : ringing ? (
          'The phone in the corner is ringing.'
        ) : (
          ''
        )}
      </p>
    </div>
  )
}

/** The evidence box on the floor. Pressing it brings it up close. */
export function BoxOnFloor({ open, onLook }: { open: boolean; onLook: () => void }) {
  return (
    <button
      type="button"
      data-box
      className="hb-thing hb-box"
      aria-label={open ? 'Look in the open evidence box' : 'Look at the locked evidence box'}
      onClick={onLook}
    >
      <LockboxArt open={open} />
      {!open && (
        <span aria-hidden className="hb-box-digits">
          <i>0</i>
          <i>0</i>
          <i>0</i>
          <i>0</i>
        </span>
      )}
    </button>
  )
}
