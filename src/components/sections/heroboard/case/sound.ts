/**
 * Every sound in the room, made on the spot with Web Audio: no files. Nothing here plays by itself.
 * Each function is called from a press, and the tape only runs between its own two presses.
 */

let ctx: AudioContext | null = null
let out: GainNode | null = null

function audio(): { ctx: AudioContext; out: GainNode } | null {
  try {
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createGain()
      out.gain.value = 0.7
      const soft = ctx.createDynamicsCompressor()
      out.connect(soft).connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return { ctx, out: out! }
  } catch {
    return null
  }
}

/** D minor pentatonic, low to high. Long strings take the low notes. */
const SCALE = [73.42, 87.31, 98, 110, 130.81, 146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392, 440, 523.25, 587.33]
const plucks = new Map<number, AudioBuffer>()

/** One plucked string (Karplus and Strong's trick: a burst of noise going round a short, leaky loop). */
function pluckBuffer(c: AudioContext, note: number) {
  const made = plucks.get(note)
  if (made) return made
  const rate = c.sampleRate
  const loop = Math.round(rate / SCALE[note])
  const buffer = c.createBuffer(1, Math.round(rate * 1.5), rate)
  const d = buffer.getChannelData(0)
  let smooth = 0
  for (let i = 0; i < loop; i++) {
    smooth = smooth * 0.35 + (Math.random() * 2 - 1) * 0.65
    d[i] = smooth
  }
  const leak = 0.5 * (0.9995 - 1.1 / SCALE[note] ** 1.1)
  for (let i = loop; i < d.length; i++) d[i] = (d[i - loop] + d[i - loop + 1]) * leak
  for (let i = 0; i < d.length; i++) d[i] *= 1 - i / d.length
  plucks.set(note, buffer)
  return buffer
}

/** `length` in board units picks the note, `x` (0 to 1) where it comes from. */
export function pluck(length: number, x: number, strength = 1) {
  const a = audio()
  if (!a) return
  const note = Math.max(0, Math.min(SCALE.length - 1, Math.round(SCALE.length * (1 - length / 900))))
  const src = a.ctx.createBufferSource()
  src.buffer = pluckBuffer(a.ctx, note)
  const gain = a.ctx.createGain()
  gain.gain.value = 0.16 + 0.34 * strength
  const pan = a.ctx.createStereoPanner()
  pan.pan.value = (x * 2 - 1) * 0.7
  src.connect(gain).connect(pan).connect(a.out)
  src.start()
}

function noise(c: AudioContext, seconds: number, brown = false) {
  const buffer = c.createBuffer(1, Math.round(c.sampleRate * seconds), c.sampleRate)
  const d = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    d[i] = brown ? last * 3.5 : white
  }
  return buffer
}

/** A small mechanical click: number wheels, the torch switch, tape keys. */
export function tick(pitch = 2600, level = 0.2) {
  const a = audio()
  if (!a) return
  const src = a.ctx.createBufferSource()
  src.buffer = noise(a.ctx, 0.03)
  const band = a.ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = pitch
  band.Q.value = 2
  const g = a.ctx.createGain()
  const t = a.ctx.currentTime
  g.gain.setValueAtTime(level, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.03)
  src.connect(band).connect(g).connect(a.out)
  src.start()
}

/** The lock giving way, then a low thud. */
export function unlock() {
  const a = audio()
  if (!a) return
  tick(900, 0.5)
  window.setTimeout(() => tick(1500, 0.4), 90)
  const t = a.ctx.currentTime + 0.16
  const o = a.ctx.createOscillator()
  o.frequency.setValueAtTime(110, t)
  o.frequency.exponentialRampToValueAtTime(38, t + 0.4)
  const g = a.ctx.createGain()
  g.gain.setValueAtTime(0.0001, a.ctx.currentTime)
  g.gain.setValueAtTime(0.6, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.6)
  o.connect(g).connect(a.out)
  o.start()
  o.stop(t + 0.7)
}

/** A run of plucks up the scale, for the pins coming out. */
export function cascade(count: number, overMs: number) {
  for (let i = 0; i < count; i++) window.setTimeout(() => pluck(820 - (i / count) * 760, (i * 0.37) % 1, 0.5), (overMs * i) / count)
}

