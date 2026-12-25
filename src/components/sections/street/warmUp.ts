import { RUN, startEngine, type Engine } from './engineSound'

const PUFF_MS = 4400
/** How long the light smoke of the first seconds takes to become the smoke of a hot engine. */
const HOT_MS = 26000

const between = (a: number, b: number) => a + Math.random() * (b - a)

/**
 * Starts the bike from cold: the starter turns, it catches with a bang, gets two blips and one run up to
 * the limiter, then idles with a rev now and then, popping flame as the throttle shuts while the smoke
 * builds. Returns the key: turning it back stops everything but the smoke already in the air. Flame and
 * smoke belong to the night; by day there is only the sound.
 */
export function warmUp(ride: HTMLElement): () => void {
  let engine: Engine
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const night = () => document.documentElement.dataset.theme !== 'light'
  const all = (s: string) => [...ride.querySelectorAll<HTMLElement | SVGElement>(s)]
  const [flame] = all('[data-flame]')
  const lit = all('[data-lit]')
  const cels = all('[data-cel]')
  const puffs = all('.st-puff')
  // On a phone the pipe is almost at the edge of the screen: 0 is no room behind the bike, 1 is plenty.
  const room = Math.min(1, ride.getBoundingClientRect().left / (ride.offsetWidth * 0.16))
  const reach = 0.72 + 0.28 * room
  let began = 0
  const timers = new Set<number>()
  const after = (ms: number, what: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      what()
    }, ms)
    timers.add(id)
  }

  /** Three cels, held for a few frames each, and the light they throw. */
  const pop = (power: number) => {
    if (!night()) return
    engine.crack(power)
    if (still) return
    flame.setAttribute('transform', `scale(${(power * reach * between(0.85, 1.12)).toFixed(2)} ${(power * between(0.8, 1.1) * (Math.random() < 0.5 ? -1 : 1)).toFixed(2)})`)
    const holds = [45, 105, 95]
    let at = 0
    cels.forEach((cel, i) => {
      cel.animate([{ opacity: 1 }, { opacity: 1 }], { duration: holds[i], delay: at })
      at += holds[i]
    })
    for (const el of lit) el.animate([{ opacity: 0 }, { opacity: power, offset: 0.12 }, { opacity: power * 0.8, offset: 0.4 }, { opacity: 0 }], { duration: 380, easing: 'linear' })
  }

  const billow = () => [0, 90, 210].forEach((ms) => after(ms, () => puff(0.8)))
  /** The throttle shuts, and what is left in the pipe goes off. Never more than two flashes in any one second. */
  const shut = (power: number, twice = Math.random() < 0.35) => {
    pop(power)
    billow()
    if (twice) after(between(140, 210), () => pop(power * 0.75))
  }

  /** Warm now: every second or third time a hand on the throttle, otherwise only a pop. */
  let sinceRev = 0
  const idling = () => {
    const wait = ++sinceRev > 2 || Math.random() < 0.4 ? engine.rev() : null
    if (wait === null) pop(between(0.75, 1.1))
    else {
      sinceRev = 0
      after(wait + 40, () => shut(between(0.95, 1.2)))
    }
    after((wait ?? 0) + between(1250, 3300), idling)
  }

  let next = 0
  const puff = (thick: number) => {
    if (!night() || still) return
    const el = puffs[next++ % puffs.length]
    const drift = between(0.5, 1.15) * (0.25 + 0.75 * room)
    const climb = between(1, 1.5)
    const turn = between(-50, 50)
    el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.1)', opacity: 0, easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)' },
        { transform: `translate(${-50 - 28 * drift}%, ${-50 - 18 * climb}%) rotate(${turn * 0.2}deg) scale(0.4)`, opacity: thick, offset: 0.13, easing: 'cubic-bezier(0.2, 0.2, 0.6, 0.9)' },
        { transform: `translate(${-50 - 95 * drift}%, ${-50 - 165 * climb}%) rotate(${turn}deg) scale(${between(1.2, 1.6).toFixed(2)})`, opacity: 0 },
      ],
      { duration: PUFF_MS * between(0.85, 1.1) },
    )
  }
  const smoking = () => {
    const heat = Math.min(1, (performance.now() - began) / HOT_MS)
    puff(0.4 + 0.5 * heat)
    after(between(0.8, 1.2) * (950 - 420 * heat), smoking)
  }

  const turnKey = startEngine((e) => {
    engine = e
    began = performance.now()
    const at = (seconds: number, what: () => void) => after(seconds * 1000, what)
    const [raced, blip, bigger, redline] = RUN.shuts
    at(RUN.catches + 0.08, () => {
      pop(1.3)
      billow()
    })
    at(raced + 0.2, () => pop(0.8))
    at(blip + 0.04, () => shut(0.9, false))
    at(bigger + 0.04, () => shut(1.05, true))
    at(RUN.limiter, () => pop(1.2))
    at(redline + 0.05, () => shut(1.35, false))
    at(redline + 0.6, () => pop(0.85))
    at(RUN.settled + 1.2, idling)
    at(RUN.catches + 0.7, smoking)
  })

  return () => {
    timers.forEach(clearTimeout)
    turnKey()
  }
}
