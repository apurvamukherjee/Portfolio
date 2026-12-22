/**
 * How a project's book opens, as plain functions of time with no DOM in them. `useBookMotion`
 * samples these into Web Animations, so the browser plays them off the main thread, and closing
 * is the same animations run backwards from wherever they are.
 *
 * Every pose ends at the element's resting CSS, so the animations can be dropped once the book is
 * open and the spread goes back to being an ordinary flat page.
 */

export interface Pose {
  transform?: string
  opacity?: number
  clipPath?: string
}

export interface Track {
  /** Matches `data-part` in the markup. */
  part: string
  from: number
  to: number
  /** Keyframes sampled between `from` and `to`. */
  steps: number
  at: (t: number) => Pose
}

/** Where the book starts, measured from where its spine will rest: a slot on the shelf, or a photo on the board. */
export interface Start {
  kind: 'shelf' | 'card'
  x: number
  y: number
  scaleX: number
  scaleY: number
  scaleZ: number
  /** Degrees the photo hangs at on the board. */
  tilt: number
}

export interface BookGeometry {
  pageW: number
  pageH: number
  viewportW: number
  /** Two facing pages. Otherwise one page fills the screen and the cover swings off its left side. */
  wide: boolean
  leaves: number
  /** Hinged strips per leaf: what lets a page curl. */
  strips: number
  start: Start
}

export type Ink = 'rise' | 'stamp' | 'print' | 'photo' | 'tape'

/** When everything has come to rest. */
export const OPEN_MS = 1700
/** Closing plays the same thing this much faster. */
export const CLOSE_RATE = 2
/** A tap or key hurries the opening along at this rate instead of cutting to the end. */
export const SKIP_RATE = 7

const PULL = [0, 170] as const
const FLY = [100, 560] as const
const COVER = [460, 990] as const
const SLIDE = [480, 1000] as const
const LEAF_FROM = [565, 655, 740, 810]
const LEAF_FOR = [520, 485, 460, 440]

/** Book thickness, and the gap that keeps stacked sheets from fighting for the same pixels. */
export const THICK = 46
const SHEET = 0.7
const SHELF_TURN = 24

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const seg = (t: number, [a, b]: readonly [number, number]) => clamp((t - a) / (b - a))
const lerp = (a: number, b: number, p: number) => a + (b - a) * p
const smooth = (p: number) => p * p * (3 - 2 * p)
const easeOut = (p: number) => 1 - (1 - p) ** 3
const easeInOut = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2)
const steep = (p: number) => (p < 0.5 ? 16 * p ** 5 : 1 - (2 - 2 * p) ** 5 / 2)
const hump = (p: number) => Math.sin(Math.PI * p)
const rad = (deg: number) => (deg * Math.PI) / 180
const n = (v: number) => Math.round(v * 1000) / 1000

const leafWindow = (i: number) => [LEAF_FROM[i], LEAF_FROM[i] + LEAF_FOR[i]] as const

/** The moment the last leaf comes down, and the left page is there to be printed on. */
export const leftLands = (g: BookGeometry) => leafWindow(g.leaves - 1)[1]
/** The moment the last leaf is out of the way of the right page. */
export const rightClears = (g: BookGeometry) => leafWindow(g.leaves - 1)[0] + LEAF_FOR[g.leaves - 1] * 0.36

