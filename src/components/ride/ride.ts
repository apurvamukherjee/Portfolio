/**
 * How the bike rides: throttle, gears, traffic. Nothing here knows about pictures or sound; it is given
 * time and hands, and answers with where everything is. Distances are in the ride's units (the bike is
 * about 410 long), speeds in units a second.
 */

export const TOP_SPEED = 1000
/** What the clock reads flat out. */
export const TOP_KMH = 196
export const IDLE_RPM = 1500
export const LIMIT_RPM = 12500

/** The front tyre, measured from the rear one's foot. */
const NOSE = 345
const TAIL = 60
/** The speed each gear would run out at. The last two are tall, so cruising is not a scream. */
const GEARS = [240, 420, 610, 810, 1190, 1530]
/** Where he leaves each of them. */
const LEAVES = [233, 407, 592, 786, 955]
const PULL = 640
const COAST = 230
const BRAKES = 1150
const SHIFT_S = 0.12
/** Going round somebody he drops a gear, and keeps it at least this long. */
const PASS_S = 1.1
/** Touch the bars and he leaves the choice of lane to you for this long. */
const HANDS_ON_S = 6

export type Kind = 'taxi' | 'auto' | 'bus' | 'tram' | 'rickshaw' | 'flowerVan'
export const LENGTH: Record<Kind, number> = { taxi: 530, auto: 290, bus: 765, tram: 970, rickshaw: 372, flowerVan: 360 }

export interface Vehicle {
  kind: Kind
  /** Its back end. */
  x: number
  /** 0 is the lane by the pavement, 1 the one by you. */
  lane: number
  v: number
}

/** Somebody who will be there when he gets there. */
export interface Meeting {
  at: number
  kind: Kind
  lane: number
  v: number
}

export interface Hands {
  throttle: boolean
  brake: boolean
}

export type RideEvent = 'shift' | 'shut' | 'away' | 'photo'

export interface RideState {
  time: number
  /** The foot of the rear tyre. */
  x: number
  v: number
  /** Where he is across the road, on his way from one lane to the other. */
  lane: number
  gear: number
  rpm: number
  /** How far the throttle is open, 0 to 1. */
  gas: number
  /** Change of speed as a share of the most it can do: -1 braking hard, 1 pulling hard. */
  pull: number
  pitch: number
  standing: boolean
  lights: boolean
  /** Past the camera: the road is his again. */
  photographed: boolean
  traffic: Vehicle[]
}

interface Options {
  meetings: Meeting[]
  /** Where on the road the camera is waiting. */
  photoAt: number
  /** Where some of them can go no further: a tram, where its rails end. */
  ends?: Partial<Record<Kind, number>>
}

