import { CROSSING, MEETINGS, PHOTO, PLATE, BRIDGE, STOP_LINE } from './trip'
import type { Kind, Vehicle } from './traffic'
import { bendAt } from './way'

/**
 * How the bike rides when you sit behind it: metres, seconds, and a tyre that can only hold so much. Nothing
 * here knows about pictures or sound; it is given time and hands, and answers with where everything is.
 */

export const TOP_KMH = 196
export const TOP = TOP_KMH / 3.6
export const IDLE_RPM = 1500
export const LIMIT_RPM = 12500
const G = 9.81
/** The speed each gear runs out at, in km/h. */
const GEARS = [72, 102, 130, 156, 180, 206].map((k) => k / 3.6)
const SHIFT_S = 0.11
/** The front brake, hard; a locked rear wheel alone; and letting go of everything. */
const BRAKES = 11.6
const SLIDES = 6.2
const COASTS = 1.9
/** How far to either side there is road for him. */
const EDGE = 4.75
/** From the foot of the rear tyre to the nose. */
const NOSE = 1.7
const SIZE: Record<Kind, { long: number; half: number }> = {
  taxi: { long: 4.5, half: 0.86 },
  auto: { long: 2.8, half: 0.72 },
  bus: { long: 9.3, half: 1.28 },
  tram: { long: 17.4, half: 1.1 },
}
const BERTH = 0.92

export interface Hands {
  throttle: boolean
  brake: boolean
  /** The rear brake alone: the wheel locks and slides. */
  lock: boolean
  /** -1 left to 1 right. */
  steer: number
}
export type RideEvent = 'shift' | 'shut' | 'away' | 'photo' | 'joint' | 'bell' | 'passed' | 'stopped'

export interface Other extends Vehicle {
  v: number
  known: boolean
}