function bookAt(g: BookGeometry, t: number): Pose {
  const { start, pageW, viewportW, wide } = g
  const pull = easeOut(seg(t, PULL))
  const flown = seg(t, FLY)
  const fly = easeInOut(flown)
  const open = easeInOut(seg(t, SLIDE))

  // Closed, it hangs in the middle of the screen a little smaller; opening slides the spine over.
  const closedScale = wide ? 0.9 : 0.76
  const closedX = wide ? (-pageW * closedScale) / 2 : (viewportW - pageW * closedScale) / 2
  const grown = lerp(closedScale, 1, open)

  const x = lerp(lerp(start.x, closedX, fly), 0, open)
  const y = lerp(start.y, 0, fly) - 46 * hump(flown)
  // The view draws back while the boards and leaves stand up, so their tops stay on screen.
  const room = smooth(seg(t, [440, 700])) * (1 - smooth(seg(t, [980, 1240])))
  const z = 64 * pull * (1 - fly) + 130 * hump(flown) - 230 * room

  // Tipped out by the head of the spine, or lifted off the board from its bottom edge.
  const tip = (start.kind === 'shelf' ? -13 : 20) * pull * (1 - fly)
  // Then laid back, as if it had been put down on the desk under the lamp.
  const lay = 15 * smooth(seg(t, [270, 580])) * (1 - smooth(seg(t, [800, 1240])))

  const turn =
    start.kind === 'shelf'
      ? lerp(lerp(SHELF_TURN, -20, smooth(seg(t, [40, 370]))), 0, smooth(seg(t, [330, 690])))
      : lerp(180, 0, smooth(seg(t, [60, 580])))
  const roll = start.tilt * (1 - fly) - (start.kind === 'shelf' ? 3 : 5) * hump(flown)

  const sx = lerp(start.scaleX, 1, fly) * lerp(1, grown, fly)
  const sy = lerp(start.scaleY, 1, fly) * lerp(1, grown, fly)
  const sz = lerp(start.scaleZ, 1, fly) * lerp(1, grown, fly)

  return {
    transform: `translate3d(${n(x)}px, ${n(y)}px, ${n(z)}px) rotateZ(${n(roll)}deg) rotateX(${n(tip + lay)}deg) rotateY(${n(turn)}deg) scale3d(${n(sx)}, ${n(sy)}, ${n(sz)})`,
  }
}

/** Closed at 0, flat open at -180, with one small knock as the board meets the desk. */
export function coverAngle(t: number): number {
  const p = seg(t, COVER)
  const swing = clamp(p / 0.86)
  const knock = p > 0.86 ? 5 * hump((p - 0.86) / 0.14) : 0
  return -180 * easeInOut(swing) + knock
}

/**
 * A turning page is pulled by its free edge, so the edge sets off first and settles last while
 * the part at the spine follows in between. The difference between the two is the curl.
 */
function leafAngles(i: number, t: number) {
  const p = seg(t, leafWindow(i))
  const edge = -180 * lerp(p, smooth(p), 0.35)
  const root = -180 * steep(p)
  return { p, edge, root }
}

/** Angle of the leaf at `at`, from 0 at the spine to 1 at its free edge. Stiffer at the spine, where the binding holds it. */
function curlAt(i: number, at: number, t: number): number {
  const { edge, root } = leafAngles(i, t)
  return lerp(root, edge, at ** 0.85)
}

/** How much light a sheet loses as it turns away from the lamp above the desk. */
const shadeAt = (angle: number, strength: number) => n(strength * Math.sin(rad(Math.min(180, Math.abs(angle)))) ** 1.3)

export function ink(kind: Ink, p: number): Pose {
  const e = easeOut(p)
  switch (kind) {
    case 'rise':
      return { opacity: n(smooth(clamp(p * 1.4))), transform: `translate3d(0px, ${n(14 * (1 - e))}px, 0px)` }
    case 'stamp': {
      const hit = p < 0.6 ? lerp(1.9, 0.95, (p / 0.6) ** 2) : lerp(0.95, 1, smooth((p - 0.6) / 0.4))
      return { opacity: n(clamp(p * 2.6)), transform: `rotate(-2.5deg) scale(${n(hit)})` }
    }
    case 'print':
      return { clipPath: `inset(-15% ${n(lerp(100, -5, easeInOut(p)))}% -25% -5%)` }
    case 'photo':
      return {
        opacity: n(clamp(p * 3)),
        transform: `translate3d(${n(34 * (1 - e))}px, ${n(-52 * (1 - e))}px, 0px) rotate(${n(lerp(8, -0.7, e) - 1.2 * hump(p) * p)}deg) scale(${n(lerp(1.16, 1, e))})`,
      }
    case 'tape':
      return { opacity: n(clamp(p * 4)), transform: `rotate(var(--r, 0deg)) scale(${n(lerp(0.2, 1, e))}, 1)` }
  }
}

export const INK_MS: Record<Ink, number> = { rise: 300, stamp: 230, print: 290, photo: 400, tape: 150 }

