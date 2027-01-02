import { audio, noise } from '../../../lib/sound'
import { IDLE_RPM, LIMIT_RPM, TOP, type Riding } from './riding'

/**
 * The ride, heard, and nothing in it is a recording: the engine, the tyres, the brakes and the wind are all
 * worked out as he goes. What the engine is made of was measured on a real one (the superbike on the street
 * floor, see street/engineSound.ts): four cylinders firing twice a turn make the note, and how loud each of
 * its overtones is at five speeds makes it that engine and not an organ.
 */

/** How far below the loudest each half turn's overtone lies, in decibels, at so many revs. */
const ENGINE = [
  { rpm: 1525, orders: [36, 36, 6, 24, 16, 20, 14, 16, 21, 0, 22, 24, 10, 23, 16, 10, 7, 26, 17, 6, 23, 20, 10, 19, 20, 13, 16, 25, 21, 18, 27, 25, 22, 24, 24, 24, 25, 26, 24, 24, 27, 27, 23, 24, 25, 23, 19, 26, 24, 24, 28, 21, 21, 23, 28, 25, 22, 27, 23, 24, 25, 23, 22, 23, 24, 23, 25, 24, 23, 24, 28, 28] },
  { rpm: 2991, orders: [44, 33, 30, 2, 16, 12, 18, 0, 21, 12, 17, 4, 21, 20, 30, 14, 27, 29, 28, 33, 31, 30, 31, 18, 26, 31, 32, 17, 27, 26, 31, 24, 32, 32, 35, 25, 35, 36, 29, 35, 32, 32, 33, 27, 33, 37, 37, 30, 31, 32, 38, 33, 37, 37, 37, 36, 37, 44, 39, 38, 43, 40, 40, 38, 38, 43, 41, 42, 40, 40, 48, 37] },
  { rpm: 4866, orders: [44, 45, 38, 0, 15, 21, 30, 9, 19, 27, 36, 19, 30, 34, 34, 24, 31, 34, 38, 28, 34, 39, 40, 33, 38, 38, 41, 39, 37, 41, 42, 35, 41, 44, 46, 48, 45, 46, 48, 46, 46, 46, 52, 44, 51, 50, 54, 54, 50, 52, 53, 53, 53, 52, 48, 51, 53, 53, 50, 52, 54, 52, 55, 54, 54, 48, 55, 53, 54, 55, 51, 55] },
  { rpm: 7536, orders: [45, 29, 24, 0, 16, 15, 27, 18, 33, 32, 30, 18, 26, 24, 37, 27, 38, 36, 37, 33, 33, 31, 39, 36, 43, 41, 43, 40, 40, 38, 41, 42, 44, 43, 45, 47, 47, 46, 47, 48, 49, 49, 51, 50, 49, 50, 48, 48, 48, 50, 49, 52, 51, 53, 54, 54, 53, 54, 54, 54, 54, 55, 52, 54, 55, 56, 56, 57, 57, 57, 58, 59] },
  { rpm: 12028, orders: [26, 14, 25, 0, 30, 25, 30, 12, 31, 23, 30, 18, 31, 28, 30, 14, 32, 29, 31, 18, 37, 31, 36, 26, 35, 37, 37, 27, 42, 38, 40, 30, 43, 41, 42, 30, 41, 40, 42, 33, 44, 42, 47, 39, 46, 46, 49, 40, 49, 49, 48, 41, 48, 49, 51, 43, 49, 51, 51, 45, 52, 52, 55, 50, 56, 54, 55, 49, 57, 55, 56, 48] },
]
/** They all come out as loud as this. */
const EVEN = 0.29
const LEVEL = 0.5
/** Seconds a change takes, so that nothing clicks; and not every frame needs a new order. */
const SOFT = 0.03
const EVERY_S = 0.024

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** The same dice every time, so that the engine is the same one tomorrow. */
function dice(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

/** Takes the top off anything too loud, the way a hot pipe does. */
function bent(c: BaseAudioContext, drive: number) {
  const shaper = c.createWaveShaper()
  shaper.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i - 512) / 512) * drive) / Math.tanh(drive))
  shaper.oversample = '2x'
  return shaper
}