export interface Riding {
  time: number
  /** The foot of the rear tyre: along the road, and to the side of its middle lane. */
  s: number
  side: number
  v: number
  /** How fast he moves across. */
  across: number
  lean: number
  yaw: number
  pitch: number
  bars: number
  gear: number
  rpm: number
  gas: number
  /** How hard it pulls or brakes, in m/s². */
  pull: number
  brake: number
  /** The rear tyre against the road: plus it spins, minus it is locked. 0 to 1 either way. */
  slip: number
  rear: number
  front: number
  tuck: number
  hang: number
  foot: number
  standing: boolean
  /** Held at the tram crossing. */
  held: boolean
  photographed: boolean
  lights: boolean
  traffic: Other[]
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const near = (now: number, want: number, rate: number, dt: number) => now + (want - now) * (1 - Math.exp(-rate * dt))

export function startRiding() {
  const r: Riding = { time: 0, s: 0, side: 0, v: 0, across: 0, lean: 0, yaw: 0, pitch: 0, bars: 0, gear: 0, rpm: IDLE_RPM, gas: 0, pull: 0, brake: 0, slip: 0, rear: 0, front: 0, tuck: 0.15, hang: 0, foot: 1, standing: true, held: false, photographed: false, lights: true, traffic: [] }
  let next = 0
  let shifting = 0
  let sinceShut = 9
  let chirp = 0
  let tilt = 0
  let plate = 0
  let waited = 0
  let tram: Other | null = null
  let crossed = false
  let gripped = false

  /** Everybody else. They never change lanes; going round them is his business. */
  const others = (dt: number, events: RideEvent[]) => {
    while (next < MEETINGS.length && MEETINGS[next].at - 340 < r.s) {
      const { at, kind, side, v } = MEETINGS[next++]
      // They are on their way when they come into sight.
      const spot = v > 0 ? Math.max(at - v * 7, r.s + 60) : at + Math.abs(v) * 7
      r.traffic.push({ kind, side, v, s: spot, turn: v > 0 ? 0 : Math.PI, brake: 0, tone: (at * 0.137) % 1, known: false })
    }
    for (const o of r.traffic) {
      if (o.kind === 'tram') continue
      // Nobody drives through a tram, or through whoever is waiting for it.
      const way = Math.sign(o.v)
      const line = CROSSING - way * 13
      const shut = tram && !crossed && (line - o.s) * way > 0 && (line - o.s) * way < 26
      const ahead = r.traffic.some((q) => q !== o && q.side === o.side && (q.s - o.s) * way > 0 && (q.s - o.s) * way < (SIZE[q.kind].long + SIZE[o.kind].long) / 2 + 5)
      // Nor into him, when he dawdles.
      const behind = way > 0 && r.v < o.v && Math.abs(r.side - o.side) < SIZE[o.kind].half + 0.6 && r.s > o.s && r.s - o.s < SIZE[o.kind].long / 2 + 3 + o.v * 0.5
      o.brake = near(o.brake, shut || ahead || behind ? 1 : 0, behind ? 12 : 6, dt)
      o.s += o.v * (1 - Math.min(1, o.brake * 1.02)) * dt
      const gap = o.s - r.s
      if (!o.known && gap < 1) {
        o.known = true
        if (r.v > 16 && !r.photographed) events.push('passed')
      }
    }
    r.traffic = r.traffic.filter((o) => o.s > r.s - 60)
  }

  /** The last tram comes out of its side street so that it is across the road just as he gets there. */
  const crossing = (dt: number, events: RideEvent[]) => {
    const left = STOP_LINE - NOSE - r.s
    if (!tram && !crossed && left < 330) {
      tram = { kind: 'tram', s: CROSSING, side: -125, v: 0, turn: Math.PI / 2, brake: 0, tone: 0, known: false }
      r.traffic.push(tram)
    }
    if (!tram) return
    const nose = tram.side + SIZE.tram.long / 2
    tram.v = crossed ? 8 : left < 46 || r.v < 8 ? 7 : Math.max(5, r.v * 0.37)
    // It waits out of sight for somebody who takes his time.
    if (nose > -24 && left > 90) tram.v = 0
    tram.side += tram.v * dt
    if (!tram.known && nose > -60) {
      tram.known = true
      events.push('bell')
    }
    if (tram.side - SIZE.tram.long / 2 > 5.6) crossed = true
    if (tram.side > 90) {
      r.traffic = r.traffic.filter((o) => o !== tram)
      tram = null
    }
  }

  /** Where there is room beside somebody, as near as it can be to where he is. Null if there is none. */
  const wayRound = (o: Other) => {
    const berth = SIZE[o.kind].half + BERTH
    const free = (x: number) => Math.abs(x) <= EDGE && r.traffic.every((q) => q.kind === 'tram' || q.v < 0 || Math.abs(q.s - o.s) > (SIZE[q.kind].long + SIZE[o.kind].long) / 2 + 16 || Math.abs(q.side - x) >= SIZE[q.kind].half + BERTH - 0.01)
    const both = [o.side - berth, o.side + berth].filter(free)
    return both.length ? both.reduce((a, b) => (Math.abs(a - r.side) < Math.abs(b - r.side) ? a : b)) : null
  }

  return {
    state: r as Readonly<Riding>,
    switchLights() {
      r.lights = !r.lights
    },

    /** Puts him somewhere else at once, riding, for a picture that stands still. */
    put(s: number, v: number) {
      Object.assign(r, { s, v, side: 0, across: 0, gear: 5, rpm: (v / GEARS[5]) * LIMIT_RPM, tuck: clamp((v - 20) / 26, 0, 1), foot: v > 1 ? 0 : 1, standing: v < 1, rear: s, front: s })
      r.lean = Math.atan((v * v * bendAt(s)) / G)
      r.hang = clamp(r.lean * 1.7, -1, 1)
      r.traffic = MEETINGS.filter((m) => m.at > s + 14 && m.at < s + 260).map((m) => ({ ...m, s: m.at, turn: m.v > 0 ? 0 : Math.PI, brake: 0, tone: (m.at * 0.137) % 1, known: true }))
      if (s > CROSSING - 90 && s < CROSSING) r.traffic.push({ kind: 'tram', s: CROSSING, side: 1, v: 0, turn: Math.PI / 2, brake: 0, tone: 0, known: true })
    },

    step(dt: number, hands: Hands): RideEvent[] {
      const events: RideEvent[] = []
      r.time += dt
      sinceShut += dt
      others(dt, events)
      crossing(dt, events)

      // ── The tram has the road: if you don't brake for it, he does ──
      const left = STOP_LINE - NOSE - r.s
      const must = !crossed && left > -0.5 && left < 200 ? (r.v * r.v) / (2 * Math.max(left, 0.15)) : 0
      r.held = !crossed && left < 30
      // Once he has hold of it he keeps it until he stands, just as hard as it takes to stop at the line.
      if (must > 10.4 || (r.held && left < 0.6)) gripped = true
      if (crossed || left <= -0.5) gripped = false
      const grabs = gripped && (r.v > 0.05 || left < 3)
      const throttle = (r.photographed || (hands.throttle && !hands.brake)) && !grabs
      const brake = (hands.brake && !r.photographed) || grabs
      const lock = hands.lock && !r.photographed && r.v > 2

      // ── Engine ──
      const wasOpen = r.gas > 0.5
      r.gas = near(r.gas, throttle ? 1 : 0, throttle ? 10 : 16, dt)
      shifting = Math.max(0, shifting - dt)
      chirp = Math.max(0, chirp - dt)
      const before = r.v
      const push = shifting ? 0 : r.gas * Math.min(8.9, 430 / Math.max(r.v, 1))
      let a = push - 0.0022 * r.v * r.v - (throttle ? 0 : COASTS * Math.min(1, r.v))
      if (gripped && !hands.brake) a = -Math.min(17, must) * Math.min(1, r.brake + 0.45)
      else if (brake) a -= Math.max(BRAKES, Math.min(16, must * 1.02)) * Math.min(1, r.brake + 0.25)
      else if (lock) a -= SLIDES
      r.v = clamp(r.v + a * dt, 0, TOP)
      if (grabs && left < 0.6) r.v = Math.max(0, r.v - 20 * dt)
      r.brake = near(r.brake, brake ? 1 : lock ? 0.55 : 0, brake ? 14 : 9, dt)

      // ── Round everybody ──
      let steer = clamp(hands.steer, -1, 1)
      let want = steer * (2.2 + Math.min(4.6, r.v * 0.16)) * Math.min(1, r.v / 5)
      if (!steer && r.v > 5) want = clamp((Math.round(r.side / 3.5) * 3.5 - r.side) * 0.7, -1, 1)
      let floor = Infinity
      for (const o of r.traffic) {
        if (o.v < 0 || o.kind === 'tram') continue
        const half = SIZE[o.kind].long / 2
        const gap = o.s - half - (r.s + NOSE)
        const berth = SIZE[o.kind].half + BERTH
        if (gap < -2 * half - NOSE - 0.6 || Math.abs(r.side - o.side) >= berth + 0.5) continue
        const speed = o.v * (1 - o.brake)
        const t = Math.max(gap, 0) / Math.max(1, r.v - speed)
        if (gap > 0 && t > 1.7) continue
        const spot = gap > 0 ? wayRound(o) : o.side + Math.sign(r.side - o.side || 1) * berth
        if (spot !== null) {
          const off = spot - r.side
          const pass = Math.sign(off) * Math.min(9, (Math.abs(off) / Math.max(0.22, t * 0.72)) + 0.4)
          if (Math.abs(off) > 0.03 && (pass > 0 ? want < pass : want > pass)) want = pass
          steer = 0
        }
        // No way round in time: he sits behind them, and sees to it while there is still road to do it on.
        const short = berth - 0.12 - Math.abs(r.side - o.side)
        const away = r.across * Math.sign(r.side - o.side || 1)
        const clears = away > 0.2 && short / away < t * 0.7
        if (gap > -0.5 && short > 0 && !clears) {
          const room = Math.max(0, gap - 0.9)
          floor = Math.min(floor, speed + Math.min(room * 3.2, Math.sqrt(40 * room)))
        }
      }
      if (r.v > floor) r.v = Math.max(floor, r.v - 26 * dt)
      const acrossBefore = r.across
      r.across = near(r.across, want, 6.5, dt)
      const sideBefore = r.side
      r.side += r.across * dt
      if (Math.abs(r.side) > EDGE) {
        r.side = clamp(r.side, -EDGE, EDGE)
        r.across *= 0.4
      }
      r.s += r.v * dt
      // Whatever the hands want: nobody goes through anybody.
      for (const o of r.traffic) {
        if (o.v < 0 || o.kind === 'tram') continue
        const long = SIZE[o.kind].long / 2
        const wide = SIZE[o.kind].half + 0.42
        if (Math.abs(r.side - o.side) >= wide || o.s - long > r.s + NOSE || o.s + long < r.s - 0.35) continue
        if (Math.abs(sideBefore - o.side) >= wide - 0.01) {
          r.side = o.side + Math.sign(sideBefore - o.side) * wide
          r.across = 0
        } else if (o.s > r.s) {
          r.s = Math.min(r.s, o.s - long - NOSE)
          r.v = Math.min(r.v, o.v * (1 - o.brake))
        }
      }

      // ── Gears ──
      if (throttle && !shifting && r.gear < 5 && r.v > GEARS[r.gear] * 0.965) {
        r.gear++
        shifting = SHIFT_S
        if (r.gear < 3) chirp = 0.16
        events.push('shift')
      }
      while (r.gear > 0 && r.v < GEARS[r.gear - 1] * (brake ? 0.84 : 0.66)) r.gear--

      // ── The rear tyre ──
      const launch = throttle && r.gear === 0 && r.v < 12 ? 1 - r.v / 12 : 0
      const spin = Math.max(launch * r.gas, chirp > 0 ? 0.35 : 0)
      const locked = r.v > 2.5 ? (lock ? 1 : brake && r.brake > 0.7 ? 0.8 : 0) : 0
      r.slip = near(r.slip, spin - locked, 12, dt)
      const turning = (r.v / GEARS[r.gear]) * LIMIT_RPM
      const target = clamp(turning + Math.max(0, r.slip) * (r.gear === 0 ? 7600 : 2200), IDLE_RPM, LIMIT_RPM)
      r.rpm = near(r.rpm, throttle && r.gear === 0 ? Math.max(target, 6200) : target, shifting ? 30 : 15, dt)
      r.rear += (r.v * (1 + Math.min(0, r.slip)) + Math.max(0, r.slip) * 11) * dt
      r.front += r.v * dt

      // ── How it sits on the road ──
      const change = (r.v - before) / Math.max(dt, 1e-3)
      r.pull = near(r.pull, clamp(change, -14, 10), 9, dt)
      const sideways = r.v * r.v * bendAt(r.s + 2) + ((r.across - acrossBefore) / Math.max(dt, 1e-3)) * 0.55 + r.across * 0.9
      r.lean = near(r.lean, clamp(Math.atan(sideways / G), -0.9, 0.9), 5.5, dt)
      const tail = r.slip < 0 ? -r.slip * (0.05 * Math.sin(r.time * 6.2) + hands.steer * 0.32 * Number(lock)) : r.slip * 0.07 * Math.sin(r.time * 8.5)
      r.yaw = near(r.yaw, clamp(r.across / Math.max(r.v, 9), -0.3, 0.3) + tail, 7, dt)
      r.bars = near(r.bars, clamp(bendAt(r.s + 3) * 2.2 + r.across * 0.02 - tail * 1.3, -0.35, 0.35), 8, dt)
      const lift = r.pull > 0 ? (r.gear === 0 && r.v > 5 ? 0.1 : 0.024) * (r.pull / 9) : r.pull * 0.0042
      tilt += ((lift - r.pitch) * 95 - tilt * 11) * dt
      r.pitch += tilt * dt
      r.tuck = near(r.tuck, brake || lock ? 0 : clamp((r.v - 18) / 28, 0.12, 1) * (throttle ? 1 : 0.6), brake ? 7 : 2.2, dt)
      r.hang = near(r.hang, clamp(r.lean * 1.75, -1, 1) * Math.min(1, r.v / 14), 4, dt)
      r.foot = near(r.foot, r.v < 1.2 ? 1 : 0, r.v < 1.2 ? 7 : 9, dt)

      // ── What there is to tell ──
      if (wasOpen && !throttle && r.rpm > 6000 && sinceShut > 0.5) {
        sinceShut = 0
        events.push('shut')
      }
      if (r.standing && r.v > 1.5) {
        r.standing = false
        events.push('away')
      } else if (!r.standing && r.v < 0.1 && !throttle) {
        r.standing = true
        events.push('stopped')
      }
      waited = r.standing ? waited + dt : 0
      const now = Math.floor((r.s - BRIDGE[0]) / PLATE)
      if (now !== plate && now >= 0 && r.v > 4) events.push('joint')
      plate = now
      if (!r.photographed && r.s >= PHOTO) {
        r.photographed = true
        events.push('photo')
      }
      return events
    },
  }
}
export type Ride = ReturnType<typeof startRiding>