/** Everything that moves apart from the ink, which is timed from the markup. */
export function bookTracks(g: BookGeometry): Track[] {
  const { pageW, wide, leaves, strips, start } = g
  const lands = leftLands(g)
  const last = leaves - 1
  const tracks: Track[] = [
    { part: 'backdrop', from: 0, to: 420, steps: 8, at: (t) => ({ opacity: n(smooth(seg(t, [0, 420]))) }) },
    { part: 'lamp', from: 200, to: 800, steps: 8, at: (t) => ({ opacity: n(smooth(seg(t, [200, 800]))) }) },
    { part: 'book', from: 0, to: 1240, steps: 50, at: (t) => bookAt(g, t) },
    {
      // The book's shadow on the desk: small and far off while it flies, wide and close once it lies open.
      part: 'shadow',
      from: 60,
      to: SLIDE[1],
      steps: 26,
      at: (t) => {
        const fly = easeInOut(seg(t, FLY))
        const open = easeInOut(seg(t, SLIDE))
        const x = lerp(lerp(start.x, 0, fly), 0, open)
        const spread = lerp(0.52, 1, open) * lerp(start.scaleY, 1, fly)
        return {
          opacity: n(smooth(seg(t, [60, FLY[1]]))),
          transform: `translate3d(${n(x)}px, ${n(lerp(start.y, 0, fly) + 70 * hump(seg(t, FLY)))}px, 0px) scale(${n(wide ? spread : lerp(start.scaleY, 1, fly))}, ${n(lerp(start.scaleY, 1, fly))})`,
        }
      },
    },
    {
      // Light sliding over the cloth as the book turns under the bulb.
      part: 'sweep',
      from: 80,
      to: 620,
      steps: 12,
      at: (t) => ({ transform: `translate3d(${n(lerp(-120, 120, smooth(seg(t, [80, 620]))))}%, 0px, 0px)` }),
    },
    { part: 'foil', from: 180, to: 500, steps: 6, at: (t) => ({ opacity: n(smooth(seg(t, [180, 500]))) }) },
    {
      part: 'cover',
      from: COVER[0],
      to: COVER[1],
      steps: 32,
      at: (t) => {
        const a = coverAngle(t)
        // On top of the leaves to begin with, under them once they have followed it over.
        const z = lerp(SHEET * (leaves + 2), -SHEET, clamp(-a / 180))
        return { transform: `translate3d(0px, 0px, ${n(z)}px) rotateY(${n(a)}deg)` }
      },
    },
    {
      part: 'cover-shade',
      from: COVER[0],
      to: COVER[1],
      steps: 16,
      at: (t) => ({ opacity: shadeAt(coverAngle(t), 0.62) }),
    },
    {
      part: 'endpaper-shade',
      from: COVER[0],
      to: COVER[1],
      steps: 16,
      at: (t) => ({ opacity: shadeAt(coverAngle(t), 0.5) }),
    },
    {
      // The spine flexes: it is a wall while the book is shut and lies under the pages once it's open.
      part: 'spine',
      from: COVER[0] + 60,
      to: COVER[1],
      steps: 18,
      at: (t) => {
        const p = smooth(seg(t, [COVER[0] + 60, COVER[1]]))
        return { transform: `translate3d(0px, 0px, ${n(-8 * p)}px) rotateY(${n(lerp(-90, 0, p))}deg)` }
      },
    },
    {
      // The thickness of the block sinks into the desk so nothing jumps when the book turns flat.
      part: 'block',
      from: 820,
      to: 1240,
      steps: 12,
      at: (t) => ({ transform: `scale3d(1, 1, ${n(lerp(1, 0.02, smooth(seg(t, [820, 1240]))))})` }),
    },
    {
      // Takes over from the turned cover and leaves at the moment the last leaf hides the change.
      part: 'left',
      from: lands - 1,
      to: lands,
      steps: 1,
      at: (t) => ({ opacity: t >= lands ? 1 : 0, transform: `translate3d(0px, 0px, ${n(SHEET * (leaves + 2))}px)` }),
    },
    {
      part: 'cast-right',
      from: leafWindow(0)[0],
      to: rightClears(g) + 80,
      steps: 14,
      at: (t) => {
        const a = (leafAngles(last, t).edge + leafAngles(last, t).root) / 2
        const lifted = clamp(-a / 90)
        return { opacity: n(0.75 * (1 - lifted ** 2)), transform: `scaleX(${n(Math.max(0.06, Math.cos(rad(lifted * 90))))})` }
      },
    },
    {
      part: 'cast-left',
      from: leafWindow(0)[0] + LEAF_FOR[0] * 0.4,
      to: lands,
      steps: 16,
      at: (t) => {
        const a = (leafAngles(last, t).edge + leafAngles(last, t).root) / 2
        const down = clamp((-a - 80) / 100)
        return {
          opacity: n(0.6 * hump(Math.sqrt(down))),
          transform: `translate3d(0px, 0px, ${n(SHEET * leaves)}px) scaleX(${n(Math.max(0.06, down))})`,
        }
      },
    },
    {
      part: 'ribbon',
      from: 1060,
      to: OPEN_MS,
      steps: 22,
      at: (t) => {
        const p = seg(t, [1060, OPEN_MS])
        const drop = easeOut(clamp(p / 0.45))
        return {
          opacity: n(clamp(p * 8)),
          transform: `rotate(${n(9 * Math.cos(p * Math.PI * 3) * (1 - p) ** 2)}deg) scale(1, ${n(lerp(0.12, 1, drop))})`,
        }
      },
    },
  ]

  for (let i = 0; i < leaves; i++) {
    const [from, to] = leafWindow(i)
    tracks.push(
      { part: `front-${i}`, from, to, steps: 10, at: (t) => ({ opacity: shadeAt(curlAt(i, 0.5, t), 0.4) }) },
      { part: `back-${i}`, from, to, steps: 10, at: (t) => ({ opacity: shadeAt(curlAt(i, 0.5, t), 0.3) }) },
    )
    for (let k = 0; k < strips; k++) {
      const angle = (t: number, strip = k) => curlAt(i, (strip + 0.5) / strips, t)
      tracks.push({
        part: `leaf-${i}-${k}`,
        from,
        to,
        steps: 20,
        at: (t) => {
          const a = angle(t)
          if (k > 0) return { transform: `rotateY(${n(a - angle(t, k - 1))}deg)` }
          // First off the right-hand pile, so last-but-one on the left-hand one.
          const z = lerp(SHEET * (leaves - i), SHEET * (i + 1), clamp(-a / 180))
          return { transform: `translate3d(0px, 0px, ${n(z)}px) rotateY(${n(a)}deg)` }
        },
      })
      // Each strip is shaded from the light at its own two hinges, so the folds don't show as bands.
      for (const [hinge, at] of [['in', k / strips], ['out', (k + 1) / strips]] as const) {
        tracks.push(
          { part: `front-${i}-${k}-${hinge}`, from, to, steps: 10, at: (t) => ({ opacity: shadeAt(curlAt(i, at, t), 0.46) }) },
          { part: `back-${i}-${k}-${hinge}`, from, to, steps: 10, at: (t) => ({ opacity: shadeAt(curlAt(i, at, t), 0.36) }) },
        )
      }
    }
  }

  // Dust knocked loose from the gutter, drifting up into the light.
  for (let i = 0; i < MOTES; i++) {
    const r = (k: number) => ((Math.sin((i + 1) * 12.9898 * k) * 43758.5453) % 1 + 1) % 1
    const from = 620 + r(1) * 260
    const to = Math.min(OPEN_MS, from + 620 + r(2) * 260)
    const dx = (r(3) - 0.5) * pageW * 0.8
    const dy = -(60 + r(4) * 190)
    tracks.push({
      part: `mote-${i}`,
      from,
      to,
      steps: 10,
      at: (t) => {
        const p = seg(t, [from, to])
        return {
          opacity: n(0.85 * hump(p)),
          transform: `translate3d(${n(dx * easeOut(p))}px, ${n(dy * easeOut(p))}px, 0px)`,
        }
      },
    })
  }

  return tracks
}

export const MOTES = 12
