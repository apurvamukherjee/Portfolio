import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { CUSTOM_MODEL } from './model'
import { buildFigure, disposeTree } from './figure'
import { createHoodCode } from './hoodCode'

/**
 * The hero scene, in plain three.js (no React renderer: one canvas, one loop, nothing to
 * reconcile). React owns the layout and feeds this its inputs: the pointer, how far the hero has
 * scrolled away, whether it is on screen, and taps. Everything that moves eases or springs toward
 * its target inside the render loop, so input never shows up as a jump or a jitter.
 *
 * Built to stay light: it renders only while the hero is on screen and the tab is visible, caps
 * the pixel ratio, draws at about 30 fps on small or touch devices and whenever nothing is
 * moving, and steps its resolution down if frames run long. If even the lowest resolution is
 * too slow it tells React, which swaps in the still picture.
 */

export interface SceneOptions {
  reduced: boolean
  /** Narrow or touch-first device: fewer triangles, lower pixel ratio, about 30 fps. */
  lite: boolean
  onContextLost: () => void
  /** Frames are still too slow at the lowest resolution. */
  onSlow: () => void
}

export type ScenePart = 'laptop' | 'hood' | 'phones'

export interface SceneHandle {
  /** How far the hero has scrolled off the top, 0..1. */
  setScroll(p: number): void
  /** -1..1 on both axes, 0 at the centre. */
  setPointer(x: number, y: number): void
  setRunning(running: boolean): void
  resize(width: number, height: number): void
  /** Which part of the figure is under a point given in canvas pixels, if any. */
  pick(x: number, y: number): ScenePart | null
  poke(what: ScenePart): void
  setHacker(on: boolean): void
  /** The code in the hood settles into a word for a moment. */
  reveal(word: string): void
  /** Settles once everything in the figure is in place and it's worth showing. */
  ready: Promise<void>
  dispose(): void
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => {
  const t = clamp01(v)
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Frame-rate independent ease toward a target. */
const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt))

/** A damped spring, stepped at a fixed rate so it behaves the same at 30 or 120 fps. */
interface Spring {
  x: number
  v: number
}
function stepSpring(s: Spring, target: number, stiffness: number, damping: number, dt: number) {
  let left = dt
  while (left > 0) {
    const h = Math.min(left, 1 / 120)
    s.v += ((target - s.x) * stiffness - s.v * damping) * h
    s.x += s.v * h
    left -= h
  }
}

function particleTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.3, 'rgba(255,255,255,0.5)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 32, 32)
  }
  return new THREE.CanvasTexture(canvas)
}

