import * as THREE from 'three'
import type { Air } from '../art/sky'
import { buildAir } from './air'
import { bake } from './bake'
import { buildCity } from './city'
import { layGround } from './ground'
import { buildHeaven } from './heaven'
import { flat } from './houses'
import { buildLook } from './look'
import { buildMachine, type Pose } from './machine'
import type { Solids } from './solids'
import { world } from './shade'
import { buildTraffic, type Vehicle } from './traffic'

/** Puts the night together and draws it from wherever the camera stands. */

export interface Grade {
  /** Width of a baked tile, in pixels. */
  tile: number
  lamps: number
  samples: number
  taps: number
  bloom: number
  /** The bike and the traffic upside down in the wet road. */
  mirror: boolean
  rings: boolean
  signs: number
  decal: number
  /** The most pixels it may draw. */
  pixels: number
  /** How much smoke, rain and rubber there may be at once. */
  puffs: number
  drops: number
  marks: number
}

export interface Shot {
  eye: [number, number, number]
  aim: [number, number, number]
  roll: number
  fov: number
  rush: number
  fade: number
}

export function buildStage(renderer: THREE.WebGLRenderer, solids: Solids, grade: Grade) {
  renderer.autoClear = false
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.toneMapping = THREE.NoToneMapping
  const baked = bake(renderer, grade.tile)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.12, 2200)
  const ground = layGround(baked, { rings: grade.rings, lamps: grade.lamps })
  const city = buildCity(baked, { lamps: grade.lamps, signScale: grade.signs })
  const heaven = buildHeaven()
  const machine = buildMachine(solids, baked, { lamps: Math.min(1, grade.lamps), decal: grade.decal })
  const look = buildLook(renderer, grade)
  const traffic = buildTraffic(solids, baked, grade.lamps)
  const air = buildAir(baked, grade)
  // What the wet road shows upside down hangs together, so it can be drawn by itself.
  const wet = new THREE.Group().add(machine.root, traffic.group)
  wet.matrixAutoUpdate = false
  scene.add(ground.group, city.group, heaven.mesh, wet, air.group)
  scene.matrixAutoUpdate = false

  // ── The two long walls, as the wet road sees them ──
  const walls = [-1, 1].map(() => new THREE.WebGLRenderTarget(4096, 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }))
  const dark = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  dark.needsUpdate = true
  function bakeWalls() {
    world.uWallL.value = world.uWallR.value = dark
    const only = new THREE.Scene()
    const homes = city.walls.map((w) => w.parent!)
    only.add(...city.walls)
    only.traverse((o) => (o.frustumCulled = false))
    walls.forEach((t, i) => {
      flat.uFlat.value = i ? 1 : -1
      renderer.setRenderTarget(t)
      renderer.setClearColor(0x000000, 0)
      renderer.clear()
      renderer.render(only, camera)
    })
    flat.uFlat.value = 0
    city.walls.forEach((w, i) => homes[i].add(w))
    city.group.traverse((o) => { if (o instanceof THREE.Mesh && o.geometry.boundingSphere !== null) o.frustumCulled = true })
    world.uWallL.value = walls[0].texture
    world.uWallR.value = walls[1].texture
    renderer.setRenderTarget(null)
  }

  // ── What stands upside down in the wet ──
  const mirrorTarget = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const mirrorScene = new THREE.Scene()
  const mirrored = [...machine.pairs, ...traffic.pairs]
  function drawMirror() {
    for (const p of mirrored) p.mesh.material = p.mirror
    mirrorScene.add(wet)
    renderer.setRenderTarget(mirrorTarget)
    renderer.setClearColor(0x000000, 0)
    renderer.clear()
    renderer.render(mirrorScene, camera)
    scene.add(wet)
    for (const p of mirrored) p.mesh.material = p.main
  }

  const aim = new THREE.Vector3()
  const clear = new THREE.Color(0)
  return {
    clear,
    renderer, scene, camera, ground, city, machine, look, baked, heaven, traffic, air,
    /** Every shader at once, without holding up the page, and then what is only drawn once. Call it before anything else. */
    async ready() {
      const all = new Set<THREE.Material>([...baked.materials, ...look.materials, ...mirrored.map((p) => p.mirror)])
      scene.traverse((o) => 'material' in o && [o.material as THREE.Material].flat().forEach((m) => all.add(m)))
      const sheet = new THREE.PlaneGeometry()
      await renderer.compileAsync(new THREE.Scene().add(...[...all].map((m) => new THREE.Mesh(sheet, m))), camera)
      baked.paint()
      bakeWalls()
    },
    /** `storm` is how much lightning there is in it. */
    setAir(a: Air, storm = 0) {
      const k = 1 + storm * 4.5
      world.uTop.value.set(a.top).multiplyScalar(1.5 * k)
      world.uMid.value.set(a.mid).multiplyScalar(1.7 * k)
      world.uLow.value.set(a.low).multiplyScalar(0.95 * k)
      world.uHaze.value.set(a.haze).multiplyScalar(0.95 * (1 + storm * 2))
      world.uFloor.value.set(a.mid).multiplyScalar(0.3).lerp(new THREE.Color('#3a2410'), 0.35)
    },
    setSize(w: number, h: number) {
      renderer.setPixelRatio(1)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      look.setSize(w, h)
      const k = 0.5
      mirrorTarget.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)))
      ground.mirror.uSize.value.set(w, h)
    },
    draw(pose: Pose, shot: Shot, time: number, vehicles: Vehicle[]) {
      world.uTime.value = time
      machine.pose(pose)
      traffic.show(vehicles, pose.s)
      world.uHeadAt.value.copy(machine.headAt)
      world.uHeadDir.value.copy(machine.headDir)
      world.uTailAt.value.copy(machine.tailAt)
      ground.under.set(pose.side, pose.s - -0.62, Math.sin(pose.yaw), Math.cos(pose.yaw))
      camera.position.set(...shot.eye)
      camera.up.set(0, 1, 0)
      camera.lookAt(aim.set(...shot.aim))
      camera.rotateZ(shot.roll)
      camera.fov = shot.fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      if (grade.mirror) {
        ground.mirror.uMirror.value = null
        drawMirror()
        ground.mirror.uMirror.value = mirrorTarget.texture
        ground.mirror.uMirrored.value = 1
      }
      renderer.setRenderTarget(look.scene)
      renderer.setClearColor(clear, 1)
      renderer.clear()
      renderer.render(scene, camera)
      look.uniforms.uRush.value = shot.rush
      look.uniforms.uTime.value = time
      look.uniforms.uFade.value = shot.fade
      look.draw()
    },
    dispose() {
      baked.dispose()
      look.dispose()
      machine.dispose()
      city.sheet.dispose()
      ;[...walls, mirrorTarget].forEach((t) => t.dispose())
      dark.dispose()
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments)) return
        o.geometry.dispose()
        ;[o.material].flat().forEach((m: THREE.Material) => m.dispose())
      })
    },
  }
}
export type Stage = ReturnType<typeof buildStage>
