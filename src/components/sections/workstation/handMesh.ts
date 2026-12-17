import * as THREE from 'three'
import { buildHandData, type HandData, type HandPose } from './hand'

/**
 * Builds the hand's surface in a worker, so the page keeps moving while it's worked out. Where a
 * worker can't be started or fails, it's built here instead.
 */
export function loadHandData(pose: HandPose, lite: boolean): { data: Promise<HandData>; cancel: () => void } {
  let worker: Worker | null = null
  let stopped = false
  // Once cancelled, nothing more is built and the promise is left unsettled.
  const local = () =>
    new Promise<HandData>((resolve) =>
      setTimeout(() => {
        if (!stopped) resolve(buildHandData(pose, lite))
      }, 0),
    )
  const data = new Promise<HandData>((resolve) => {
    if (typeof Worker === 'undefined') return resolve(local())
    try {
      worker = new Worker(new URL('./handWorker.ts', import.meta.url), { type: 'module' })
    } catch {
      return resolve(local())
    }
    const done = (result: Promise<HandData> | HandData) => {
      worker?.terminate()
      worker = null
      resolve(result)
    }
    worker.onmessage = (e: MessageEvent<HandData>) => {
      if (!stopped) done(e.data)
    }
    worker.onerror = (e) => {
      e.preventDefault()
      done(local())
    }
    worker.postMessage({ pose, lite })
  })
  return {
    data,
    cancel: () => {
      stopped = true
      worker?.terminate()
      worker = null
    },
  }
}

export function handGeometry(data: HandData) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(data.position, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(data.normal, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(data.uv, 2))
  geo.setIndex(new THREE.BufferAttribute(data.index, 1))
  return geo
}

/** A flat band following the strap's loop, `width` wide along the wrist and `thick` deep. */
export function strapGeometry(data: HandData, width: number, thick: number) {
  const loop: THREE.Vector3[] = []
  for (let i = 0; i < data.strapLoop.length; i += 3) loop.push(new THREE.Vector3().fromArray(data.strapLoop, i))
  const axis = new THREE.Vector3(...data.strapAxis)
  const centre = loop.reduce((c, p) => c.add(p), new THREE.Vector3()).multiplyScalar(1 / loop.length)
  const pos: number[] = []
  const rows = [
    [-width / 2, 0],
    [width / 2, 0],
    [width / 2, thick],
    [-width / 2, thick],
    [-width / 2, 0],
  ]
  for (const p of loop) {
    const out = p.clone().sub(centre)
    out.addScaledVector(axis, -out.dot(axis)).normalize()
    for (const [w, t] of rows) {
      const q = p.clone().addScaledVector(axis, w).addScaledVector(out, t)
      pos.push(q.x, q.y, q.z)
    }
  }
  const index: number[] = []
  const R = rows.length
  for (let i = 0; i < loop.length - 1; i++)
    for (let j = 0; j < R - 1; j++) {
      const a = i * R + j
      const b = a + R
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
