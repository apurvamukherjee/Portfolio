import { box, clamp, curve, cut, egg, join, limb, meet, mirrored, mix, outline, rod, step, turned, type Sdf, type V3 } from './sdf.ts'
import type { Part } from './bike.ts'

/** Me: full black, tucked in behind the screen. The same coat, helmet, bag and shoes as in the drawing. */
export const HIP: V3 = [0.085, 0.865, 0.26]
export const KNEE: V3 = [0.2, 0.74, 0.69]
export const ANKLE: V3 = [0.19, 0.4, 0.37]
export const SHOULDER: V3 = [0.19, 1.2, 0.66]
export const ELBOW: V3 = [0.345, 0.985, 0.76]
export const WRIST: V3 = [0.3, 0.93, 0.955]
export const WAIST: V3 = [0, 0.93, 0.25]
export const NECK: V3 = [0, 1.25, 0.72]
export const HEAD: V3 = [0, 1.385, 0.8]

const part = (name: string, stuff: string, bone: string, f: Sdf, from: V3, to: V3, cell = 0.008, error = 0.0013): Part => ({ name, stuff, f, from, to, cell, error, bone })
const lerp = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
/** Creases in cloth, deepest where it bends. */
const folds = (x: number, y: number, z: number, k: number) => k * (Math.sin(x * 90 + Math.sin(y * 50) * 1.6 + z * 30) * 0.5 + Math.sin(y * 120 - z * 70 + Math.sin(x * 60) * 1.2) * 0.5)

// ── Coat ──
const chest = join(0.06,
  egg([0, 1.13, 0.6], [0.185, 0.135, 0.17]),
  egg([0, 1.0, 0.4], [0.155, 0.125, 0.19]),
  egg([0, 0.935, 0.27], [0.158, 0.1, 0.14]),
  mirrored(egg([0.15, 1.185, 0.64], [0.09, 0.085, 0.1])),
  limb([0, 1.17, 0.63], [0, 1.26, 0.73], 0.1, 0.068))
const sleeve = mirrored(join(0.035, limb(SHOULDER, lerp(SHOULDER, ELBOW, 0.45), 0.075, 0.068), limb(lerp(SHOULDER, ELBOW, 0.4), ELBOW, 0.067, 0.058), limb(ELBOW, WRIST, 0.06, 0.04)))
const pads = mirrored(join(0.02, turned(egg([0.235, 1.215, 0.66], [0.055, 0.045, 0.062]), [0.235, 1.215, 0.66], 2, -30), egg([0.372, 0.985, 0.745], [0.034, 0.045, 0.05])))
const coatRaw = join(0.05, chest, sleeve)
const coatBody: Sdf = (x, y, z) => {
  const d = coatRaw(x, y, z)
  if (d > 0.04) return d
  const ax = Math.abs(x)
  const elbow = Math.exp(-(((ax - ELBOW[0]) ** 2 + (y - ELBOW[1]) ** 2 + (z - ELBOW[2]) ** 2) / 0.006))
  const waist = Math.exp(-((y - 0.95) ** 2 + (z - 0.3) ** 2) / 0.02)
  const pit = Math.exp(-(((ax - 0.16) ** 2 + (y - 1.1) ** 2 + (z - 0.58) ** 2) / 0.008))
  return d + folds(x, y, z, 0.0022 + 0.0045 * elbow + 0.003 * waist + 0.003 * pit)
}
// Piping along the sleeves and a seam over the shoulders, cut in
const seam = mirrored((x, y, z) => Math.abs(z - 0.56 - 0.35 * (x - 0.1)) - 0.0035)
const coat = cut(0.004, join(0.012, coatBody, pads), (x, y, z) => Math.max(seam(x, y, z), -0.006 - coatRaw(x, y, z), 1.06 - y))
const hem: Sdf = (x, y, z) => {
  // the wide elastic band at the waist
  const c: V3 = [0, 0.9, 0.2]
  const n: V3 = [0, 0.62, 0.78]
  const t = (y - c[1]) * n[1] + (z - c[2]) * n[2]
  const u = egg([0, 0.92, 0.25], [0.168, 0.118, 0.15])(x, y, z)
  return meet(u, Math.abs(t) - 0.03, 0.01)
}
const collar = (() => {
  const a: V3 = [0, 1.215, 0.68], b: V3 = [0, 1.3, 0.755]
  return cut(0.004, rod(a, b, 0.078, 0.012), rod([0, 1.27, 0.73], [0, 1.36, 0.81], 0.062))
})()
const cuffs = mirrored(rod(lerp(ELBOW, WRIST, 0.72), lerp(ELBOW, WRIST, 0.9), 0.049, 0.008))

