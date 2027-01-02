import { both, box, curve, cut, egg, join, limb, meet, mirrored, mix, outline, rod, turned, type Sdf, type V3 } from './sdf.ts'
import type { Part } from './bike.ts'

/** The traffic. z is forward, 0 under the middle of it. Wheels are part of the body: nobody gets close enough to see them stand still. */
const part = (name: string, stuff: string, f: Sdf, from: V3, to: V3, cell: number, error = cell * 0.16): Part => ({ name, stuff, f, from, to, cell, error })
const slab = (side: (z: number, y: number) => number, half: (z: number, y: number) => number, round: number): Sdf => (x, y, z) => meet(side(z, y), Math.abs(x) - half(z, y), round)
const wheels = (track: number, zs: number[], r: number, wide: number): Sdf => mirrored((x, y, z) => Math.min(...zs.map((c) => rod([track - wide / 2, r, c], [track + wide / 2, r, c], r, 0.03)(x, y, z))))
const caps = (track: number, zs: number[], r: number, wide: number): Sdf => mirrored((x, y, z) => Math.min(...zs.map((c) => egg([track + wide / 2, r, c], [0.035, r * 0.58, r * 0.58])(x, y, z))))
const arches = (track: number, zs: number[], r: number): Sdf => mirrored((x, y, z) => Math.min(...zs.map((c) => rod([track - 0.25, r, c], [track + 0.4, r, c], r * 1.16, 0.02)(x, y, z))))
void mix

// ── The Ambassador: round shoulders, a tall cabin, 4.3 metres of it ──
const ambHull = outline([[-2.14, 0.42], [-2.16, 0.74], [-1.98, 0.95], [-1.3, 1.02], [-0.6, 1.04], [0.6, 1.04], [1.2, 1.02], [1.75, 0.96], [2.05, 0.82], [2.14, 0.62], [2.12, 0.36], [1.6, 0.28], [-1.6, 0.28]])
const ambCabin = outline([[-1.42, 1.0], [-1.16, 1.34], [-0.82, 1.5], [-0.2, 1.56], [0.34, 1.52], [0.6, 1.4], [0.96, 1.0]])
const ambHalf = curve([-2.16, 0.62], [-1.9, 0.74], [-1.0, 0.8], [0.6, 0.8], [1.5, 0.74], [1.95, 0.66], [2.14, 0.52])
const ambBody = join(0.07, slab(ambHull, (z, y) => ambHalf(z) * curve([0.25, 0.92], [0.55, 1], [0.85, 0.99], [1.05, 0.9])(y), 0.16), slab(ambCabin, (_, y) => curve([1.0, 0.72], [1.3, 0.64], [1.56, 0.5])(y), 0.14), mirrored(egg([0.6, 0.72, 1.62], [0.2, 0.26, 0.5])), mirrored(egg([0.62, 0.66, -1.5], [0.18, 0.3, 0.56])))
const pane = (pts: [number, number][]) => outline(pts)
const sideGlass = pane([[-1.06, 1.08], [-0.94, 1.32], [-0.66, 1.43], [-0.1, 1.46], [-0.1, 1.08]])
const sideGlass2 = pane([[-0.02, 1.08], [-0.02, 1.46], [0.3, 1.43], [0.5, 1.34], [0.72, 1.08]])
const glassHole: Sdf = mirrored((x, y, z) => Math.max(Math.min(sideGlass(z, y), sideGlass2(z, y)), 0.4 - x))
const rearHole: Sdf = (x, y, z) => Math.max(Math.abs(x) - 0.48, Math.abs(y - 1.27) - 0.14, z + 0.9)
const windHole: Sdf = (x, y, z) => Math.max(Math.abs(x) - 0.56, Math.abs(y - 1.26) - 0.16, 0.48 - z)
const amb = cut(0.015, ambBody, arches(0.66, [-1.24, 1.26], 0.32), (x, y, z) => Math.max(Math.min(glassHole(x, y, z), rearHole(x, y, z), windHole(x, y, z)), -0.035 - ambBody(x, y, z)))
const ambGlass = both((x, y, z) => ambBody(x, y, z) + 0.022, (x, y, z) => Math.max(1.0 - y, y - 1.47, -ambBody(x, y, z) - 0.08))
const TAXI: Part[] = [
  part('body', 'yellow', amb, [-0.9, 0.2, -2.25], [0.9, 1.65, 2.25], 0.034),
  part('glass', 'glass', ambGlass, [-0.8, 0.98, -1.5], [0.8, 1.5, 1.05], 0.045),
  part('tyres', 'rubber', wheels(0.66, [-1.24, 1.26], 0.32, 0.17), [-0.8, 0, -1.6], [0.8, 0.66, 1.6], 0.035),
  part('caps', 'chrome', caps(0.66, [-1.24, 1.26], 0.32, 0.17), [-0.82, 0.1, -1.5], [0.82, 0.55, 1.5], 0.025),
  part('bumpers', 'chrome', join(0.02, (x, y, z) => meet(Math.abs(y - 0.44) - 0.055, Math.max(Math.abs(Math.abs(z) - 2.2 + 0.16 * x * x) - 0.03, Math.abs(x) - 0.8), 0.02), mirrored(box([0.3, 0.46, -2.21], [0.03, 0.1, 0.04], 0.015))), [-0.84, 0.32, -2.3], [0.84, 0.6, 2.3], 0.026),
  part('grille', 'chrome', (x, y, z) => Math.max(meet(Math.abs(y - 0.68) - 0.11, Math.abs(x) - 0.34, 0.06), Math.abs(z - 2.12) - 0.04, Math.sin(y * 150) * 0.01), [-0.4, 0.54, 2.05], [0.4, 0.82, 2.2], 0.022),
  part('eyes', 'lamp', mirrored(egg([0.58, 0.78, 2.03], [0.095, 0.095, 0.06])), [-0.7, 0.66, 1.95], [0.7, 0.9, 2.12], 0.018),
  part('tails', 'stop', mirrored(join(0.01, egg([0.6, 0.72, -2.1], [0.055, 0.1, 0.05]))), [-0.68, 0.6, -2.18], [0.68, 0.84, -2.02], 0.016),
  part('sign', 'lamp', box([0, 1.64, -0.1], [0.19, 0.065, 0.07], 0.02), [-0.22, 1.55, -0.2], [0.22, 1.72, 0], 0.022),
  part('plate', 'plate', box([0, 0.6, -2.17], [0.19, 0.055, 0.012], 0.006), [-0.22, 0.52, -2.2], [0.22, 0.68, -2.14], 0.018),
  part('line', 'blue', mirrored((x, y, z) => Math.max(Math.abs(ambBody(x, y, z)) - 0.006, Math.abs(y - 0.72) - 0.022, Math.abs(z) - 1.9)), [-0.84, 0.69, -1.95], [0.84, 0.75, 1.95], 0.017, 0.006),
]

