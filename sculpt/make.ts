import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer'
import { BIKE, FRONT_END, type Part } from './bike.ts'
import { VEHICLES } from './vehicles.ts'
import * as body from './rider.ts'
import { pack, skin, thin } from './mesh.ts'
import type { V3 } from './sdf.ts'
import { STUFF as MADE_OF } from '../src/components/ride/chase/stuff.ts'

/**
 * Makes src/components/ride/chase/solids.bin: the bike, its rider and everybody else on the road of the night
 * ride, in 3D. Each part is written down as how far a point is from its skin (see sdf.ts), in metres, with the
 * foot of the back wheel at 0; the skin is found and thinned out (mesh.ts), shaded, and packed.
 *
 *   npm i --no-save meshoptimizer && node sculpt/make.ts
 */
const STUFF = MADE_OF.map(([name]) => name)
const out = process.argv[2] ?? new URL('../src/components/ride/chase/solids.bin', import.meta.url).pathname
const only = process.argv[3]?.split(',').filter(Boolean)

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }
const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const HIPS = 0, TORSO = 1, HEAD = 2, ARM = 3, FORE = 4, HAND = 5, THIGH = 9, SHIN = 10
/** Which bones move a point of him: the two that matter and how much of the second. */
function bones(kind: string, x: number, y: number, z: number): [number, number, number] {
  const right = x > 0 ? 1 : 0
  const p: V3 = [Math.abs(x), y, z]
  const arm = right * 3, leg = right * 2
  const along = (from: V3, to: V3) => dot(sub(p, from), unit(sub(to, from)))
  const off = (from: V3, to: V3) => { const d = unit(sub(to, from)), v = sub(p, from), t = Math.max(0, dot(v, d)); return Math.hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t) }
  if (kind === 'head') return [HEAD, HEAD, 0]
  if (kind === 'back') return [TORSO, TORSO, 0]
  if (kind === 'hip') return [HIPS, TORSO, 0.35]
  if (kind === 'hand') return [HAND + arm, HAND + arm, 0]
  if (kind === 'fore') return [FORE + arm, HAND + arm, 0.3]
  if (kind === 'shin') return [SHIN + leg, SHIN + leg, 0]
  if (kind === 'coat') {
    const isArm = ease(-0.02, 0.07, along(body.SHOULDER, body.ELBOW)) * ease(0.125, 0.085, Math.min(off(body.SHOULDER, body.ELBOW), off(body.ELBOW, body.WRIST)))
    if (isArm > 0.98) return [ARM + arm, FORE + arm, ease(-0.045, 0.045, along(body.ELBOW, body.WRIST))]
    if (isArm > 0.01) return [TORSO, ARM + arm, isArm]
    return [HIPS, TORSO, ease(-0.04, 0.14, along(body.WAIST, body.NECK))]
  }
  if (kind === 'legs') {
    const isLeg = ease(-0.02, 0.13, along(body.HIP, body.KNEE)) * ease(0.0, 0.05, p[0])
    if (isLeg > 0.98) return [THIGH + leg, SHIN + leg, ease(-0.05, 0.05, along(body.KNEE, body.ANKLE))]
    return [HIPS, THIGH + leg, isLeg]
  }
  return [0, 0, 0]
}

interface Solid { pos: number[]; nor: number[]; ao: number[]; stuff: number[]; bone: number[]; idx: number[] }
async function build(name: string, parts: Part[], around: Part[]): Promise<[string, Solid]> {
  const all: Solid = { pos: [], nor: [], ao: [], stuff: [], bone: [], idx: [] }
  for (const p of parts) {
    if (only?.length && !only.includes(p.name)) continue
    const raw = skin(p.f, p.from, p.to, p.cell)
    let m = await thin(p.f, raw, p.error, /paint|grey|mirror|lamp/.test(p.stuff) ? 0.022 : 0.012)
    // What is buried deep in something else is never seen.
    const near = around.filter((q) => q !== p && q.stuff !== 'screen' && q.stuff !== 'glass' && [0, 1, 2].every((i) => q.from[i] < p.to[i] && q.to[i] > p.from[i]))
    const hid = new Uint8Array(m.pos.length / 3)
    for (let i = 0; i < hid.length; i++) {
      const [x, y, z] = m.pos.subarray(i * 3, i * 3 + 3)
      hid[i] = +near.some((q) => q.f(x, y, z) < -p.cell)
    }
    const idx: number[] = []
    for (let i = 0; i < m.idx.length; i += 3) if (!(hid[m.idx[i]] && hid[m.idx[i + 1]] && hid[m.idx[i + 2]])) idx.push(m.idx[i], m.idx[i + 1], m.idx[i + 2])
    m = pack({ ...m, idx: new Uint32Array(idx) })
    if (process.env.LOUD) console.log(name, p.name, m.idx.length / 3)
    const big = p.cell / 0.0065
    const reach = around.filter((q) => [0, 1, 2].every((i) => q.from[i] < p.to[i] + 0.2 * big && q.to[i] > p.from[i] - 0.2 * big))
    const base = all.pos.length / 3
    for (let i = 0; i < m.pos.length / 3; i++) {
      const [x, y, z] = m.pos.subarray(i * 3, i * 3 + 3), [a, b, c] = m.nor.subarray(i * 3, i * 3 + 3)
      // How much sky it sees: walk out along the normal and look how close everything is.
      let dark = 0
      for (const [step, w] of [[0.012, 1.3], [0.03, 1.1], [0.07, 0.8], [0.14, 0.5]]) {
        const h = step * Math.min(3, big)
        let d = 1
        for (const q of reach) d = Math.min(d, q.f(x + a * h, y + b * h, z + c * h))
        dark += Math.max(0, h - d) / h * w
      }
      all.pos.push(x, y, -z)
      all.nor.push(a, b, -c)
      all.ao.push(Math.round(255 * Math.max(0.06, 1 - dark / 2.6)))
      all.stuff.push(STUFF.indexOf(p.stuff))
      const [one, two, w] = bones(p.bone ?? '', x, y, z)
      all.bone.push(one, two, Math.round(w * 255))
    }
    if (STUFF.indexOf(p.stuff) < 0) throw new Error(p.stuff)
    for (let i = 0; i < m.idx.length; i += 3) all.idx.push(base + m.idx[i], base + m.idx[i + 2], base + m.idx[i + 1])
  }
  console.log(name, all.idx.length / 3, 'triangles', all.pos.length / 3, 'points')
  return [name, all]
}