// ── Gloves ──
const fist = mirrored((() => {
  const c: V3 = [0.298, 0.915, 1.0]
  const palm = turned(box(c, [0.046, 0.036, 0.044], 0.028), c, 1, -20)
  const knuckles = [0, 1, 2, 3].map((i) => limb([0.262 + i * 0.026, 0.922 + i * 0.002, 1.032 - i * 0.01], [0.262 + i * 0.026, 0.882, 1.038 - i * 0.01], 0.0155, 0.013))
  const thumb = limb([0.255, 0.9, 0.985], [0.245, 0.878, 1.02], 0.016, 0.013)
  return join(0.012, palm, ...knuckles, thumb, limb(WRIST, c, 0.04, 0.034))
})())
const knuckleGuard = mirrored(turned(egg([0.3, 0.945, 1.018], [0.045, 0.014, 0.026]), [0.3, 0.945, 1.018], 1, -20))

// ── Legs ──
const jeansRaw = join(0.05,
  egg([0, 0.865, 0.24], [0.15, 0.1, 0.13]),
  mirrored(join(0.05, limb(HIP, lerp(HIP, KNEE, 0.5), 0.102, 0.088), limb(lerp(HIP, KNEE, 0.5), KNEE, 0.088, 0.066), limb(KNEE, lerp(KNEE, ANKLE, 0.4), 0.065, 0.062), limb(lerp(KNEE, ANKLE, 0.4), [0.19, 0.42, 0.39], 0.062, 0.05))))
const jeans: Sdf = (x, y, z) => {
  const d = jeansRaw(x, y, z)
  if (d > 0.04) return d
  const ax = Math.abs(x)
  const knee = Math.exp(-(((ax - KNEE[0]) ** 2 + (y - KNEE[1]) ** 2 + (z - KNEE[2] + 0.05) ** 2) / 0.008))
  const foot = Math.exp(-((y - 0.45) ** 2) / 0.004)
  return d + folds(x * 0.8, y * 0.9, z, 0.002 + 0.005 * knee + 0.005 * foot)
}
// ── High-tops, my own ──
const shoe = (f: (x: number, y: number, z: number) => number): Sdf => mirrored((x, y, z) => {
  // toe down and a little out on the peg
  const c: V3 = [0.2, 0.33, 0.44]
  const s = Math.sin(0.16), k = Math.cos(0.16)
  const dy = y - c[1], dz = z - c[2]
  return f(x - c[0], dy * k + dz * s, dz * k - dy * s)
})
const soleHalf = curve([-0.12, 0.03], [-0.08, 0.037], [0.02, 0.036], [0.09, 0.047], [0.15, 0.04], [0.18, 0.018])
const sole = shoe((x, y, z) => meet(Math.max(Math.abs(x) - soleHalf(z), z - 0.178, -0.125 - z), Math.abs(y - 0.008) - 0.019, 0.008))
const upper = shoe((x, y, z) => {
  const top = curve([-0.12, 0.15], [-0.05, 0.16], [0.0, 0.135], [0.05, 0.085], [0.12, 0.06], [0.175, 0.03])(z)
  return meet(Math.max(Math.abs(x) - soleHalf(z) * mix(1, 0.86, clamp(y / 0.14, 0, 1)) + 0.002, z - 0.172, -0.116 - z), Math.abs(y - top / 2) - top / 2, 0.02)
})
const ankle = shoe((x, y, z) => { const q = Math.hypot(x, z + 0.06) - 0.049 - 0.006 * Math.sin(y * 50); return meet(q, Math.abs(y - 0.15) - 0.03, 0.014) })
const toe = shoe((x, y, z) => Math.max(meet(Math.abs(x) - soleHalf(z) - 0.0015, Math.abs(y - 0.03) - 0.034, 0.014), 0.1 - z, z - 0.176))
const strap = shoe((x, y, z) => meet(Math.abs(x) - soleHalf(z) * 0.93 - 0.003, Math.max(Math.abs(y - 0.118 + (z + 0.02) * 0.45) - 0.016, Math.abs(z + 0.02) - 0.07), 0.003))

