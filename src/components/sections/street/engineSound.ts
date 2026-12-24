import { audio, noise } from '../../../lib/sound'

/** How long the starter turns it over before it catches. */
export const CRANK_S = 0.78
/** Half the usual rate: nothing up there in an exhaust note, and half the work to make. */
const RATE = 22050
/** Warm, a 250 single fires about eleven times a second. */
const BEAT = RATE / 11.2
const BEATS = 20

/**
 * Two seconds of idle, worked out a sample at a time: one thump for every second turn of
 * the crank, no two quite alike, and the tail of the last one runs into the first so it can go round.
 */
function idle(c: BaseAudioContext) {
  const thump = new Float32Array(Math.round(RATE * 0.16))
  for (let i = 0; i < thump.length; i++) {
    const t = i / RATE
    const wave = (hz: number, level: number, fade: number) => Math.sin(2 * Math.PI * hz * t) * level * Math.exp(-fade * t)
    thump[i] = wave(62, 0.95, 17) + wave(124, 0.75, 24) + wave(243, 0.5, 36) + wave(431, 0.44, 58) + wave(790, 0.24, 90)
  }
  const gust = Float32Array.from(thump, (_, i) => 1.2 * Math.exp((-30 * i) / RATE))
  const length = Math.round(BEAT * BEATS)
  const d = new Float32Array(length)
  for (let b = 0; b < BEATS; b++) {
    const at = Math.round((b + (Math.random() - 0.5) * 0.07) * BEAT)
    const level = 0.84 + Math.random() * 0.32
    let puff = 0
    for (let i = 0; i < thump.length; i++) {
      puff += (Math.random() * 2 - 1 - puff) * 0.32
      d[(at + i + length) % length] += (thump[i] + puff * gust[i]) * level
    }
    // The valves and the chain, between the thumps
    for (const k of [0.3, 0.56, 0.8]) {
      const tap = Math.round(at + k * BEAT)
      for (let i = 0; i < 90; i++) d[(tap + i + length) % length] += (Math.random() * 2 - 1) * 0.1 * Math.exp(-i / 18)
    }
  }
  const buffer = c.createBuffer(1, length, RATE)
  const into = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) into[i] = Math.tanh(d[i] * 1.5) * 0.8
  return buffer
}

export interface Engine {
  /** One pop out of the pipe, now. `power` is 1 for an ordinary one. */
  crack: (power: number) => void
  stop: () => void
}

const SILENT: Engine = { crack() {}, stop() {} }