// ── The auto: three wheels, green below, yellow hood ──
const autoTub = slab(outline([[-1.32, 0.32], [-1.34, 0.86], [-0.3, 0.9], [-0.2, 0.52], [0.52, 0.5], [0.72, 0.94], [1.02, 0.88], [1.3, 0.5], [1.22, 0.32], [0.6, 0.28], [-0.7, 0.26]]), (z) => curve([-1.34, 0.6], [-0.6, 0.65], [0.3, 0.6], [0.8, 0.44], [1.3, 0.2])(z), 0.09)
const autoHood = slab(outline([[-1.34, 0.84], [-1.3, 1.5], [-1.1, 1.66], [0.3, 1.68], [0.62, 1.6], [0.86, 0.98], [0.8, 0.92], [0.55, 1.5], [0.2, 1.56], [-0.3, 1.56], [-0.34, 0.84]]), (_, y) => curve([0.8, 0.63], [1.3, 0.62], [1.68, 0.5])(y), 0.08)
const AUTO: Part[] = [
  part('tub', 'green', cut(0.02, autoTub, arches(0.5, [-0.92], 0.23)), [-0.72, 0.2, -1.42], [0.72, 1.0, 1.4], 0.032),
  part('hood', 'yellow', cut(0.02, autoHood, (x, y, z) => Math.max(Math.abs(x) - 0.4, Math.abs(y - 1.3) - 0.13, z + 1.2), box([0, 1.1, -0.35], [0.53, 0.4, 0.86], 0.05)), [-0.72, 0.8, -1.42], [0.72, 1.76, 0.96], 0.032),
  part('pane', 'glass', (x, y, z) => Math.max(Math.abs(x) - 0.5, Math.abs(z - 0.86 + (y - 0.96) * 0.45) - 0.012, Math.abs(y - 1.26) - 0.28), [-0.55, 0.95, 0.5], [0.55, 1.56, 0.95], 0.03),
  part('back', 'glass', box([0, 1.3, -1.28], [0.42, 0.14, 0.012], 0.005), [-0.46, 1.12, -1.32], [0.46, 1.48, -1.24], 0.03),
  part('seat', 'dark', box([0, 0.72, -0.72], [0.52, 0.3, 0.34], 0.08), [-0.56, 0.4, -1.1], [0.56, 1.05, -0.3], 0.05),
  part('driver', 'dark', join(0.06, limb([0, 0.8, 0.12], [0, 1.18, 0.1], 0.2, 0.16), egg([0, 1.42, 0.12], [0.1, 0.13, 0.11])), [-0.3, 0.55, -0.15], [0.3, 1.58, 0.4], 0.035),
  part('tyres', 'rubber', join(0, wheels(0.5, [-0.92], 0.23, 0.13), rod([-0.06, 0.23, 1.0], [0.06, 0.23, 1.0], 0.23, 0.03)), [-0.64, 0, -1.2], [0.64, 0.48, 1.26], 0.03),
  part('eye', 'lamp', egg([0, 0.78, 1.14], [0.085, 0.085, 0.05]), [-0.12, 0.66, 1.05], [0.12, 0.9, 1.22], 0.018),
  part('tails', 'stop', mirrored(egg([0.5, 0.6, -1.33], [0.045, 0.06, 0.03])), [-0.56, 0.52, -1.38], [0.56, 0.68, -1.28], 0.014),
  part('plate', 'plate', box([0, 0.5, -1.35], [0.16, 0.05, 0.01], 0.005), [-0.2, 0.43, -1.38], [0.2, 0.57, -1.32], 0.018),
]