// ── Helmet: long, sharp, a wing at the back ──
const H = HEAD
const shellRaw = join(0.03, egg(H, [0.128, 0.142, 0.158]), egg([0, H[1] - 0.085, H[2] + 0.075], [0.09, 0.062, 0.095]), egg([0, H[1] + 0.035, H[2] - 0.05], [0.112, 0.105, 0.135]))
const neckHole = egg([0, H[1] - 0.18, H[2] - 0.035], [0.1, 0.1, 0.115])
const visorZone: Sdf = (x, y, z) => {
  const a = Math.atan2(Math.abs(x), z - H[2] + 0.02)
  const up = y - H[1]
  const top = 0.062 - 0.02 * a, low = -0.048 + 0.022 * a
  return Math.max((up - top) * 0.9, (low - up) * 0.9, (a - 1.32) * 0.11)
}
// Ridges that run from the brow to the wing
const ridge = mirrored((x, y, z) => limb([0.035, H[1] + 0.122, H[2] + 0.05], [0.06, H[1] + 0.105, H[2] - 0.13], 0.012, 0.02)(x, y, z))
const wingSide = outline([[H[2] - 0.005, H[1] + 0.126], [H[2] - 0.08, H[1] + 0.134], [H[2] - 0.15, H[1] + 0.131], [H[2] - 0.215, H[1] + 0.116], [H[2] - 0.262, H[1] + 0.094], [H[2] - 0.258, H[1] + 0.086], [H[2] - 0.2, H[1] + 0.082], [H[2] - 0.155, H[1] + 0.066], [H[2] - 0.13, H[1] + 0.03], [H[2] - 0.05, H[1] + 0.07]])
const wing: Sdf = (x, y, z) => {
  const s = wingSide(z + 0.35 * Math.abs(x), y + 0.35 * x * x)
  return meet(s * 0.92, Math.abs(x) - curve([H[2] - 0.27, 0.052], [H[2] - 0.16, 0.078], [H[2], 0.03])(z), 0.006)
}
// Split down the middle, so it reads as two blades from behind
const split: Sdf = (x, y, z) => Math.max(Math.abs(x) - 0.009, z - (H[2] - 0.13))
const vents = mirrored(turned(box([0.05, H[1] + 0.005, H[2] - 0.172], [0.022, 0.006, 0.03], 0.004), [0.05, H[1], H[2] - 0.17], 2, 18))
const shell = cut(0.005, join(0.012, shellRaw, ridge), neckHole, (x, y, z) => Math.max(visorZone(x, y, z), -0.014 - shellRaw(x, y, z)), vents)
const visor: Sdf = (x, y, z) => Math.max(shellRaw(x, y, z) + 0.0035, -shellRaw(x, y, z) - 0.02, visorZone(x, y, z) + 0.0015)
const wings = cut(0.004, wing, split)
const roll: Sdf = (x, y, z) => {
  const t = clamp(Math.atan2(x, z - H[2] + 0.03), -3.15, 3.15)
  void t
  const q = Math.hypot(x / 0.95, (z - H[2] + 0.03) / 1.1) - 0.088
  return Math.hypot(q, y - H[1] + 0.118) - 0.02
}
const eyes = mirrored((() => {
  const f = outline([[0.014, -0.004], [0.032, -0.02], [0.056, -0.016], [0.07, 0.02], [0.04, 0.004]])
  return (x: number, y: number, z: number) => Math.max(f(x, y - H[1] - 0.004), Math.abs(shellRaw(x, y, z)) - 0.0035, H[2] - z)
})())

// ── Bag ──
const B: V3 = [0, 1.155, 0.395]
const BAG = 35
const inBag = (f: Sdf): Sdf => turned((x, y, z) => f(x - B[0], y - B[1], z - B[2]), B, 0, BAG)
const bagHalf = curve([-0.21, 0.115], [-0.12, 0.138], [0.05, 0.14], [0.17, 0.118], [0.215, 0.09])
const bagBody = inBag((x, y, z) => meet(meet(Math.abs(y) - 0.205, Math.abs(z + 0.005 - 0.3 * x * x) - 0.075 + 0.02 * step(0.05, 0.2, y), 0.035), Math.abs(x) - bagHalf(y), 0.035))
const pocket = inBag((x, y, z) => meet(meet(Math.abs(y + 0.07) - 0.105, Math.abs(z + 0.082) - 0.022, 0.014), Math.abs(x) - 0.105, 0.016))
const flap = inBag((x, y, z) => meet(meet(Math.abs(y - 0.125) - 0.062, Math.abs(z + 0.066 - 0.4 * (y - 0.1)) - 0.02, 0.012), Math.abs(x) - 0.1, 0.016))
const bag = join(0.012, bagBody, pocket, flap)
const handle = inBag((x, y, z) => Math.hypot(Math.hypot(x, y - 0.205) - 0.026, z - 0.03) - 0.006)
const straps = mirrored(inBag((x, y, z) => {
  const q = Math.hypot(y * 0.9, z - 0.13) - 0.17
  return Math.max(Math.hypot(q, 0) - 0.006, Math.abs(Math.abs(x) - 0.105) - 0.02, -0.02 - z)
}))
const buckles = mirrored(inBag((x, y, z) => box([0.139, -0.03, -0.02], [0.008, 0.007, 0.07], 0.003)(x, y, z)))
const bars = inBag((x, y, z) => Math.min(box([-0.075, -0.045, -0.1045], [0.007, 0.028, 0.003], 0.002)(x, y, z), box([-0.053, -0.045, -0.1045], [0.007, 0.028, 0.003], 0.002)(x, y, z)))
const clip = inBag(box([0.07, -0.135, -0.108], [0.011, 0.016, 0.006], 0.004))

