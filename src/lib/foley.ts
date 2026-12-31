import { audio, isMuted, noise, setMuted } from './sound'

/**
 * The small sounds of the building: what each thing you can press is made of. Every one is a few
 * grains written down as numbers, so a new one is a line, and no two presses come out quite alike.
 */

/** Noise through a band: paper, wood, scrapes, clicks. `to` is where the band slides while it lasts. */
interface Rub {
  at?: number
  long: number
  hz: number
  to?: number
  q?: number
  level: number
  /** How long it swells before it falls. 0 is a knock. */
  swell?: number
}
/** A ringing body: metal, glass, a bell, the thud of a door. */
interface Ring {
  at?: number
  long: number
  note: number
  to?: number
  level: number
  shape?: OscillatorType
}
type Grain = Rub | Ring

const rub = (at: number, long: number, hz: number, level: number, more: Partial<Rub> = {}): Rub => ({ at, long, hz, level, ...more })
const ring = (at: number, long: number, note: number, level: number, more: Partial<Ring> = {}): Ring => ({ at, long, note, level, ...more })
const repeat = (n: number, every: number, make: (at: number, i: number) => Grain[]) => Array.from({ length: n }, (_, i) => make(i * every, i)).flat()

const CLICK = [rub(0, 0.012, 3400, 0.5, { q: 1.5 }), ring(0, 0.03, 420, 0.14)]
const BELL = (at: number, note: number, level: number) => [
  ring(at, 1.1, note, level),
  ring(at, 0.7, note * 2.76, level * 0.45),
  ring(at, 0.35, note * 5.4, level * 0.2),
  rub(at, 0.008, 5200, level * 1.2),
]