const octa = (x: number, y: number, z: number) => {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z)
  let u = x / l, v = y / l
  if (z < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]
  return [Math.round(u * 127), Math.round(v * 127)]
}
/** Each kind of number in a row of its own, as steps from the one before: that is what gzip likes. */
function row(n: number, at: (i: number) => number, wide: boolean) {
  const b = new Uint8Array(wide ? n * 2 : n)
  let last = 0
  for (let i = 0; i < n; i++) {
    const v = at(i)
    const step = wide ? ((v - last) << 16) >> 16 : ((v - last) << 24) >> 24
    const zig = step < 0 ? -2 * step - 1 : 2 * step
    b[i] = zig & 255
    if (wide) b[n + i] = zig >> 8
    last = v
  }
  return b
}
async function save(solids: [string, Solid][]) {
  await MeshoptEncoder.ready
  const head = [], body: Uint8Array[] = []
  for (const [name, s] of solids) {
    const [remap, count] = MeshoptEncoder.reorderMesh(new Uint32Array(s.idx), true, true)
    const from = new Uint32Array(count)
    remap.forEach((to, i) => { if (to !== 0xffffffff) from[to] = i })
    const idx = new Uint32Array(s.idx)
    MeshoptEncoder.reorderMesh(idx, true, true)
    const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]
    s.pos.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v) })
    const span = Math.max(...max.map((v, i) => v - min[i]))
    const wide = count > 65535
    if (wide) throw new Error('too many points')
    head.push({ name, points: count, corners: idx.length, min: min.map((v) => +v.toFixed(5)), span: +span.toFixed(5), boned: s.bone.some((v) => v) })
    // reorderMesh changes the indices in place
    for (let a = 0; a < 3; a++) body.push(row(count, (i) => Math.round((s.pos[from[i] * 3 + a] - min[a]) / span * 65535), true))
    const n = Array.from({ length: count }, (_, i) => octa(s.nor[from[i] * 3], s.nor[from[i] * 3 + 1], s.nor[from[i] * 3 + 2]))
    for (let a = 0; a < 2; a++) body.push(row(count, (i) => n[i][a], false))
    body.push(row(count, (i) => s.ao[from[i]], false), row(count, (i) => s.stuff[from[i]], false))
    if (head.at(-1)!.boned) for (let a = 0; a < 3; a++) body.push(row(count, (i) => s.bone[from[i] * 3 + a], false))
    body.push(row(idx.length, (i) => idx[i], true))
  }
  const json = Buffer.from(JSON.stringify(head))
  const size = Buffer.alloc(4); size.writeUInt32LE(json.length)
  const whole = Buffer.concat([size, json, ...body])
  const zip = gzipSync(whole, { level: 9 })
  fs.writeFileSync(out, zip)
  console.log(out, (whole.length / 1024).toFixed(0), 'KB ->', (zip.length / 1024).toFixed(0), 'KB')
}

const solid = await Promise.all([
  build('bike', BIKE, [...BIKE, ...FRONT_END]),
  build('front', FRONT_END, [...BIKE, ...FRONT_END]),
  build('rider', body.RIDER, body.RIDER),
  ...Object.entries(VEHICLES).map(([name, parts]) => build(name, parts, parts)),
])
await save(solid)