export type Heard = Pick<Riding, 'rpm' | 'gas' | 'pull' | 'v' | 'slip' | 'brake' | 'standing' | 'photographed' | 'time' | 'gear'>

/** Everything that runs on its own, made of whatever clock and way out it is given. */
export function makeRideSound(c: BaseAudioContext, out: AudioNode) {
  const from = c.currentTime
  const running: AudioScheduledSourceNode[] = []
  const gain = (level: number, into: AudioNode | AudioParam | null) => {
    const g = c.createGain()
    g.gain.value = level
    if (into instanceof AudioParam) g.connect(into)
    else if (into) g.connect(into)
    return g
  }
  const filter = (type: BiquadFilterType, hz: number, q: number, into: AudioNode, db = 0) => {
    const f = c.createBiquadFilter()
    f.type = type
    f.frequency.value = hz
    f.Q.value = q
    f.gain.value = db
    f.connect(into)
    return f
  }
  const bus = gain(0, out)
  bus.gain.setValueAtTime(0, from)
  bus.gain.linearRampToValueAtTime(LEVEL, from + 0.5)
  const [white, brown] = [noise(c, 2.7), noise(c, 3.1, true)]
  const hiss = (buffer: AudioBuffer, into: AudioNode, rate = 1) => {
    const src = c.createBufferSource()
    src.buffer = buffer
    src.loop = true
    src.playbackRate.value = rate
    src.connect(into)
    src.start(from, Math.random() * 2)
    running.push(src)
    return src
  }
  const tone = (shape: OscillatorType | PeriodicWave, hz: number, into: AudioNode) => {
    const o = c.createOscillator()
    if (shape instanceof Object) o.setPeriodicWave(shape)
    else o.type = shape
    o.frequency.value = hz
    o.connect(into)
    o.start(from)
    running.push(o)
    return o
  }

  // ── The engine ──
  // pipe: how open it is. rasp and hum: the box it stands in.
  const engine = gain(0.5, bus)
  const rasp = filter('highshelf', 1100, 0.7, engine, 4)
  const hum = filter('peaking', 240, 0.7, rasp, -4)
  const pipe = filter('lowpass', 2000, 0.6, hum)
  const hot = bent(c, 1.9)
  hot.connect(pipe)
  // No two turns are quite alike: a slow wander, and a quick one that makes it rough.
  const wander = gain(9, null)
  const rough = gain(13, null)
  hiss(brown, wander, 0.02)
  hiss(white, filter('lowpass', 70, 0.5, rough), 0.5)
  const roll = dice(4211)
  const voices = ENGINE.map(({ rpm, orders }, n) => {
    const real = new Float32Array(orders.length + 1), imag = new Float32Array(orders.length + 1)
    let all = 0
    orders.forEach((below, i) => {
      const a = 10 ** (-below / 20), turn = (roll() - 0.5) * 2.2
      real[i + 1] = a * Math.sin(turn)
      imag[i + 1] = a * Math.cos(turn)
      all += (a * a) / 2
    })
    const g = gain(n ? 0 : 1, hot)
    const o = tone(c.createPeriodicWave(real, imag, { disableNormalization: true }), rpm / 120, gain(EVEN / Math.sqrt(all), g))
    wander.connect(o.detune)
    rough.connect(o.detune)
    return { o, g, rpm }
  })
  // The air it takes in and throws out, in time with the cylinders
  const gasp = gain(0, pipe)
  const beat = gain(0, filter('bandpass', 1500, 0.5, gasp))
  hiss(white, beat)
  const firing = tone('sawtooth', 50, gain(0.5, beat.gain))

  // ── Rubber: one that slides sings, one that spins growls ──
  const tyre = gain(0, bus)
  const body = filter('bandpass', 1150, 0.9, filter('lowpass', 4200, 0.5, tyre))
  const edge = bent(c, 3.2)
  edge.connect(body)
  const shiver = gain(38, null)
  hiss(white, filter('lowpass', 46, 0.7, shiver), 0.6)
  const song = [1, 1.335, 1.94].map((k, i) => {
    const o = tone('sawtooth', 820 * k, gain([0.34, 0.24, 0.13][i], edge))
    shiver.connect(o.frequency)
    return { o, k }
  })
  const scrub = gain(0, filter('bandpass', 1250, 0.7, filter('lowpass', 3800, 0.5, bus)))
  hiss(white, scrub)

  // ── The brakes: pads on steel, and the squeal just before he stands ──
  const pads = gain(0, filter('bandpass', 2300, 2.2, bus))
  hiss(white, pads, 0.9)
  const squeal = gain(0, bus)
  const cry = [2280, 2292, 3420].map((hz, i) => tone('sine', hz, gain([0.5, 0.45, 0.18][i], squeal)))

  // ── What goes past his ears ──
  const windAt = filter('bandpass', 420, 0.45, bus)
  const wind = gain(0, windAt)
  const gust = gain(0, wind.gain)
  hiss(brown, wind)
  hiss(brown, gust, 0.045)
  const wet = gain(0, filter('highpass', 2600, 0.3, bus))
  hiss(white, wet)

  let last = -1
  const to = (p: AudioParam, v: number, soft = SOFT) => p.setTargetAtTime(v, c.currentTime, soft)

  /** One bang: a knock in the chest, and a crack on top of it. */
  const bang = (power: number, at: number) => {
    const g = gain(0, bus)
    g.gain.setValueAtTime(power, at)
    g.gain.exponentialRampToValueAtTime(0.0008, at + 0.19)
    const knock = c.createOscillator()
    knock.frequency.setValueAtTime(150 + Math.random() * 40, at)
    knock.frequency.exponentialRampToValueAtTime(52, at + 0.1)
    const hard = bent(c, 4)
    hard.connect(g)
    knock.connect(gain(0.9, hard))
    const crack = c.createBufferSource()
    crack.buffer = white
    crack.playbackRate.value = 0.5 + Math.random() * 0.4
    const snap = gain(0, hard)
    snap.gain.setValueAtTime(1.3, at)
    snap.gain.exponentialRampToValueAtTime(0.01, at + 0.055)
    crack.connect(filter('bandpass', 700 + Math.random() * 500, 0.5, snap))
    knock.start(at)
    crack.start(at, Math.random() * 2)
    knock.stop(at + 0.22)
    crack.stop(at + 0.22)
  }

  return {
    bus,
    follow(s: Readonly<Heard>) {
      const now = c.currentTime
      if (now - last < EVERY_S) return
      last = now
      const rpm = clamp(s.rpm, IDLE_RPM * 0.9, LIMIT_RPM * 1.03)
      const revs = clamp((rpm - IDLE_RPM) / (LIMIT_RPM - IDLE_RPM))
      voices.forEach((v, i) => {
        const below = voices[i - 1]?.rpm, above = voices[i + 1]?.rpm
        // Between two speeds that were measured one gives way to the other, as loud together as either alone.
        let share = 1
        if (rpm < v.rpm && below) share = clamp(Math.log(rpm / below) / Math.log(v.rpm / below))
        if (rpm > v.rpm && above) share = clamp(1 - Math.log(rpm / v.rpm) / Math.log(above / v.rpm))
        to(v.g.gain, Math.sin((share * Math.PI) / 2))
        to(v.o.frequency, rpm / 120)
      })
      to(firing.frequency, rpm / 30)
      // Holding a speed takes less breath than gaining it; a shut throttle closes the pipe as well.
      const load = s.gas * (0.5 + 0.5 * clamp(s.pull / 5))
      const quick = load > 0.55 ? 0.04 : 0.16
      to(engine.gain, (0.34 + 0.34 * load + 0.1 * revs) * (s.photographed ? Math.max(0.12, 1 - s.v / 70) : 1), quick)
      to(pipe.frequency, 1500 + 1900 * revs + 5600 * load, quick)
      to(gasp.gain, 0.11 + 0.42 * load * (0.35 + 0.65 * revs), quick)
      to(rough.gain, 34 - 16 * revs)

      const fast = s.v / TOP
      const slides = clamp(-s.slip * 1.15) * clamp(s.v / 9), spins = clamp(s.slip) * clamp(0.4 + s.v / 12)
      const pitch = (slides >= spins ? 0.74 + 0.36 * clamp(s.v / 34) : 0.58 + 0.14 * clamp(s.v / 12)) * (1 + 0.03 * Math.sin(s.time * 17))
      for (const { o, k } of song) to(o.frequency, 860 * k * pitch, 0.05)
      to(body.frequency, 1150 * (0.75 + pitch * 0.35), 0.05)
      to(tyre.gain, 0.5 * slides ** 1.4 + 0.2 * spins ** 1.6, 0.045)
      to(scrub.gain, 0.42 * slides + 0.26 * spins, 0.05)

      const rubs = s.slip < -0.9 ? 0 : clamp(s.brake)
      to(pads.gain, 0.12 * rubs * clamp(s.v / 8) * (0.7 + 0.3 * Math.sin(s.time * Math.min(70, s.v * 3.3))), 0.03)
      const nearlyThere = rubs * clamp(s.v / 1.4) * clamp((8.5 - s.v) / 5)
      to(squeal.gain, 0.05 * nearlyThere ** 1.5, 0.06)
      cry.forEach((o, i) => to(o.frequency, [2280, 2292, 3420][i] * (1 + 0.02 * clamp(s.v / 8)), 0.05))

      to(wind.gain, 1.5 * fast * fast, 0.12)
      to(gust.gain, 1.6 * fast * fast, 0.12)
      to(windAt.frequency, 260 + 780 * fast, 0.12)
      to(wet.gain, 0.008 + 0.045 * fast * (1 - 0.6 * slides), 0.1)
    },
    /** Out of the pipe: one, or a few that trip over each other. */
    pop(power: number, count = 1) {
      let at = c.currentTime + 0.004
      for (let i = 0; i < count; i++) {
        bang(power * (1 - i * 0.16) * (0.75 + Math.random() * 0.4), at)
        at += 0.055 + Math.random() * 0.12
      }
    },
    /** A gear goes in without the clutch: for a moment nothing burns. */
    cut() {
      const now = c.currentTime
      gasp.gain.cancelScheduledValues(now)
      hum.gain.cancelScheduledValues(now)
      hum.gain.setTargetAtTime(-15, now, 0.008)
      hum.gain.setTargetAtTime(-4, now + 0.07, 0.02)
    },
    hush(quiet: boolean) {
      to(bus.gain, quiet ? 0 : LEVEL, 0.08)
    },
    stop(soon = 0.16) {
      const now = c.currentTime
      bus.gain.cancelScheduledValues(now)
      bus.gain.setTargetAtTime(0, now, soon)
      for (const src of running) src.stop(now + soon * 6)
    },
  }
}
export type RideSound = ReturnType<typeof makeRideSound>

/** Call it in a press, or a phone will not let it be heard. Null where there is no sound at all. */
export function startRideSound(): (RideSound & { end: (soon?: number) => void }) | null {
  const a = audio()
  if (!a) return null
  const sound = makeRideSound(a.ctx, a.out)
  let over = false
  return {
    ...sound,
    pop: (power, count) => void (a.ctx.state === 'running' && !over && sound.pop(power, count)),
    end(soon = 0.16) {
      if (over) return
      over = true
      sound.stop(soon)
      window.setTimeout(() => sound.bus.disconnect(), soon * 7000)
    },
  }
}
