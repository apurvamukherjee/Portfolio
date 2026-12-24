import { CRANK_S, startEngine } from './engineSound'

const PUFF_MS = 5200
/** How long the light smoke of the first seconds takes to become the smoke of a hot engine. */
const HOT_MS = 26000

const between = (a: number, b: number) => a + Math.random() * (b - a)

/**
 * Starts the bike from cold: the starter turns, it catches with a bang, then it idles, popping a
 * flame now and then while the smoke builds. Returns the key: turning it back stops everything but
 * the smoke already in the air. Flame and smoke belong to the night; by day there is only the sound.
 */
export function warmUp(ride: HTMLElement): () => void {
  const engine = startEngine()
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const night = () => document.documentElement.dataset.theme !== 'light'
  const all = (s: string) => [...ride.querySelectorAll<HTMLElement | SVGElement>(s)]
  const [flame] = all('[data-flame]')
  const lit = all('[data-lit]')
  const cels = all('[data-cel]')
  const puffs = all('.st-puff')
  const began = performance.now()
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
    flame.setAttribute('transform', `scale(${(power * between(0.85, 1.12)).toFixed(2)} ${(power * between(0.8, 1.1) * (Math.random() < 0.5 ? -1 : 1)).toFixed(2)})`)
    const holds = [45, 105, 95]
    let at = 0
    cels.forEach((cel, i) => {
      cel.animate([{ opacity: 1 }, { opacity: 1 }], { duration: holds[i], delay: at })
      at += holds[i]
    })
    for (const el of lit) el.animate([{ opacity: 0 }, { opacity: power, offset: 0.12 }, { opacity: power * 0.8, offset: 0.4 }, { opacity: 0 }], { duration: 380, easing: 'linear' })
  }

  /** Never more than two flashes in any one second. */
  const popping = () => {
    pop(between(0.75, 1.1))
    const twice = Math.random() < 0.35
    if (twice) after(between(140, 210), () => pop(between(0.6, 0.85)))
    after(between(1250, 3300), popping)
  }

  let next = 0
  const puff = (thick: number) => {
    if (!night() || still) return
    const el = puffs[next++ % puffs.length]
    const drift = between(0.5, 1.15)
    const climb = between(1, 1.5)
    const turn = between(-50, 50)
    el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.12)', opacity: 0, easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)' },
        { transform: `translate(${-50 - 34 * drift}%, ${-50 - 22 * climb}%) rotate(${turn * 0.2}deg) scale(0.42)`, opacity: thick, offset: 0.14, easing: 'cubic-bezier(0.2, 0.2, 0.6, 0.9)' },
        { transform: `translate(${-50 - 105 * drift}%, ${-50 - 190 * climb}%) rotate(${turn}deg) scale(${between(1.1, 1.5).toFixed(2)})`, opacity: 0 },
      ],
      { duration: PUFF_MS * between(0.85, 1.1) },
    )
  }
  const smoking = () => {
    const heat = Math.min(1, (performance.now() - began) / HOT_MS)
    puff(0.3 + 0.4 * heat)
    after(between(0.8, 1.2) * (980 - 520 * heat), smoking)
  }

  after(CRANK_S * 1000, () => {
    pop(1.3)
    for (const ms of [0, 90, 210]) after(ms, () => puff(0.6))
    after(330, () => pop(0.8))
    after(1600, popping)
    after(700, smoking)
  })

  return () => {
    timers.forEach(clearTimeout)
    engine.stop()
  }
}
