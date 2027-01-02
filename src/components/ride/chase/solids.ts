import * as THREE from 'three'
import url from './solids.bin?url'

/**
 * The bike, me and the traffic, sculpted once by `sculpt/make.ts` and packed small. This unpacks them.
 * Forward is away from the camera, as in the rest of the scene, and every solid stands on the ground.
 */

export type SolidName = 'bike' | 'front' | 'rider' | 'taxi' | 'auto' | 'bus' | 'tram'
export type Solids = Record<SolidName, THREE.BufferGeometry>

interface Head {
  name: SolidName
  points: number
  corners: number
  min: [number, number, number]
  span: number
  boned: boolean
}

/** Undoes the packer: each number was kept as a step from the one before. */
function row(bytes: Uint8Array, at: number, count: number, wide: boolean) {
  const out = new Int32Array(count)
  let last = 0
  for (let i = 0; i < count; i++) {
    const zig = bytes[at + i] | (wide ? bytes[at + count + i] << 8 : 0)
    last += zig & 1 ? -((zig + 1) >> 1) : zig >> 1
    last = wide ? last & 0xffff : (last << 24) >> 24
    out[i] = last
  }
  return out
}

function unpack(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  const long = new DataView(buffer).getUint32(0, true)
  const heads = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + long))) as Head[]
  let at = 4 + long
  const next = (count: number, wide: boolean) => {
    const read = row(bytes, at, count, wide)
    at += wide ? count * 2 : count
    return read
  }
  const solids = {} as Solids
  for (const { name, points, corners, min, span, boned } of heads) {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(points * 3)
    for (let a = 0; a < 3; a++) next(points, true).forEach((v, i) => (pos[i * 3 + a] = min[a] + (v / 65535) * span))
    const nor = new Float32Array(points * 3)
    const [u, v] = [next(points, false), next(points, false)]
    for (let i = 0; i < points; i++) {
      let [x, y] = [u[i] / 127, v[i] / 127]
      const z = 1 - Math.abs(x) - Math.abs(y)
      if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]
      const l = Math.hypot(x, y, z)
      nor.set([x / l, y / l, z / l], i * 3)
    }
    // How much sky it sees, and what it is made of
    const look = new Uint8Array(points * 2)
    next(points, false).forEach((a, i) => (look[i * 2] = a))
    next(points, false).forEach((s, i) => (look[i * 2 + 1] = s))
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    g.setAttribute('look', new THREE.BufferAttribute(look, 2))
    if (boned) {
      const bone = new Uint8Array(points * 3)
      for (let a = 0; a < 3; a++) next(points, false).forEach((b, i) => (bone[i * 3 + a] = b))
      g.setAttribute('bone', new THREE.BufferAttribute(bone, 3))
    }
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(next(corners, true)), 1))
    solids[name] = g
  }
  return solids
}

let asked: Promise<ArrayBuffer> | null = null
/** Sends for the file. Asked for again, it is already here. */
export const fetchSolids = () =>
  (asked ??= fetch(url)
    .then((r) => {
      if (!r.ok || !r.body) throw new Error('no solids')
      return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    })
    .catch((e: unknown) => {
      asked = null
      throw e
    }))
export const loadSolids = async () => unpack(await fetchSolids())