export function createScene(canvas: HTMLCanvasElement, options: SceneOptions): SceneHandle {
  const { reduced, lite } = options
  const dpr = window.devicePixelRatio || 1
  const maxRatio = Math.min(dpr, lite ? 1.5 : 1.75)
  const minRatio = Math.min(maxRatio, lite ? 0.75 : 1)
  const renderer = new THREE.WebGLRenderer({
    canvas,
    // Sharp screens hide the edges well enough on their own; MSAA costs most on weak GPUs.
    antialias: !lite && maxRatio < 1.5,
    alpha: true,
    powerPreference: lite ? 'low-power' : 'high-performance',
    stencil: false,
  })
  renderer.setPixelRatio(maxRatio)
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const envMap = pmrem.fromScene(room, 0.04).texture
  scene.environment = envMap
  scene.environmentIntensity = 0.34
  disposeTree(room)
  pmrem.dispose()

  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 30)

  // Night lighting: a cold moonlit key from above, a hard red rim from behind (the silhouette),
  // a deep blue back fill like a city sky, and a faint red light from the code inside the hood.
  scene.add(new THREE.HemisphereLight(0x7d88a6, 0x07070a, 0.42))
  const key = new THREE.DirectionalLight(0xdfe6ff, 1.1)
  key.position.set(-2, 3.2, 3)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xff2a1f, 2.6)
  // From behind and to the right, low enough that its reflection off the lid misses the camera,
  // so the silver MacBook never reads as pink.
  rim.position.set(2.4, 1.7, -2.2)
  scene.add(rim)
  const backFill = new THREE.DirectionalLight(0x5f72ff, 1.6)
  backFill.position.set(-2.2, 1.8, -2.2)
  scene.add(backFill)
  // A top light that catches the lid and its logo.
  const top = new THREE.SpotLight(0xffffff, 3.2, 3, 0.5, 0.6, 1.5)
  top.position.set(0.4, 2.4, 0.9)
  top.target.position.set(0.1, 1.1, 0.2)
  scene.add(top, top.target)
  // Kept inside the hood, so the code lights the hood's inside and not the chest below it.
  const hoodLight = new THREE.PointLight(0xff2020, 0.3, 0.26, 2)
  hoodLight.position.set(0, 1.583, 0.075)
  scene.add(hoodLight)

  const hood = createHoodCode(lite ? 160 : 256, reduced ? 1 : lite ? 12 : 18)
  const codeTexture = new THREE.CanvasTexture(hood.canvas)
  codeTexture.colorSpace = THREE.SRGBColorSpace

  const rig = buildFigure(codeTexture, lite)
  scene.add(rig.root)
  const laptopRest = rig.laptop.position.clone()

  // Dust in the light: slow points drifting up through the rim light. Left out on lite devices.
  const dustCount = reduced || lite ? 0 : 160
  const dustGeo = new THREE.BufferGeometry()
  const dustPos = new Float32Array(dustCount * 3)
  const dustSpeed = new Float32Array(dustCount)
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 2.2
    dustPos[i * 3 + 1] = 0.5 + Math.random() * 1.6
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 1.6 - 0.2
    dustSpeed[i] = 0.02 + Math.random() * 0.05
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
  const dustMat = new THREE.PointsMaterial({
    size: 0.012,
    map: particleTexture(),
    color: 0xff6a5a,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const dust = new THREE.Points(dustGeo, dustMat)
  if (dustCount) scene.add(dust)

  // Optional: a real model of the owner, from model.ts.
  let custom: THREE.Object3D | null = null
  if (CUSTOM_MODEL.url) {
    const url = CUSTOM_MODEL.url
    void import('three/examples/jsm/loaders/GLTFLoader.js')
      .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(url))
      .then((gltf) => {
        if (disposed) return
        custom = gltf.scene
        custom.scale.setScalar(CUSTOM_MODEL.scale)
        custom.position.set(...CUSTOM_MODEL.position)
        rig.root.visible = false
        scene.add(custom)
        requestRender()
      })
      .catch((err: unknown) => console.warn('[workstation] custom model failed to load, keeping the built-in figure', err))
  }

  // ── State ────────────────────────────────────────────────────────────────────────────
  let scrollTarget = 0
  let scroll = 0
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  let width = 1
  let height = 1
  let running = false
  let disposed = false
  let last = performance.now()
  let clock = 0
  // Lite devices and an idle scene draw about every other frame.
  let carry = 0
  let lastInput = 0
  // Intro: a one-time slow dolly in when the scene first appears.
  let intro = reduced ? 1 : 0
  // Springs: the head overshoots a touch and settles, like a real thing with weight.
  const headX: Spring = { x: 0.06, v: 0 }
  const headY: Spring = { x: 0, v: 0 }
  const lift: Spring = { x: 0, v: 0 }
  const strings: Spring[] = [
    { x: 0, v: 0 },
    { x: 0, v: 0 },
  ]
  let prevTorsoY = 0
  // Easter eggs
  let shakeAt = -10
  let bassUntil = -1
  let liftUntil = -1
  let flashAt = -10
  let hacker = false
  // Adaptive resolution: if frames run long, step the pixel ratio down (never back up, so it
  // can't oscillate between two sizes); if the lowest step is still slow, hand over to the poster.
  let ratio = maxRatio
  let frameSum = 0
  let frameCount = 0
  let slowStrikes = 0

  const lookAt = new THREE.Vector3()
  function placeCamera() {
    const aspect = width / height
    const portrait = aspect < 1
    // The whole figure, hood to hem. Wide screens leave room above the hood for the nav bar and
    // around him for the name and the city; phones fill the band between the nav and the words.
    const fitH = portrait ? 1.12 : 1.45
    const fitW = portrait ? 0.86 : 1.1
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const base = Math.max(fitH / 2 / tanHalf, fitW / 2 / (tanHalf * aspect))
    const introK = smooth(intro)
    const s = smooth(scroll)
    const yaw = 0.06 + pointer.x * 0.05 + (1 - introK) * -0.25
    // Scrolling away tips the camera down a touch, so the figure seems to rise and look up.
    const pitch = 0.07 + pointer.y * 0.025 + (1 - introK) * 0.12 - s * 0.05
    const dist = base * lerp(1.35, 1, introK) * (1 + s * 0.04)
    lookAt.set(0.02, 1.22 - s * 0.03, 0.08)
    camera.position.set(
      lookAt.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      lookAt.y + Math.sin(pitch) * dist,
      lookAt.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    )
    camera.lookAt(lookAt)
  }

  function pose(time: number, dt: number) {
    const s = smooth(scroll)
    // Music: a slow nod; a hard headbang after a tap on the headphones.
    const bass = time < bassUntil ? Math.min(1, (bassUntil - time) / 0.4) : 0
    const tempo = bass > 0 ? 2.2 : 0.85
    const beat = reduced ? 0 : Math.sin(time * Math.PI * 2 * tempo) * (0.35 + bass * 3)
    const breathe = reduced ? 0 : Math.sin(time * 1.6)
    // Scroll lifts the figure a little, and that is all: the scene ends with the hero.
    const liftTarget = s * 0.035
    if (reduced) lift.x = liftTarget
    else stepSpring(lift, liftTarget, 40, 10, dt)
    rig.root.position.y = lift.x
    rig.torso.position.y = breathe * 0.004 + (bass > 0 ? Math.abs(beat) * -0.004 : 0)
    rig.torso.rotation.z = reduced ? 0 : Math.sin(time * 0.55) * 0.01
    // The head follows the pointer, a glance and not a swivel, with a tiny idle drift. A tap on
    // the hood shakes it: a quick "no" that dies away.
    const idleX = reduced ? 0 : Math.sin(time * 0.37) * 0.012
    const idleY = reduced ? 0 : Math.sin(time * 0.23 + 1.3) * 0.02
    const sinceShake = time - shakeAt
    const shaking = !reduced && sinceShake < 1.1
    const shake = shaking ? Math.sin(sinceShake * 26) * 0.32 * Math.exp(-sinceShake * 3.2) : 0
    const hx = 0.06 - s * 0.14 + beat * 0.035 + pointer.y * 0.12 + idleX
    const hy = pointer.x * 0.36 + idleY + shake
    if (reduced) {
      headX.x = hx
      headY.x = hy
    } else {
      stepSpring(headX, hx, 55, 11, dt)
      stepSpring(headY, hy, shaking ? 160 : 40, shaking ? 14 : 10.5, dt)
    }
    rig.head.rotation.x = headX.x
    rig.head.rotation.y = headY.x
    // A slight tilt into the turn, as a real head does.
    rig.head.rotation.z = beat * 0.012 - headY.x * 0.12
    // The shoulders follow a fraction of the turn, so it reads as a person turning.
    rig.torso.rotation.y = headY.x * 0.1 + pointer.x * 0.03
    rig.accent.emissiveIntensity = 0.9 + (reduced ? 0 : 0.5 * Math.max(0, Math.sin(time * Math.PI * 2 * tempo * 2))) + bass * 2
    rig.led.color.setRGB(1, 0.16, 0.16).multiplyScalar(reduced ? 1 : 0.5 + 0.5 * Math.sin(time * 3))

    // The MacBook: a tap lifts it a little and the logo flashes; otherwise a slow sweep of light.
    const up = time < liftUntil ? Math.sin(((liftUntil - time) / 0.7) * Math.PI) : 0
    rig.laptop.position.copy(laptopRest)
    rig.laptop.position.y += up * 0.012
    const sinceFlash = time - flashAt
    const sweep = reduced ? 0.4 : Math.pow(Math.max(0, Math.sin(time * 0.9)), 12)
    rig.logo.emissiveIntensity = 0.08 + sweep * 0.5 + (sinceFlash < 1.2 ? (1 - sinceFlash / 1.2) * 2.2 : 0)

    // Drawstrings swing from the body's movement and settle.
    const vy = dt > 0 ? (rig.torso.position.y - prevTorsoY) / dt : 0
    prevTorsoY = rig.torso.position.y
    rig.strings.forEach((pivot, i) => {
      const sp = strings[i]
      if (!reduced) {
        sp.v += -vy * 6 + (i ? 1 : -1) * headY.v * 0.05
        stepSpring(sp, Math.sin(time * 0.7 + i) * 0.015, 30, 2.4, dt)
      }
      // The cords hang from the hood, so undo the head's nod and tilt to keep them hanging down.
      // They lie on the chest, so they only swing outward, away from it, never into it.
      pivot.rotation.x = Math.min(0, sp.x) - rig.head.rotation.x
      pivot.rotation.y = -rig.head.rotation.y
      pivot.rotation.z = sp.x * 0.16 * (i ? 1 : -1) - rig.head.rotation.z
    })

    if (hood.update(time, 0.9)) codeTexture.needsUpdate = true
    hoodLight.intensity = hacker ? 0.12 : 0.2
    hoodLight.color.setHex(hacker ? 0x30ff70 : 0xff2020)

    if (dustCount) {
      const pos = dustGeo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < dustCount; i++) {
        let y = dustPos[i * 3 + 1] + dustSpeed[i] * dt
        if (y > 2.2) y = 0.5
        dustPos[i * 3 + 1] = y
        dustPos[i * 3] += Math.sin(time * 0.4 + i) * 0.0006
      }
      pos.needsUpdate = true
      dustMat.color.setHex(hacker ? 0x40ff80 : 0xff6a5a)
    }
  }

  function draw(dt: number) {
    clock += dt
    if (reduced) {
      scroll = scrollTarget
      pointer.x = pointer.tx
      pointer.y = pointer.ty
    } else {
      scroll = damp(scroll, scrollTarget, 8, dt)
      pointer.x = damp(pointer.x, pointer.tx, 4, dt)
      pointer.y = damp(pointer.y, pointer.ty, 4, dt)
      intro = Math.min(1, intro + dt / 2.2)
    }
    pose(clock, dt)
    placeCamera()
    renderer.render(scene, camera)
  }

  function frame(now: number) {
    const elapsed = Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    // About 30 fps on lite devices, and on any device once nothing has moved for a few seconds
    // (only the idle sway and the code are moving then, and they read the same at half rate).
    const idle = intro >= 1 && now - lastInput > 4000 && clock - shakeAt > 1.2 && clock > bassUntil && clock > liftUntil
    const halfRate = lite || idle
    carry += elapsed
    if (halfRate && carry < 1 / 32) return
    const dt = Math.min(1 / 20, carry)
    carry = 0
    const t0 = performance.now()
    draw(dt)
    if (reduced) return
    // Judge cost by the time a frame took to draw as well as the gap between frames, so the
    // half-rate loop is not mistaken for a slow GPU.
    frameSum += Math.max(halfRate ? dt / 2 : dt, (performance.now() - t0) / 1000)
    if (++frameCount === 60) {
      if (frameSum / frameCount > 1 / 40) {
        if (ratio > minRatio) {
          ratio = Math.max(minRatio, ratio - 0.25)
          renderer.setPixelRatio(ratio)
          renderer.setSize(width, height, false)
        } else if (++slowStrikes >= 3) {
          options.onSlow()
        }
      } else slowStrikes = 0
      frameSum = 0
      frameCount = 0
    }
  }

  let pending = 0
  function requestRender() {
    if (disposed || running || pending) return
    pending = requestAnimationFrame((now) => {
      pending = 0
      last = now
      draw(1 / 60)
    })
  }

  function onContextLost(e: Event) {
    e.preventDefault()
    renderer.setAnimationLoop(null)
    options.onContextLost()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)
  // Canvas text needs the web fonts; repaint the code once they are in.
  document.fonts?.ready.then(() => {
    hood.burst()
    requestRender()
  })

  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const ready = rig.handReady.then(() => {
    if (!disposed) requestRender()
  })

  return {
    ready,
    setScroll(p) {
      scrollTarget = clamp01(p)
      if (reduced || !running) requestRender()
    },
    setPointer(x, y) {
      pointer.tx = THREE.MathUtils.clamp(x, -1, 1)
      pointer.ty = THREE.MathUtils.clamp(y, -1, 1)
      lastInput = performance.now()
      if (reduced) requestRender()
    },
    setRunning(next) {
      // Reduced motion has nothing to animate: it renders on demand only.
      const want = next && !reduced
      if (want === running) return
      running = want
      if (running) {
        last = performance.now()
        lastInput = last
        renderer.setAnimationLoop(frame)
      } else {
        renderer.setAnimationLoop(null)
        if (next) requestRender()
      }
    },
    resize(w, h) {
      if (w < 1 || h < 1) return
      width = w
      height = h
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      requestRender()
    },
    pick(x, y) {
      if (width < 2 || height < 2 || !rig.root.visible) return null
      ndc.set((x / width) * 2 - 1, -(y / height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      const order: [ScenePart, THREE.Object3D][] = [
        ['phones', rig.parts.phones],
        ['hood', rig.parts.hood],
        ['laptop', rig.parts.laptop],
      ]
      let best: { part: ScenePart; d: number } | null = null
      for (const [part, obj] of order) {
        const hit = raycaster.intersectObject(obj, true)[0]
        if (hit && (!best || hit.distance < best.d)) best = { part, d: hit.distance }
      }
      return best?.part ?? null
    },
    poke(what) {
      const t = clock
      lastInput = performance.now()
      if (what === 'laptop') {
        liftUntil = t + 0.7
        flashAt = t
      } else if (what === 'hood') {
        shakeAt = t
        hood.burst()
      } else if (what === 'phones') {
        bassUntil = t + 1.8
      }
      requestRender()
    },
    setHacker(on) {
      hacker = on
      hood.setMode(on ? 'hacker' : 'normal')
      requestRender()
    },
    reveal(word) {
      hood.reveal(word)
      lastInput = performance.now()
      requestRender()
    },
    dispose() {
      disposed = true
      rig.cancelHand()
      cancelAnimationFrame(pending)
      renderer.setAnimationLoop(null)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      disposeTree(rig.root)
      if (custom) disposeTree(custom)
      dustGeo.dispose()
      dustMat.map?.dispose()
      dustMat.dispose()
      codeTexture.dispose()
      envMap.dispose()
      renderer.dispose()
    },
  }
}
