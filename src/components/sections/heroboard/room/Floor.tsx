import { useEffect, useRef, useState } from 'react'
import { toggleSound } from '../../../../lib/foley'
import { useMuted } from '../../../../lib/sound'
import { mumble, playTape, tick } from '../case/sound'
import { ClockArt, LockboxArt, MugArt, PhoneArt, RadioArt, RecorderArt } from './Props'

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

const KOLKATA = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' })

/** A clock that tells the time where I am. It ticks once a second, and only while it can be seen. */
export function Clock({ onScreen }: { onScreen: boolean }) {
  const clock = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!onScreen) return
    const set = () => {
      const el = clock.current
      if (!el) return
      const [h, m, s] = KOLKATA.format(new Date()).split(':').map(Number)
      el.style.setProperty('--hour', `${(h % 12) * 30 + m / 2}deg`)
      el.style.setProperty('--minute', `${m * 6}deg`)
      el.style.setProperty('--second', `${s * 6}deg`)
      const time = `It is ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} in Kolkata`
      if (el.title !== time) {
        el.title = time
        el.setAttribute('aria-label', time)
      }
    }
    set()
    const id = window.setInterval(set, 1000)
    return () => window.clearInterval(id)
  }, [onScreen])
  return (
    <div ref={clock} role="img" aria-label="A clock on Kolkata time" className="hb-thing hb-clock">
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

/** The site's sound, on or off. The speaker in the header is the same switch, for the other floors. */
export function RadioSet() {
  const muted = useMuted()
  return (
    <button
      type="button"
      className="hb-thing hb-radio snd-switch"
      data-muted={muted || undefined}
      aria-label={muted ? 'Radio. Turn the sound on' : 'Radio. Turn the sound off'}
      data-cursor={muted ? 'sound on' : 'sound off'}
      onClick={toggleSound}
    >
      <RadioArt on={!muted} />
    </button>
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
