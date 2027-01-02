import { MeshoptSimplifier } from 'meshoptimizer'
import type { Sdf, V3 } from './sdf.ts'

export interface Mesh { pos: Float32Array; nor: Float32Array; idx: Uint32Array }

export const gradient = (f: Sdf, x: number, y: number, z: number, e = 0.0012): V3 => {
  const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e)
  const n: V3 = [a - b - c + d, -a - b + c + d, -a + b - c + d]
  const l = Math.hypot(...n) || 1
  return [n[0] / l, n[1] / l, n[2] / l]
}

/** The skin of a shape: one point in every cell it passes through, pulled onto it. */
export function skin(f: Sdf, from: V3, to: V3, cell: number): Mesh {
  const n = [0, 1, 2].map((i) => Math.ceil((to[i] - from[i]) / cell) + 1)
  const [nx, ny, nz] = n
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const val = new Float32Array(nx * ny * nz).fill(1)
  // Coarse first: whole blocks that are far from it are never looked at again.
  const B = 4
  const far = cell * B * 1.9
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(from[0] + (i + B / 2) * cell, from[1] + (j + B / 2) * cell, from[2] + (k + B / 2) * cell)
    const near = Math.abs(c) < far
    for (let c3 = k; c3 < Math.min(nz, k + B); c3++) for (let b3 = j; b3 < Math.min(ny, j + B); b3++) for (let a3 = i; a3 < Math.min(nx, i + B); a3++)
      val[at(a3, b3, c3)] = near ? f(from[0] + a3 * cell, from[1] + b3 * cell, from[2] + c3 * cell) : c
  }
  const id = new Int32Array(nx * ny * nz).fill(-1)
  const pos: number[] = []
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  const v = new Array(8)
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0
    for (let q = 0; q < 8; q++) { v[q] = val[at(i + corner[q][0], j + corner[q][1], k + corner[q][2])]; if (v[q] < 0) mask |= 1 << q }
    if (!mask || mask === 255) continue
    let [x, y, z, c] = [0, 0, 0, 0]
    for (const [a, b] of edges) if (v[a] < 0 !== v[b] < 0) {
      const t = v[a] / (v[a] - v[b])
      x += corner[a][0] + (corner[b][0] - corner[a][0]) * t
      y += corner[a][1] + (corner[b][1] - corner[a][1]) * t
      z += corner[a][2] + (corner[b][2] - corner[a][2]) * t
      c++
    }
    let p: V3 = [from[0] + (i + x / c) * cell, from[1] + (j + y / c) * cell, from[2] + (k + z / c) * cell]
    for (let t = 0; t < 3; t++) {
      const d = f(...p), g = gradient(f, ...p)
      const m = Math.max(-cell * 0.5, Math.min(cell * 0.5, d))
      p = [p[0] - g[0] * m, p[1] - g[1] * m, p[2] - g[2] * m]
    }
    id[at(i, j, k)] = pos.length / 3
    pos.push(...p)
  }
  const idx: number[] = []
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) idx.push(a, c, b, a, d, c)
    else idx.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[at(i, j, k)] < 0
    if (s !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s)
    if (s !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s)
    if (s !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s)
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(pos.length), idx: new Uint32Array(idx) }
}

/** Fewer triangles where it is flat. `error` in metres. */
export async function thin(f: Sdf, m: Mesh, error: number, shine = 0.012): Promise<Mesh> {
  await MeshoptSimplifier.ready
  const count = m.pos.length / 3
  for (let i = 0; i < count; i++) m.nor.set(gradient(f, m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]), i * 3)
  const scale = MeshoptSimplifier.getScale(m.pos, 3)
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(m.idx, m.pos, 3, m.nor, 3, [shine, shine, shine], null, 3, error / scale, [])
  return pack({ ...m, idx })
}

export function pack(m: Mesh): Mesh {
  const to = new Int32Array(m.pos.length / 3).fill(-1)
  const pos: number[] = [], nor: number[] = []
  const idx = m.idx.map((i) => {
    if (to[i] < 0) {
      to[i] = pos.length / 3
      pos.push(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2])
      nor.push(m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2])
    }
    return to[i]
  })
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) }
}