export const SOUNDS = {
  // Anywhere
  tap: CLICK,
  /** The light switch by the door, and its bulb */
  light: [rub(0, 0.014, 2300, 0.75, { q: 1.2 }), ring(0, 0.05, 150, 0.4), rub(0.045, 0.01, 3800, 0.4), ring(0.05, 0.22, 3950, 0.05)],
  /** The lift: a relay, then its bell */
  lift: [rub(0, 0.02, 1500, 0.55), ring(0, 0.07, 95, 0.35), ...BELL(0.07, 1180, 0.16)],
  /** The set finds a station */
  tuneIn: [rub(0, 0.014, 2300, 0.6), ring(0, 0.04, 170, 0.35), rub(0.05, 0.34, 900, 0.3, { to: 3400, swell: 0.18, q: 5 }), ring(0.16, 0.26, 1900, 0.03, { to: 620 }), ring(0.42, 0.16, 660, 0.12), ring(0.42, 0.16, 990, 0.06)],
  key: [rub(0, 0.014, 2700, 0.55, { q: 1.1 }), ring(0, 0.03, 210, 0.3), rub(0.07, 0.01, 3600, 0.22)],
  // The board
  paper: [rub(0, 0.09, 3200, 0.3, { to: 5600, swell: 0.02 }), rub(0.06, 0.06, 4600, 0.22, { swell: 0.01 })],
  pin: [rub(0, 0.01, 1900, 0.6), ring(0, 0.045, 240, 0.35, { to: 140 }), rub(0.06, 0.13, 2600, 0.26, { to: 5200, swell: 0.05 })],
  camera: [rub(0, 0.012, 3000, 0.7), rub(0.035, 0.03, 1400, 0.5), ring(0.03, 0.05, 130, 0.3), rub(0.085, 0.012, 2600, 0.45), ring(0.1, 0.55, 3200, 0.025, { to: 7400 })],
  cloth: [rub(0, 0.16, 700, 0.6, { to: 1500, swell: 0.05, q: 0.6 }), rub(0.12, 0.14, 1300, 0.35, { to: 600, swell: 0.04, q: 0.6 })],
  tapOnShoulder: [ring(0, 0.08, 120, 0.7, { to: 70 }), rub(0, 0.05, 480, 0.4), ring(0.15, 0.08, 128, 0.6, { to: 74 }), rub(0.15, 0.05, 520, 0.35)],
  pencil: [rub(0, 0.1, 2400, 0.36, { to: 3300, swell: 0.02, q: 2.5 }), rub(0.16, 0.1, 3100, 0.34, { to: 2200, swell: 0.02, q: 2.5 })],
  squash: [rub(0, 0.05, 620, 0.9, { to: 240, q: 0.7 }), ring(0, 0.09, 170, 0.5, { to: 60 }), rub(0.03, 0.07, 1500, 0.22, { to: 500 })],
  wings: repeat(9, 0.042, (at, i) => [rub(at, 0.028, 900 + i * 60, 0.34 - i * 0.025, { swell: 0.008, q: 0.7 })]),
  strongbox: [ring(0, 0.5, 190, 0.35), ring(0, 0.35, 467, 0.2), ring(0, 0.2, 913, 0.12), rub(0, 0.03, 900, 0.6)],
  // The archive
  bookOut: [rub(0, 0.2, 900, 0.5, { to: 2100, swell: 0.12, q: 0.7 }), ring(0.19, 0.06, 150, 0.4, { to: 90 }), rub(0.19, 0.02, 700, 0.4)],
  bookOpen: [ring(0, 0.09, 105, 0.5, { to: 70 }), rub(0, 0.05, 520, 0.4), ...repeat(4, 0.075, (at, i) => [rub(at + 0.08, 0.1, 2300 + i * 350, 0.26 - i * 0.035, { to: 4600, swell: 0.045 })])],
  bookShut: [rub(0, 0.09, 3000, 0.22, { to: 1500, swell: 0.06 }), ring(0.09, 0.13, 98, 0.85, { to: 52 }), rub(0.09, 0.04, 600, 0.6)],
  drawer: [rub(0, 0.26, 420, 0.55, { to: 760, swell: 0.1, q: 0.9 }), rub(0.02, 0.22, 1900, 0.1, { swell: 0.1 }), ring(0.25, 0.08, 120, 0.6, { to: 76 }), rub(0.25, 0.03, 900, 0.4)],
  film: [...repeat(5, 0.032, (at) => [rub(at, 0.01, 3000, 0.3, { q: 2 })]), ring(0.17, 0.05, 160, 0.4), rub(0.17, 0.02, 1300, 0.5)],
  slide: [rub(0, 0.02, 1100, 0.55), ring(0, 0.06, 140, 0.4), rub(0.06, 0.07, 1700, 0.25, { swell: 0.03 }), rub(0.13, 0.016, 2100, 0.45)],
  card: [rub(0, 0.035, 2600, 0.42, { to: 4200, swell: 0.008 }), rub(0.045, 0.012, 1600, 0.3)],
  purr: repeat(13, 0.043, (at, i) => [rub(at, 0.035, 260, 0.75 * Math.sin((Math.PI * (i + 1)) / 14), { swell: 0.012, q: 1.2 }), ring(at, 0.03, 74, 0.4 * Math.sin((Math.PI * (i + 1)) / 14))]),
  arcade: [ring(0, 0.07, 523, 0.13, { shape: 'square' }), ring(0.075, 0.14, 784, 0.13, { shape: 'square' })],
  knick: [ring(0, 0.1, 620, 0.35), ring(0, 0.05, 1480, 0.15), rub(0, 0.012, 1700, 0.45)],
  /** The paper lanterns by the graduation picture */
  lanterns: [...BELL(0, 988, 0.13), ...BELL(0.16, 1319, 0.11), ...BELL(0.34, 1760, 0.08)],
  // The interview room
  glass: [ring(0, 0.4, 1720, 0.16), ring(0, 0.26, 3090, 0.09), ring(0, 0.07, 290, 0.35), rub(0, 0.008, 4200, 0.4), ring(0.12, 0.7, 100, 0.12), ring(0.12, 0.7, 200, 0.05)],
  typing: [...repeat(6, 0.055, (at, i) => [rub(at, 0.012, 2400 + ((i * 7) % 5) * 260, 0.42, { q: 1.2 }), ring(at, 0.022, 230 + ((i * 3) % 4) * 22, 0.2)]), rub(0.4, 0.018, 1700, 0.6), ring(0.4, 0.05, 150, 0.4)],
  // His room
  visor: [rub(0, 0.05, 1300, 0.35, { to: 2100, swell: 0.02 }), rub(0.06, 0.014, 2200, 0.75), ring(0.06, 0.06, 330, 0.35, { to: 230 })],
  headphones: [rub(0, 0.012, 1900, 0.5), ring(0, 0.05, 190, 0.3), ring(0.08, 0.16, 110, 0.32, { to: 55 }), rub(0.33, 0.03, 6200, 0.12), ring(0.42, 0.16, 110, 0.3, { to: 55 })],
  // The workshop
  tool: [ring(0, 0.34, 1330, 0.17), ring(0, 0.24, 2210, 0.12), ring(0, 0.16, 3570, 0.08), rub(0, 0.012, 3000, 0.45), rub(0.09, 0.01, 2500, 0.16)],
  crash: [ring(0, 0.35, 82, 0.9, { to: 38 }), rub(0, 0.12, 420, 0.9, { q: 0.5 }), ...repeat(7, 0.06, (at, i) => [ring(at + 0.1, 0.16, 900 + ((i * 577) % 1900), 0.1), rub(at + 0.1, 0.014, 2600, 0.24)])],
  // The office
  typebar: [rub(0, 0.012, 2000, 0.8), ring(0, 0.045, 175, 0.5, { to: 120 }), rub(0.03, 0.01, 3900, 0.25), ring(0, 0.05, 2600, 0.05)],
  knock: repeat(3, 0.17, (at, i) => [ring(at, 0.09, 172 - i * 6, 0.85, { to: 105 }), rub(at, 0.025, 780, 0.6), ring(at, 0.05, 430, 0.22)]),
  stamp: [rub(0, 0.05, 1500, 0.16, { swell: 0.03 }), ring(0.06, 0.13, 112, 0.95, { to: 58 }), rub(0.06, 0.03, 850, 0.7), rub(0.17, 0.05, 2200, 0.14, { swell: 0.02 })],
  // The street
  relay: [rub(0, 0.012, 2500, 0.65), ring(0, 0.035, 260, 0.35), rub(0.028, 0.008, 3300, 0.3)],
  steps: repeat(4, 0.2, (at, i) => [ring(at, 0.08, 104 - i * 7, 0.6 - i * 0.09, { to: 60 }), rub(at, 0.05, 900 - i * 120, 0.4 - i * 0.06, { to: 420 }), rub(at + 0.03, 0.07, 2900, 0.09, { swell: 0.02 })]),
  // The night ride
  horn: [ring(0, 0.3, 415, 0.3, { shape: 'square' }), ring(0, 0.3, 523, 0.26, { shape: 'square' }), rub(0, 0.02, 1800, 0.3)],
  /** Somebody else's, from across the road */
  hornBack: [ring(0, 0.09, 349, 0.16, { shape: 'square' }), ring(0, 0.09, 466, 0.12, { shape: 'square' }), ring(0.15, 0.16, 349, 0.16, { shape: 'square' }), ring(0.15, 0.16, 466, 0.12, { shape: 'square' })],
  tramBell: [...BELL(0, 1568, 0.2), ...BELL(0.24, 1568, 0.2)],
  /** One steel plate after the other under both tyres */
  joint: [ring(0, 0.09, 92, 0.9, { to: 54 }), rub(0, 0.04, 520, 0.6), ring(0.11, 0.1, 84, 0.8, { to: 48 }), rub(0.11, 0.04, 460, 0.5)],
  passing: [rub(0, 0.75, 480, 0.55, { to: 260, swell: 0.3, q: 0.5 }), rub(0.05, 0.6, 1500, 0.16, { to: 700, swell: 0.25, q: 0.6 })],
  thunder: [rub(0, 0.12, 900, 0.4, { q: 0.5 }), rub(0.05, 1.5, 150, 0.9, { to: 70, swell: 0.12, q: 0.6 }), ring(0.05, 1.3, 46, 0.5, { to: 30 }), rub(0.6, 1.2, 110, 0.6, { to: 60, swell: 0.3, q: 0.6 })],
  // The darkroom
  drip: [ring(0, 0.09, 520, 0.42, { to: 1250 }), ring(0.11, 0.07, 760, 0.18, { to: 1700 })],
  splash: [rub(0, 0.22, 1300, 0.5, { to: 520, q: 0.5 }), ring(0, 0.12, 340, 0.4, { to: 900 }), ring(0.13, 0.09, 620, 0.22, { to: 1500 }), ring(0.24, 0.07, 860, 0.12, { to: 1900 })],
  /** The fan of paper and the little rise that goes with leaving a room */
  up: [rub(0, 0.34, 500, 0.4, { to: 2400, swell: 0.2, q: 0.8 }), ...BELL(0.3, 1410, 0.1)],
} satisfies Record<string, Grain[]>