export function startRide({ meetings, photoAt, ends = {} }: Options) {
  const s: RideState = {
    time: 0,
    x: 0,
    v: 0,
    lane: 1,
    gear: 0,
    rpm: IDLE_RPM,
    gas: 0,
    pull: 0,
    pitch: 0,
    standing: true,
    lights: true,
    photographed: false,
    traffic: [],
  }
  let next = 0
  let want = 1
  let handsOn = 0
  let shifting = 0
  let sinceShut = 9
  let passing = 0

  /** Is there room beside him in that lane, for as long as it takes to move over? */
  const room = (lane: number) =>
    s.traffic.every((o) => o.lane !== lane || o.x > s.x + NOSE + 90 + Math.max(0, s.v - o.v) * 0.35 || o.x + LENGTH[o.kind] < s.x - TAIL - 30)

  /** How far to whoever is in front in this lane, and how fast they go. */
  const ahead = (lane: number) => {
    let gap = Infinity
    let v = 0
    for (const o of s.traffic) {
      const d = o.x - (s.x + NOSE)
      if (o.lane === lane && d > -LENGTH[o.kind] * 0.5 && d < gap) {
        gap = d
        v = o.v
      }
    }
    return { gap, v }
  }

  return {
    state: s as Readonly<RideState>,

    /** One lane up (-1, to the pavement) or down (1). It waits for a gap and then goes. */
    steer(way: -1 | 1) {
      const lane = want + way
      if (lane < 0 || lane > 1) return
      handsOn = HANDS_ON_S
      want = lane
    },

    switchLights() {
      s.lights = !s.lights
    },

    /** Puts him somewhere else on the road at once, standing still in the picture. For the stops with motion turned down. */
    put(x: number) {
      s.x = x
      s.v = 0
      s.lane = want = 1
      s.traffic = meetings.filter((m) => m.lane === 0 && Math.abs(m.at - x - 500) < 1100).slice(0, 1).map((m) => ({ ...m, x: m.at }))
      s.standing = false
    },

    step(dt: number, hands: Hands): RideEvent[] {
      const events: RideEvent[] = []
      const throttle = s.photographed || (hands.throttle && !hands.brake)
      const brake = hands.brake && !s.photographed
      s.time += dt
      sinceShut += dt

      // Everybody else. Two lanes are never both taken in front of him, so there is always a way through.
      while (next < meetings.length && meetings[next].at < s.x + 1900) {
        const { at, kind, lane, v } = meetings[next]
        const spot = Math.max(at, s.x + 1500)
        if (s.traffic.some((o) => o.x + LENGTH[o.kind] > s.x - TAIL && (o.lane !== lane || o.x + LENGTH[o.kind] + 300 > spot))) break
        s.traffic.push({ kind, lane, v, x: spot })
        next++
      }
      for (const o of s.traffic) {
        const end = ends[o.kind]
        if (end && o.x + LENGTH[o.kind] > end) continue
        const gap = Math.min(...s.traffic.filter((q) => q !== o && q.lane === o.lane && q.x > o.x).map((q) => q.x - o.x - LENGTH[o.kind]))
        o.x += (gap < 90 ? 0 : o.v) * dt
      }
      s.traffic = s.traffic.filter((o) => o.x + LENGTH[o.kind] > s.x - 1900 && o.x < s.x + 5000)

      // Which lane: yours if you have just touched the bars, otherwise he finds the way through himself
      handsOn = Math.max(0, handsOn - dt)
      const front = ahead(want)
      const closing = s.v - front.v
      if (!handsOn && s.v > 60 && front.gap < 150 + Math.max(0, closing) * 1.1 && room(1 - want) && ahead(1 - want).gap > front.gap + 200) want = 1 - want
      const moving = Math.abs(want - s.lane) > 0.02
      if (moving && (Math.abs(want - s.lane) < 0.98 || room(want)) && s.v > 20) s.lane += Math.sign(want - s.lane) * Math.min(Math.abs(want - s.lane), dt * (1.1 + s.v / 700))
      // Nobody is ever hit: with no way round he sits behind them.
      const near = Math.min(...[0, 1].filter((l) => Math.abs(l - s.lane) < 0.75).map((l) => (ahead(l).gap < 40 ? ahead(l).v : ahead(l).v + (ahead(l).gap - 40) * 1.5)))

      // The engine
      const before = s.v
      const wasOpen = s.gas > 0.5
      s.gas += ((throttle ? 1 : 0) - s.gas) * Math.min(1, dt * (throttle ? 9 : 14))
      shifting = Math.max(0, shifting - dt)
      if (throttle && !shifting) s.v += PULL * (1 - (s.v / (TOP_SPEED * 1.04)) ** 2) * dt
      else if (!throttle) s.v -= COAST * dt
      if (brake) s.v -= BRAKES * dt
      s.v = Math.max(0, Math.min(s.v, TOP_SPEED, Math.max(near, s.v - BRAKES * 1.3 * dt)))
      s.x += s.v * dt

      passing = Math.max(0, passing - dt)
      if (moving && throttle && s.gear === 5 && s.v > 700) {
        s.gear--
        passing = PASS_S
      }
      if (throttle && s.gear < 5 && s.v > LEAVES[s.gear] && (s.gear < 4 || (!passing && !moving))) {
        s.gear++
        shifting = SHIFT_S
        events.push('shift')
      }
      while (s.gear > 0 && s.v < GEARS[s.gear - 1] * 0.62) s.gear--
      const turning = Math.max(IDLE_RPM, (s.v / GEARS[s.gear]) * LIMIT_RPM)
      // Off the line the clutch slips and the revs are there before the speed is.
      const target = throttle && s.gear === 0 ? Math.max(turning, 5200) : turning
      s.rpm += (target - s.rpm) * Math.min(1, dt * 14)

      if (wasOpen && !throttle && s.rpm > 6000 && sinceShut > 0.5) {
        sinceShut = 0
        events.push('shut')
      }

      const change = (s.v - before) / Math.max(dt, 1e-3)
      s.pull += (Math.max(-1, Math.min(1, change / PULL)) - s.pull) * Math.min(1, dt * 7)
      const lift = s.pull > 0 ? s.pull * 0.17 * Math.max(0, 1 - s.v / 620) : s.pull * 0.022
      s.pitch += (lift - s.pitch) * Math.min(1, dt * 6)

      if (s.standing && s.v > 30) {
        s.standing = false
        events.push('away')
      } else if (s.v < 4 && !throttle) s.standing = true

      if (!s.photographed && s.x >= photoAt) {
        s.photographed = true
        events.push('photo')
      }
      return events
    },
  }
}

export type Ride = ReturnType<typeof startRide>
