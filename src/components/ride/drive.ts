import { play } from '../../lib/foley'
import { makePainter } from './painter'
import { LENGTH, startRide, TOP_KMH, TOP_SPEED, type RideState, type Vehicle } from './ride'
import { startRideSound, type RideSound } from './rideSound'
import { BRIDGE_AT, chapterAt, CHAPTERS, MEETINGS, PHOTO_AT, RAILS } from './route'

/**
 * The ride, running: hands go in, and what comes out is the picture on the canvas, the sound, and word of
 * the few things the page around it has to know. This is the only place where the riding, the painting and
 * the sound meet.
 */

/** No frame counts for more than this, so a stutter is a pause and not a jump. */
const LONGEST_S = 0.05
const STEP_S = 1 / 60
/** Where the deck of the bridge has its joints. */
const PLATE = { every: 960, at: 466 }
const LIGHTNING_AT = [20600, 37300, 49300]
/** How long after the photo he can still be heard. */
const GONE_S = 3.4

export interface Caught {
  photo: string
  /** The most the clock has read, and how long he took. */
  kmh: number
  seconds: number
}

interface Options {
  canvas: HTMLCanvasElement
  /** The bike's drawings (see BikeInParts), in the page. */
  sheets: SVGSVGElement[]
  /** It is still light when he leaves. */
  dusk: boolean
  /** Motion turned down: a set of stops to look at instead of a ride. */
  still: boolean
  onProgress: (share: number) => void
  onFrame: (s: Readonly<RideState>) => void
  onChapter: (chapter: number) => void
  /** Nobody has touched anything, and he is standing. */
  onWaiting: (waiting: boolean) => void
  onCaught: (caught: Caught) => void
}

export interface Drive {
  throttle: (open: boolean) => void
  brake: (on: boolean) => void
  /** Rides by itself until the brake is touched. */
  cruise: (on: boolean) => void
  /** -1 to the pavement, 1 away from it. */
  steer: (way: -1 | 1) => void
  /** Answers with whether they are on now. */
  switchLights: () => boolean
  horn: () => void
  /** Back to the front door. Call it in a press. */
  again: () => void
  /** Only for the stops: stand at this one. */
  visit: (chapter: number) => void
  stop: () => void
}

export async function startDrive({ canvas, sheets, dusk, still, onProgress, onFrame, onChapter, onWaiting, onCaught }: Options): Promise<Drive> {
  const painter = await makePainter(canvas, { sheets, dusk, onProgress })
  const fresh = () => startRide({ meetings: MEETINGS, photoAt: PHOTO_AT, ends: { tram: RAILS[1] - 200 } })
  let ride = fresh()
  let sound: RideSound | null = null
  const hands = { throttle: false, brake: false }
  let cruising = false
  let frame = 0
  let last = performance.now()
  let chapter = 0
  let waiting = true
  let fastest = 0
  let gone = 0
  let struck = 0
  let plate = 0
  let known = new Set<Vehicle>()
  let greeted = new Set<Vehicle>()
  const timers = new Set<number>()
  const after = (ms: number, what: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      what()
    }, ms)
    timers.add(id)
  }

  const caught = () => {
    play('camera')
    onCaught({ photo: painter.photo(ride.state), kmh: Math.round((fastest / TOP_SPEED) * TOP_KMH), seconds: Math.round(ride.state.time) })
  }
  const pop = (power: number) => {
    painter.bang(power)
    sound?.bang(power * 0.8)
  }

  /** What the road itself has to say. */
  const listen = (s: Readonly<RideState>) => {
    for (const o of s.traffic) {
      const gap = o.x - s.x
      if (o.kind === 'tram' && gap < 1250 && !greeted.has(o)) {
        greeted.add(o)
        play('tramBell')
      }
      if (gap + LENGTH[o.kind] / 2 > 0 || known.has(o)) continue
      known.add(o)
      if (s.v > 320) play('passing', o.kind === 'bus' || o.kind === 'tram' ? 0.7 : 1)
    }
    const now = Math.floor((s.x - PLATE.at) / PLATE.every)
    if (now !== plate && s.x > BRIDGE_AT && s.v > 60 && !gone) play('joint')
    plate = now
    if (struck < LIGHTNING_AT.length && s.x > LIGHTNING_AT[struck]) {
      struck++
      painter.lightning()
      after(500 + Math.random() * 500, () => play('thunder'))
    }
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(LONGEST_S, Math.max(0, (now - last) / 1000))
    last = now
    let photo = false
    for (let left = dt; left > 1e-5; left -= STEP_S) {
      for (const e of ride.step(Math.min(left, STEP_S), { ...hands, throttle: hands.throttle || cruising })) {
        if (e === 'shift') pop(0.5)
        else if (e === 'photo') photo = true
        else if (e === 'shut') {
          pop(1)
          if (Math.random() < 0.6) after(130 + Math.random() * 90, () => pop(0.7))
        }
      }
    }
    const s = ride.state
    // With the first picture and not before: whoever left while it was being made hears nothing.
    if (!gone) sound ??= startRideSound()
    fastest = Math.max(fastest, s.v)
    painter.paint(s, dt)
    // Taken off the canvas before anything else is painted on it.
    if (photo) caught()
    if (s.photographed) {
      gone += dt
      if (gone > GONE_S && sound) {
        sound.stop()
        sound = null
      }
    }
    sound?.follow(s)
    listen(s)
    onFrame(s)
    const at = chapterAt(s.x + 150)
    if (at !== chapter) onChapter((chapter = at))
    const idle = s.standing && !cruising && !hands.throttle
    if (idle !== waiting) onWaiting((waiting = idle))
  }

  const resize = () => {
    painter.resize()
    if (still) painter.paint(ride.state, 0, true)
  }
  const letGo = () => {
    hands.throttle = hands.brake = false
    sound?.hush(document.hidden)
  }
  window.addEventListener('resize', resize)
  window.addEventListener('blur', letGo)
  document.addEventListener('visibilitychange', letGo)

  const visit = (i: number) => {
    ride.put(CHAPTERS[i].view)
    painter.paint(ride.state, 0, true)
    onChapter((chapter = i))
  }
  if (still) visit(0)
  else frame = requestAnimationFrame(tick)

  return {
    throttle(open) {
      hands.throttle = open
    },
    brake(on) {
      hands.brake = on
      if (on) cruising = false
    },
    cruise(on) {
      cruising = on
    },
    steer: (way) => ride.steer(way),
    switchLights() {
      ride.switchLights()
      if (still) painter.paint(ride.state, 0, true)
      return ride.state.lights
    },
    horn() {
      play('horn')
      const { traffic, x } = ride.state
      if (traffic.some((o) => o.x > x && o.x < x + 1500) && Math.random() < 0.7) after(420 + Math.random() * 300, () => play('hornBack'))
    },
    again() {
      ride = fresh()
      known = new Set()
      greeted = new Set()
      fastest = gone = struck = plate = 0
      cruising = hands.throttle = hands.brake = false
      if (still) return visit(0)
      sound?.stop()
      sound = null
      onChapter((chapter = 0))
    },
    visit(i) {
      if (i < CHAPTERS.length) visit(i)
      else caught()
    },
    stop() {
      cancelAnimationFrame(frame)
      timers.forEach((id) => clearTimeout(id))
      sound?.stop()
      window.removeEventListener('resize', resize)
      window.removeEventListener('blur', letGo)
      document.removeEventListener('visibilitychange', letGo)
      // Not before the last picture of him has faded.
      window.setTimeout(painter.drop, 600)
    },
  }
}