export type Sound = keyof typeof SOUNDS

/** Kept under anything somebody is listening to. */
const QUIET = 0.26
/** Measured and evened out, so a tap on glass and a sheet of paper are about as loud, on a phone too. */
const EVEN: Partial<Record<Sound, number>> = {
  tap: 2, light: 1.4, lift: 0.8, tuneIn: 1.8, key: 1.9, paper: 1.4, pin: 1.3, camera: 1.3, cloth: 0.8, tapOnShoulder: 1.7,
  pencil: 1.8, wings: 2.3, strongbox: 0.8, bookOut: 0.7, bookOpen: 1.5, film: 2, slide: 1.8, card: 1.7, purr: 2, arcade: 1.5,
  typing: 1.8, visor: 1.2, headphones: 1.8, crash: 0.7, typebar: 1.4, knock: 1.4, relay: 1.5, steps: 2, splash: 0.5, up: 0.8,
  // Heard over an engine
  horn: 1.5, hornBack: 1.2, tramBell: 1.6, joint: 1.1, passing: 1.3, thunder: 1.6,
}
/** Noise through a narrow band loses most of itself, and this gives it back. */
const RUB = 2.6
let hiss: AudioBuffer | null = null

const about = (value: number, by: number) => value * (1 + (Math.random() - 0.5) * 2 * by)