/** The starter whirrs, it catches, races while it is cold and settles as it warms. */
export function startEngine(): Engine {
  const a = audio()
  if (!a) return SILENT
  const { ctx: c } = a
  const t = c.currentTime
  const lit = t + CRANK_S

  const bus = c.createGain()
  bus.gain.value = 0.62
  bus.connect(a.out)
  // Everything that turns goes through here, so switching off is one fade and one slowing down.
  const turning = c.createGain()
  turning.gain.value = 0.42
  turning.connect(bus)
  // The wall across the street
  const echo = c.createDelay(0.3)
  echo.delayTime.value = 0.115
  const dull = c.createBiquadFilter()
  dull.type = 'lowpass'
  dull.frequency.value = 1500
  const back = c.createGain()
  back.gain.value = 0.26
  echo.connect(dull).connect(back).connect(bus)
  back.connect(echo)

  // The starter motor, labouring over each compression
  const motor = c.createOscillator()
  motor.type = 'sawtooth'
  const teeth = c.createBiquadFilter()
  teeth.type = 'bandpass'
  teeth.frequency.value = 900
  teeth.Q.value = 0.8
  const load = c.createGain()
  load.gain.setValueAtTime(0, t)
  for (let k = 0; k < 5; k++) {
    const s = t + 0.02 + k * 0.15
    motor.frequency.setValueAtTime(232 - k * 3, s)
    motor.frequency.linearRampToValueAtTime(168, s + 0.09)
    load.gain.linearRampToValueAtTime(0.25, s + 0.03)
    load.gain.linearRampToValueAtTime(0.75, s + 0.09)
    load.gain.linearRampToValueAtTime(0.15, s + 0.145)
  }
  load.gain.linearRampToValueAtTime(0, lit + 0.06)
  motor.connect(teeth).connect(load).connect(turning)
  motor.start(t)
  motor.stop(lit + 0.1)

  // The engine itself: one loop, played faster while it is cold. It is worked out while the starter is
  // still turning, so the press doesn't have to wait for it.
  let over = false
  let turnedOff = (_at: number) => {}
  const making = window.setTimeout(() => {
    const run = c.createBufferSource()
    run.buffer = idle(c)
    run.loop = true
    const speed = run.playbackRate
    speed.setValueAtTime(0.7, lit)
    speed.linearRampToValueAtTime(2.1, lit + 0.32)
    speed.linearRampToValueAtTime(1.5, lit + 1.1)
    speed.linearRampToValueAtTime(1.34, lit + 5)
    speed.linearRampToValueAtTime(1, lit + 24)
    const hunt = c.createOscillator()
    hunt.frequency.value = 0.43
    const sway = c.createGain()
    sway.gain.value = 0.035
    hunt.connect(sway).connect(speed)
    const drag = c.createConstantSource()
    drag.offset.value = 0
    drag.connect(speed)
    const pipe = c.createBiquadFilter()
    pipe.type = 'lowpass'
    pipe.frequency.setValueAtTime(3200, lit)
    pipe.frequency.linearRampToValueAtTime(1900, lit + 2)
    const level = c.createGain()
    level.gain.value = 0
    level.gain.setValueAtTime(0, lit)
    level.gain.linearRampToValueAtTime(0.75, lit + 0.12)
    level.gain.linearRampToValueAtTime(0.5, lit + 1.4)
    level.gain.linearRampToValueAtTime(0.36, lit + 24)
    run.connect(pipe).connect(level).connect(turning)
    for (const s of [run, hunt, drag]) s.start(lit)
    turnedOff = (at) => {
      drag.offset.setValueAtTime(0, at)
      drag.offset.linearRampToValueAtTime(-0.65, at + 0.6)
      for (const s of [run, hunt, drag]) s.stop(at + 1.2)
    }
  }, 120)

  const burst = noise(c, 0.25)
  const pop = (at: number, power: number, tone: number, fade: number) => {
    const src = c.createBufferSource()
    src.buffer = burst
    const band = c.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = tone
    band.Q.value = 0.6
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(power, at + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, at + fade)
    src.connect(band).connect(g)
    g.connect(bus)
    g.connect(echo)
    src.start(at, Math.random() * 0.05)
    src.stop(at + fade + 0.02)
  }

  return {
    crack(power) {
      // With the sound still held back by the browser, the pops would pile up and all go off at once.
      if (over || c.state !== 'running') return
      const at = c.currentTime
      // The snap of it carries on a phone, the boom on anything with a real speaker.
      pop(at, 1.15 * power, 1700 + Math.random() * 500, 0.11)
      pop(at, 0.6 * power, 640, 0.15)
      const boom = c.createOscillator()
      boom.frequency.setValueAtTime(170, at)
      boom.frequency.exponentialRampToValueAtTime(48, at + 0.12)
      const g = c.createGain()
      g.gain.setValueAtTime(0.36 * power, at)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2)
      boom.connect(g).connect(bus)
      boom.start(at)
      boom.stop(at + 0.22)
      // What is left of it, spitting
      for (let k = 0; k < 3; k++) pop(at + 0.06 + Math.random() * 0.2, 0.3 * power, 3000, 0.03)
    },
    stop() {
      if (over) return
      over = true
      window.clearTimeout(making)
      const now = c.currentTime
      turning.gain.setTargetAtTime(0, now + (now < lit ? 0 : 0.14), 0.11)
      turnedOff(now)
      // Long enough for the last echo
      window.setTimeout(() => bus.disconnect(), 1500)
    },
  }
}