// ── The bus: blue and yellow, old, leaning on its springs ──
const busBody: Sdf = (x, y, z) => meet(meet(Math.abs(y - 1.68) - 1.28, Math.abs(z) - 4.6, 0.2), Math.abs(x) - 1.2, 0.16)
const busRow = (x: number, y: number, z: number) => { const c = (((z + 4.0) % 1.15) + 1.15) % 1.15 - 0.575; return Math.max(Math.abs(c) - 0.47, Math.abs(y - 2.1) - 0.4, Math.abs(z + 0.3) - 3.68, 1.0 - Math.abs(x)) }
const busEnd = (x: number, y: number, z: number) => Math.max(Math.abs(x) - 0.92, Math.abs(y - 2.12) - 0.44, 4.3 - Math.abs(z))
const BUS: Part[] = [
  part('low', 'blue', both(cut(0.02, busBody, arches(1.0, [-2.7, 2.9], 0.48)), (_, y) => y - 1.42), [-1.3, 0.35, -4.7], [1.3, 1.5, 4.7], 0.075),
  part('high', 'yellow', both(cut(0.02, busBody, (x, y, z) => Math.max(Math.min(busRow(x, y, z), busEnd(x, y, z)), -0.07 - busBody(x, y, z))), (_, y) => 1.42 - y), [-1.3, 1.36, -4.7], [1.3, 3.05, 4.7], 0.07),
  part('inside', 'lit', both((x, y, z) => busBody(x, y, z) + 0.06, (_, y) => Math.abs(y - 2.1) - 0.5), [-1.25, 1.5, -4.6], [1.25, 2.7, 4.6], 0.16),
  part('band', 'cream', both((x, y, z) => Math.abs(busBody(x, y, z)) - 0.012, (_, y) => Math.abs(y - 1.42) - 0.05), [-1.28, 1.3, -4.7], [1.28, 1.54, 4.7], 0.05, 0.012),
  part('tyres', 'rubber', wheels(1.0, [-2.7, 2.9], 0.48, 0.3), [-1.2, 0, -3.3], [1.2, 1, 3.5], 0.06),
  part('caps', 'chrome', caps(1.0, [-2.7, 2.9], 0.48, 0.3), [-1.24, 0.15, -3.1], [1.24, 0.8, 3.3], 0.045),
  part('eyes', 'lamp', mirrored(egg([0.84, 0.95, 4.6], [0.12, 0.12, 0.05])), [-1, 0.8, 4.5], [1, 1.1, 4.7], 0.03),
  part('tails', 'stop', mirrored(box([1.0, 1.1, -4.6], [0.07, 0.2, 0.03], 0.02)), [-1.1, 0.85, -4.68], [1.1, 1.35, -4.52], 0.025),
  part('route', 'lamp', box([0, 2.78, 4.58], [0.62, 0.12, 0.05], 0.03), [-0.7, 2.6, 4.48], [0.7, 2.95, 4.68], 0.05),
  part('ladder', 'chrome', join(0, mirrored(rod([0.9, 1.0, -4.72], [0.9, 2.9, -4.72], 0.02)), ...[1.2, 1.55, 1.9, 2.25, 2.6].map((y) => rod([0.62, y, -4.72], [0.9, y, -4.72], 0.016)), rod([0.62, 1.0, -4.72], [0.62, 2.9, -4.72], 0.02)), [-0.95, 0.95, -4.76], [0.95, 2.95, -4.66], 0.022),
]