/** `tune` moves the whole sound up or down: the same clink from a bigger or a smaller spanner. */
export function play(name: Sound, tune = 1) {
  if (isMuted()) return
  const a = audio()
  if (!a) return
  const { ctx: c } = a
  hiss ??= noise(c, 1)
  const now = c.currentTime
  const pitch = about(tune, 0.05)
  const out = c.createGain()
  out.gain.value = about(QUIET * (EVEN[name] ?? 1), 0.12)
  out.connect(a.out)
  for (const g of SOUNDS[name] as Grain[]) {
    const at = now + (g.at ?? 0) * about(1, 0.06)
    const env = c.createGain()
    const end = at + g.long
    const swell = 'hz' in g ? (g.swell ?? 0) : 0
    env.gain.setValueAtTime(0.0001, at)
    env.gain.exponentialRampToValueAtTime(about(g.level * ('hz' in g ? RUB : 1), 0.1), at + Math.max(0.0015, swell))
    env.gain.exponentialRampToValueAtTime(0.0001, end + 0.004)
    env.connect(out)
    if ('hz' in g) {
      const src = c.createBufferSource()
      src.buffer = hiss
      const band = c.createBiquadFilter()
      band.type = 'bandpass'
      band.Q.value = g.q ?? 1
      band.frequency.setValueAtTime(g.hz * pitch, at)
      if (g.to) band.frequency.exponentialRampToValueAtTime(g.to * pitch, end)
      src.connect(band).connect(env)
      src.start(at, Math.random() * 0.5)
      src.stop(end + 0.02)
    } else {
      const src = c.createOscillator()
      src.type = g.shape ?? 'sine'
      src.frequency.setValueAtTime(g.note * pitch, at)
      if (g.to) src.frequency.exponentialRampToValueAtTime(g.to * pitch, end)
      src.connect(env)
      src.start(at)
      src.stop(end + 0.02)
    }
  }
}

export function toggleSound() {
  setMuted(!isMuted())
  // Coming back on is the one switch that can answer in kind.
  if (!isMuted()) play('tuneIn')
}