const M = (x: number, y0: number, z0: number): V3 => [-x, y0, z0]
export const RIDER: Part[] = [
  part('coat', 'coat', 'coat', coat, M(0.44, 0.8, 0.06), [0.44, 1.34, 1.0], 0.0085, 0.0013),
  part('hem', 'rib', 'hip', hem, M(0.19, 0.76, 0.06), [0.19, 1.06, 0.42], 0.008),
  part('collar', 'rib', 'back', collar, M(0.1, 1.15, 0.6), [0.1, 1.36, 0.85], 0.007),
  part('cuffs', 'rib', 'fore', cuffs, M(0.38, 0.86, 0.84), [0.38, 1.02, 0.99], 0.007),
  part('gloves', 'glove', 'hand', fist, M(0.37, 0.84, 0.92), [0.37, 0.98, 1.09], 0.0055, 0.0009),
  part('knuckles', 'carbon', 'hand', knuckleGuard, M(0.36, 0.92, 0.97), [0.36, 0.97, 1.06], 0.0055),
  part('jeans', 'jeans', 'legs', jeans, M(0.3, 0.34, 0.06), [0.3, 1.0, 0.8], 0.0085, 0.0013),
  part('soles', 'sole', 'shin', sole, M(0.27, 0.26, 0.28), [0.27, 0.4, 0.66], 0.006),
  part('uppers', 'shoe', 'shin', upper, M(0.27, 0.27, 0.28), [0.27, 0.52, 0.66], 0.0065),
  part('ankles', 'flame', 'shin', ankle, M(0.27, 0.42, 0.28), [0.27, 0.56, 0.48], 0.0065),
  part('toes', 'shoeDark', 'shin', toe, M(0.27, 0.27, 0.5), [0.27, 0.42, 0.66], 0.006),
  part('laces', 'shoeDark', 'shin', strap, M(0.27, 0.36, 0.34), [0.27, 0.52, 0.56], 0.0055),
  part('helmet', 'helmet', 'head', shell, M(0.16, 1.2, 0.6), [0.16, 1.56, 1.0], 0.0065, 0.0009),
  part('wing', 'carbon', 'head', wings, M(0.1, 1.38, 0.5), [0.1, 1.54, 0.84], 0.0035, 0.0006),
  part('visor', 'visor', 'head', visor, M(0.15, 1.3, 0.72), [0.15, 1.48, 1.0], 0.006, 0.0009),
  part('eyes', 'eyes', 'head', eyes, M(0.09, 1.35, 0.85), [0.09, 1.43, 0.99], 0.0035, 0.0006),
  part('roll', 'rib', 'head', roll, M(0.13, 1.22, 0.62), [0.13, 1.31, 0.92], 0.007),
  part('bag', 'bag', 'back', bag, M(0.17, 0.9, 0.16), [0.17, 1.4, 0.62], 0.0075, 0.0012),
  part('handle', 'strap', 'back', handle, M(0.05, 1.26, 0.44), [0.05, 1.4, 0.58], 0.004, 0.0007),
  part('straps', 'strap', 'back', straps, M(0.15, 0.98, 0.3), [0.15, 1.34, 0.8], 0.006),
  part('buckles', 'strap', 'back', buckles, M(0.17, 1.0, 0.28), [0.17, 1.24, 0.5], 0.005),
  part('reflectors', 'orange', 'back', bars, M(0.1, 1.0, 0.2), [-0.03, 1.2, 0.42], 0.0035, 0.0006),
  part('clip', 'clip', 'back', clip, [0.03, 0.9, 0.12], [0.12, 1.12, 0.42], 0.0035, 0.0006),
]
