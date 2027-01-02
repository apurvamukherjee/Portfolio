import type { Shot } from './stage'
import type { Riding } from './riding'
import { TOP } from './riding'
import { place } from './way'

/**
 * Whoever holds the camera. While he stands it goes round the bike and looks at it; when he leaves it falls in
 * behind him, and the faster he is the wider and the closer it gets, until it can hardly hold on.
 */

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const near = (now: number, want: number, rate: number, dt: number) => now + (want - now) * (1 - Math.exp(-rate * dt))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const DEG = Math.PI / 180

/** Three hands that never shake in step. */
const tremble = (t: number, k: number) => Math.sin(t * 61 + k * 2.1) * 0.5 + Math.sin(t * 97.3 + k * 5.3) * 0.3 + Math.sin(t * 149.7 + k) * 0.2

/** How wide it has to see so that a tall screen still has a street on both sides. */
function wide(fov: number, aspect: number, least: number) {
  const across = 2 * Math.atan(Math.tan((least * DEG) / 2) / aspect)
  return Math.min(102, Math.max(fov, across / DEG))
}

export function startView() {
  /** 1 goes round him, 0 rides behind him. */
  let round = 1
  let side = 0
  let surge = 0
  let jolt = 0
  let open = 0
  let roll = 0
  let lifted = 0
  let left: [number, number, number] | null = null
  let since = 0
  const eye: [number, number, number] = [0, 0, 0]
  const aim: [number, number, number] = [0, 0, 0]
  const shot: Shot = { eye, aim, roll: 0, fov: 56, rush: 0, fade: 1 }

  return {
    /** The joints of the bridge, a slammed gear. */
    jolt(power: number) {
      jolt = Math.min(1.6, jolt + power)
    },

    follow(r: Readonly<Riding>, dt: number, aspect: number): Shot {
      const k = clamp(r.v / TOP, 0, 1)
      const tall = aspect < 0.8 ? 1 : 0
      const leaving = r.v > 0.6 || r.s > 20
      round = near(round, leaving ? 0 : 1, leaving ? 1.5 : 3, dt)
      if (round < 0.001) round = 0
      // Pulling away it is left behind a little; on the brakes it runs up to him.
      surge = near(surge, clamp(r.pull / 10, -1.3, 1), r.pull < -3 ? 3.4 : 2, dt)
      open = near(open, k ** 1.45, 2.6, dt)
      // However quick he is, a narrow picture has to keep him in it.
      const slack = tall ? 0.35 : 1.2
      side = clamp(near(side, r.side, 3.6 + 4 * k, dt), r.side - slack, r.side + slack)
      roll = near(roll, r.lean, 4, dt)
      jolt *= Math.exp(-7.5 * dt)
      // A wheel that slides is worth a look from higher up, and so is what it left on the road.
      lifted = near(lifted, (r.slip < -0.3 && r.v > 1) || (r.held && r.standing) ? 1 : 0, r.standing ? 1.1 : 1.9, dt)

      if (r.photographed) {
        // It has its picture. It stays where it was and watches him go.
        left ??= [...eye]
        since += dt
        eye.splice(0, 3, ...left)
        eye[1] = left[1] + 0.5 * (1 - Math.exp(-since * 0.8))
        place(r.s, r.side * 0.8, 1, aim)
        return Object.assign(shot, { roll: 0, fov: wide(mix(66, 15, 1 - Math.exp(-since * 0.75)), aspect, mix(44, 12, 1 - Math.exp(-since * 0.75))), rush: 0 })
      }

      // Round him: from the front to the side with the writing on it, and back.
      const turn = 1 - (1 - round) ** 2
      const t = r.time
      const az = turn * (116 + 22 * Math.sin(t * 0.22 + 0.6)) * DEG + (1 - turn) * lifted * 21 * DEG
      const el = mix(mix(9, 6, open) + lifted * 15 + tall * 2, 8 + 3 * Math.sin(t * 0.31), turn) * DEG
      const far = mix(mix(3.35, 2.5, open) + surge * 0.42 + lifted * 2 + tall * 0.5, 3.35 + tall * 1.5, turn)
      const from = mix(0.35, 0.66, turn)
      const high = mix(1.02, 0.72, turn)
      const shake = (0.0035 + 0.026 * k * k * k + jolt * 0.03 + (r.slip < -0.3 ? 0.006 : 0)) * (1 - turn)
      const across = Math.sin(az) * Math.cos(el) * far
      place(r.s + from - Math.cos(az) * Math.cos(el) * far, side + across + tremble(t, 0) * shake, high + Math.sin(el) * far + tremble(t, 3) * shake - jolt * 0.02, eye)
      // It looks down the road, unless there is something to see where he is.
      const here = Math.max(1 - (1 - turn) ** (tall ? 11 : 4), lifted * 0.72)
      place(r.s + mix(mix(8, 15, open), from, here), mix(side * 0.94 + tremble(t, 6) * shake * 1.6, side, here), mix(mix(1.02, 1.16, open) - tall * 0.5 + tremble(t, 9) * shake * 1.6 - surge * 0.1, mix(0.45, high + tall * 0.06, turn), here), aim)
      shot.fov = mix(wide(56 + 33 * open + surge * 3, aspect, mix(37, 60, open)), wide(36, aspect, 38), turn)
      shot.roll = (-roll * 0.27 + tremble(t, 12) * shake * 0.35) * (1 - turn)
      shot.rush = clamp(open * 1.15 - 0.12, 0, 1) * (1 - turn)
      return shot
    },

    /** From the railing of the bridge: him, half turned to the lens, with everything that is written on the bike. */
    photo(r: Readonly<Riding>): Shot {
      return {
        eye: [...place(r.s + 4.1, r.side + 3.1, 0.98, [0, 0, 0])] as [number, number, number],
        aim: [...place(r.s + 0.62, r.side, 0.86, [0, 0, 0])] as [number, number, number],
        roll: -0.035,
        fov: 38,
        rush: 0,
        fade: 1,
      }
    },

    /** Straight to where it belongs behind him, for a picture that stands still. */
    settle(r: Readonly<Riding>, aspect: number) {
      round = r.s < 20 && r.v < 1 ? 1 : 0
      side = r.side
      surge = jolt = lifted = 0
      left = null
      open = clamp(r.v / TOP, 0, 1) ** 1.45
      roll = r.lean
      return this.follow(r, 0, aspect)
    },
  }
}
export type View = ReturnType<typeof startView>