/** A voice down a bad line: no words, only the shape of someone talking. */
export function mumble(seconds: number) {
  const a = audio()
  if (!a) return
  const { ctx: c } = a
  const t = c.currentTime
  const o = c.createOscillator()
  o.type = 'sawtooth'
  o.frequency.value = 96
  const mouth = c.createBiquadFilter()
  mouth.type = 'bandpass'
  mouth.Q.value = 5
  const line = c.createBiquadFilter()
  line.type = 'highpass'
  line.frequency.value = 320
  const g = c.createGain()
  g.gain.value = 0
  for (let s = 0; s < seconds;) {
    const len = 0.09 + Math.random() * 0.13
    const vowel = [420, 640, 860, 1150][Math.floor(Math.random() * 4)]
    mouth.frequency.linearRampToValueAtTime(vowel, t + s + len * 0.5)
    o.frequency.linearRampToValueAtTime(84 + Math.random() * 34, t + s + len)
    g.gain.linearRampToValueAtTime(0.32, t + s + len * 0.35)
    g.gain.linearRampToValueAtTime(0.03, t + s + len)
    s += len + (Math.random() < 0.18 ? 0.2 : 0.015)
  }
  g.gain.linearRampToValueAtTime(0, t + seconds + 0.05)
  o.connect(mouth).connect(line).connect(g).connect(a.out)
  o.start()
  o.stop(t + seconds + 0.1)
}

/**
 * The tape: rain on the window, hiss, a slow walking bass and a few far-off bells, all in D minor.
 * The tune is picked as it goes, so it never comes round the same way twice. Returns the stop key.
 */
export function playTape(): () => void {
  const a = audio()
  if (!a) return () => {}
  const { ctx: c } = a
  const bus = c.createGain()
  bus.gain.value = 0
  bus.gain.linearRampToValueAtTime(0.85, c.currentTime + 1.4)
  bus.connect(a.out)

  const bed = (brown: boolean, type: BiquadFilterType, freq: number, level: number) => {
    const src = c.createBufferSource()
    src.buffer = noise(c, 5, brown)
    src.loop = true
    const f = c.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    const g = c.createGain()
    g.gain.value = level
    src.connect(f).connect(g).connect(bus)
    src.start()
    return src
  }
  const beds = [bed(true, 'lowpass', 700, 0.5), bed(false, 'highpass', 5200, 0.012), bed(false, 'bandpass', 1900, 0.02)]

  const voice = (freq: number, at: number, len: number, level: number, type: OscillatorType, cut: number) => {
    const o = c.createOscillator()
    o.type = type
    o.frequency.value = freq
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = cut
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(level, at + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    o.connect(f).connect(g).connect(bus)
    o.start(at)
    o.stop(at + len + 0.05)
  }

  const beat = 60 / 64
  const walk = [0, 2, 3, 4, 3, 2, 1, 2]
  let step = 0
  let bell = 9
  let next = c.currentTime + 0.5
  const timer = window.setInterval(() => {
    // Notes are booked a little ahead, so a busy page can't make them stumble.
    while (next < c.currentTime + 0.4) {
      voice(SCALE[walk[step % 8]], next, beat * 0.92, 0.3, 'triangle', 420)
      if (step % 2 === 1) voice(5200, next, 0.05, 0.012, 'square', 9000)
      if (Math.random() < 0.42) {
        bell = Math.max(8, Math.min(15, bell + Math.round(Math.random() * 4 - 2)))
        const at = next + (Math.random() < 0.4 ? beat / 2 : 0)
        voice(SCALE[bell], at, 2.6, 0.07, 'sine', 3000)
        voice(SCALE[bell] * 4, at, 0.5, 0.012, 'sine', 6000)
      }
      step++
      next += beat
    }
  }, 120)

  return () => {
    window.clearInterval(timer)
    const t = c.currentTime
    bus.gain.cancelScheduledValues(t)
    bus.gain.setValueAtTime(bus.gain.value, t)
    bus.gain.linearRampToValueAtTime(0, t + 0.35)
    window.setTimeout(() => {
      beds.forEach((b) => b.stop())
      bus.disconnect()
    }, 450)
  }
}
