import { audio, noise } from '../../lib/sound'
import { fetchEngine, IDLE, POP_S, POPS } from '../sections/street/engineSound'
import engineNotes from './engineNotes.mp3'
import { IDLE_RPM, LIMIT_RPM, TOP_SPEED, type RideState } from './ride'

/**
 * The same superbike as on the street, ridden: four steady notes were made out of that recording (see
 * street/engineSound.ts for whose it is), each from the moments it passed that many revs. All of them
 * play at once, bent to the engine's speed, and only the nearest two are heard.
 */
const NOTES = [
  { from: 0.3, to: 1.98, rpm: 3000 },
  { from: 2.58, to: 4.27696, rpm: 4950 },
  { from: 4.87696, to: 6.57109, rpm: 7650 },
  { from: 7.17109, to: 8.87109, rpm: 12000 },
]
const LEVEL = 0.88
/** Seconds a change takes, so that nothing clicks. */
const SOFT = 0.035
/** Not every frame needs a new order. */
const EVERY_S = 0.03

let notes: Promise<AudioBuffer | null> | null = null
/** Unpacked ahead of time. An AudioContext may only be made in a press; this one never plays. */
export function fetchNotes() {
  notes ??= fetch(engineNotes)
    .then((file) => file.arrayBuffer())
    .then((bytes) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes))
    .catch(() => {
      notes = null
      return null
    })
  return notes
}

export interface RideSound {
  /** Every frame: the engine, the wind and the rain are wherever he is. */
  follow: (s: RideState) => void
  /** A bang out of the pipe. */
  bang: (power: number) => void
  /** Everything but the last bang goes quiet while nobody is looking, and comes back. */
  hush: (quiet: boolean) => void
  stop: () => void
}

const silent: RideSound = { follow() {}, bang() {}, hush() {}, stop() {} }

/** Call it in a press, or a phone will not let it be heard. */
export function startRideSound(): RideSound {
  const a = audio()
  if (!a) return silent
  const { ctx: c } = a
  const bus = c.createGain()
  bus.gain.setValueAtTime(0, c.currentTime)
  bus.gain.linearRampToValueAtTime(LEVEL, c.currentTime + 0.5)
  bus.connect(a.out)
  const pipe = c.createBiquadFilter()
  pipe.type = 'lowpass'
  pipe.frequency.value = 5000
  const engine = c.createGain()
  engine.gain.value = 0.6
  // The microphone sat by the tank and heard mostly the hum of it: less of that, more of the rasp.
  const hum = c.createBiquadFilter()
  hum.type = 'peaking'
  hum.frequency.value = 260
  hum.Q.value = 0.7
  hum.gain.value = -7
  const rasp = c.createBiquadFilter()
  rasp.type = 'highshelf'
  rasp.frequency.value = 900
  rasp.gain.value = 6
  pipe.connect(hum).connect(rasp).connect(engine).connect(bus)

  // The air: wind that grows with the speed, and rain that is always there
  const air = (type: BiquadFilterType, hz: number, q: number, brown: boolean) => {
    const src = c.createBufferSource()
    src.buffer = noise(c, 3, brown)
    src.loop = true
    const f = c.createBiquadFilter()
    f.type = type
    f.frequency.value = hz
    f.Q.value = q
    const g = c.createGain()
    g.gain.value = 0
    src.connect(f).connect(g).connect(bus)
    src.start()
    return { src, f, g }
  }
  const wind = air('bandpass', 500, 0.4, true)
  const rain = air('highpass', 4200, 0.3, false)
  rain.g.gain.value = 0.012

  interface Voice {
    src: AudioBufferSourceNode
    g: GainNode
    rpm: number
  }
  const voices: Voice[] = []
  let street: AudioBuffer | null = null
  let over = false
  const voice = (buffer: AudioBuffer, from: number, to: number, rpm: number, level: number) => {
    const src = c.createBufferSource()
    src.buffer = buffer
    src.loop = true
    src.loopStart = from
    src.loopEnd = to
    const g = c.createGain()
    g.gain.value = level
    src.connect(g).connect(pipe)
    src.start(0, from)
    voices.push({ src, g, rpm })
  }
  void Promise.all([fetchEngine(), fetchNotes()]).then(([idle, held]) => {
    if (over) return
    street = idle
    if (idle) voice(idle, IDLE[0], IDLE[1], IDLE_RPM, 1)
    if (held) for (const n of NOTES) voice(held, n.from, n.to, n.rpm, 0)
    voices.sort((x, y) => x.rpm - y.rpm)
  })

  let last = -1
  let quiet = false
  return {
    follow(s) {
      const now = c.currentTime
      if (over || quiet || now - last < EVERY_S) return
      last = now
      // No hand and no road is ever quite even.
      const drift = s.standing ? 1 : 1 + 0.012 * Math.sin(s.time * 0.9) + 0.009 * Math.sin(s.time * 2.3 + 1)
      const rpm = Math.max(IDLE_RPM, Math.min(LIMIT_RPM, s.rpm * drift))
      voices.forEach((v, i) => {
        const below = voices[i - 1]?.rpm
        const above = voices[i + 1]?.rpm
        // Between two notes one gives way to the other, as loud together as either alone.
        let share = 1
        if (rpm < v.rpm && below) share = Math.max(0, Math.log(rpm / below) / Math.log(v.rpm / below))
        if (rpm > v.rpm && above) share = Math.max(0, 1 - Math.log(rpm / v.rpm) / Math.log(above / v.rpm))
        v.g.gain.setTargetAtTime(Math.sin((share * Math.PI) / 2), now, SOFT)
        v.src.playbackRate.setTargetAtTime(Math.max(0.5, Math.min(2, rpm / v.rpm)), now, SOFT)
      })
      const revs = (rpm - IDLE_RPM) / (LIMIT_RPM - IDLE_RPM)
      // Holding a speed takes half the breath of gaining it.
      const load = s.gas * (0.42 + 0.58 * Math.min(1, Math.max(0, s.pull * 1.8)))
      engine.gain.setTargetAtTime(0.4 + 0.42 * load + 0.1 * revs - (s.photographed ? 0.3 : 0), now, load > 0.6 ? 0.05 : 0.22)
      // A shut throttle closes the pipe as well.
      pipe.frequency.setTargetAtTime(900 + 2600 * revs + 8500 * load, now, load > 0.6 ? 0.05 : 0.22)
      const speed = s.v / TOP_SPEED
      wind.g.gain.setTargetAtTime(0.4 * speed ** 2, now, 0.12)
      wind.f.frequency.setTargetAtTime(320 + 700 * speed, now, 0.12)
    },
    bang(power) {
      if (over || quiet || !street || c.state !== 'running') return
      const src = c.createBufferSource()
      src.buffer = street
      src.playbackRate.value = 0.88 + Math.random() * 0.26
      const g = c.createGain()
      g.gain.value = power
      src.connect(g).connect(bus)
      src.start(0, POPS[Math.floor(Math.random() * POPS.length)], POP_S)
    },
    hush(next) {
      quiet = next
      bus.gain.setTargetAtTime(next ? 0 : LEVEL, c.currentTime, 0.08)
    },
    stop() {
      if (over) return
      over = true
      const now = c.currentTime
      bus.gain.cancelScheduledValues(now)
      bus.gain.setTargetAtTime(0, now, 0.16)
      for (const { src } of [...voices, wind, rain]) src.stop(now + 1)
      window.setTimeout(() => bus.disconnect(), 1100)
    },
  }
}
