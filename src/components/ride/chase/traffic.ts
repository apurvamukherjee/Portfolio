import * as THREE from 'three'
import type { Baked } from './bake'
import { hard } from './hard'
import type { SolidName, Solids } from './solids'
import { headingAt, place } from './way'

/** Everyone else still awake at two in the morning. Each kind is one draw, however many there are. */

export type Kind = Extract<SolidName, 'taxi' | 'auto' | 'bus' | 'tram'>
export const KINDS: Kind[] = ['taxi', 'auto', 'bus', 'tram']
export interface Vehicle {
  kind: Kind
  s: number
  side: number
  /** Which way it points from the road's own direction: 0 with him, PI against him. */
  turn: number
  brake: number
  tone: number
}
const MOST = 10
/** How far off it is still worth drawing. */
const FAR = 420

export function buildTraffic(solids: Solids, baked: Baked, lamps: number) {
  const { main, mirror } = hard(baked, { lamps: Math.min(1, lamps), traffic: true })
  const group = new THREE.Group()
  const fleets = KINDS.map((kind) => {
    const g = new THREE.InstancedBufferGeometry()
    g.index = solids[kind].index
    for (const k of ['position', 'normal', 'look']) g.setAttribute(k, solids[kind].attributes[k])
    const own = (name: string, n: number) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(name, a)
      return a
    }
    const mesh = new THREE.Mesh(g, main)
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    group.add(mesh)
    return { kind, g, mesh, spot: own('spot', 4), way: own('way', 3), mood: own('mood', 4) }
  })
  const at = [0, 0, 0]
  return {
    group,
    pairs: fleets.map(({ mesh }) => ({ mesh, main: main as THREE.Material, mirror: mirror as THREE.Material })),
    show(all: Vehicle[], from: number) {
      for (const f of fleets) {
        let n = 0
        for (const v of all) {
          if (v.kind !== f.kind || n === MOST || v.s < from - 30 || v.s > from + FAR) continue
          place(v.s, v.side, 0, at)
          const turn = headingAt(v.s)
          f.spot.setXYZW(n, at[0], 0, at[2], turn)
          f.way.setXYZ(n, v.s, v.side, turn + v.turn)
          f.mood.setXYZW(n, v.brake, v.tone, 1, 0)
          n++
        }
        f.g.instanceCount = n
        f.mesh.visible = n > 0
        f.spot.needsUpdate = f.way.needsUpdate = f.mood.needsUpdate = true
      }
    },
  }
}