// ── The last tram: two cars, cream over blue ──
const carBody = (c: number): Sdf => (x, y, z) => meet(meet(Math.abs(y - 1.75) - 1.15, Math.abs(z - c) - 4.1, 0.25), Math.abs(x) - 1.05, 0.14)
const tramBody: Sdf = (x, y, z) => Math.min(carBody(4.5)(x, y, z), carBody(-4.5)(x, y, z))
const tramRow = (x: number, y: number, z: number) => { const c = (((z + 20) % 1.0) + 1) % 1 - 0.5; return Math.max(Math.abs(c) - 0.4, Math.abs(y - 2.05) - 0.38, Math.abs(Math.abs(z) - 4.5) - 3.45, 0.85 - Math.abs(x)) }
const tramEnd = (x: number, y: number, z: number) => Math.max(Math.abs(x) - 0.78, Math.abs(y - 2.08) - 0.42, 8.3 - Math.abs(z))
const TRAM: Part[] = [
  part('low', 'blue', both(tramBody, (_, y) => y - 1.5), [-1.15, 0.5, -8.8], [1.15, 1.6, 8.8], 0.08),
  part('high', 'cream', both(cut(0.02, tramBody, (x, y, z) => Math.max(Math.min(tramRow(x, y, z), tramEnd(x, y, z)), -0.07 - tramBody(x, y, z))), (_, y) => 1.5 - y), [-1.15, 1.42, -8.8], [1.15, 3.0, 8.8], 0.075),
  part('inside', 'lit', both((x, y, z) => tramBody(x, y, z) + 0.07, (_, y) => Math.abs(y - 2.05) - 0.5), [-1.1, 1.5, -8.7], [1.1, 2.6, 8.7], 0.16),
  part('roof', 'dark', join(0.1, box([0, 2.98, 4.5], [0.6, 0.12, 3.4], 0.08), box([0, 2.98, -4.5], [0.6, 0.12, 3.4], 0.08)), [-0.7, 2.8, -8], [0.7, 3.15, 8], 0.09),
  part('pole', 'iron', join(0, limb([0, 3.05, 4.2], [0, 5.3, 2.6], 0.035, 0.025), rod([-0.5, 5.3, 2.6], [0.5, 5.3, 2.6], 0.03)), [-0.55, 3, 2.5], [0.55, 5.4, 4.3], 0.05),
  part('under', 'dark', join(0, box([0, 0.45, 4.5], [0.8, 0.2, 3.4], 0.05), box([0, 0.45, -4.5], [0.8, 0.2, 3.4], 0.05), box([0, 0.6, 0], [0.1, 0.06, 0.6], 0.02)), [-0.9, 0.2, -8], [0.9, 0.7, 8], 0.09),
  part('wheels', 'iron', wheels(0.72, [-6.4, -2.6, 2.6, 6.4], 0.36, 0.14), [-0.85, 0, -6.9], [0.85, 0.75, 6.9], 0.06),
  part('eyes', 'lamp', join(0, egg([0, 1.15, 8.6], [0.16, 0.16, 0.06]), egg([0, 1.15, -8.6], [0.1, 0.1, 0.05])), [-0.2, 0.95, -8.7], [0.2, 1.35, 8.7], 0.035),
  part('board', 'lamp', box([0, 2.68, 8.57], [0.5, 0.11, 0.05], 0.03), [-0.56, 2.5, 8.46], [0.56, 2.85, 8.66], 0.045),
]
void turned
export const VEHICLES: Record<string, Part[]> = { taxi: TAXI, auto: AUTO, bus: BUS, tram: TRAM }
