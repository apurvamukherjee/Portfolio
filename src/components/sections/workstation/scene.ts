import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { CUSTOM_MODEL } from './model'
import { drawScreen, screenKey, SCREEN_H, SCREEN_W, type ScreenState } from './screen'
import { LID_OPEN_END, SCREEN_ON, stepAt, stepRange } from './steps'

/**
 * The scroll scene, in plain three.js (no React renderer: one canvas, one loop, nothing to
 * reconcile). React owns the layout and feeds this three inputs: scroll progress, pointer
 * position and whether the section is on screen. Everything that moves is eased toward its
 * target inside the render loop, so scroll input never shows up as a jump or a jitter.
 */

export interface SceneOptions {
  reduced: boolean
  /** Narrow or touch-first device: lower resolution textures and pixel ratio. */
  lite: boolean
  onContextLost: () => void
}

export interface SceneHandle {
  setProgress(p: number): void
  /** -1..1 on both axes, 0 at the centre. */
  setPointer(x: number, y: number): void
  setRunning(running: boolean): void
  /** shiftRight: nudge the figure right of centre, to clear the copy column on wide screens. */
  resize(width: number, height: number, shiftRight: boolean): void
  dispose(): void
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => {
  const t = clamp01(v)
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Frame-rate independent ease toward a target. */
const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt))

const LID_CLOSED = Math.PI / 2
const LID_OPEN = -0.2
const LIVE_IMAGE = '/assets/projects/visor/home.webp'

function canvasTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) paint(ctx)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** Fine knit noise for the hoodie fabric, tiled. */
function fabricNoise() {
  const tex = canvasTexture(128, 128, (ctx) => {
    const img = ctx.createImageData(128, 128)
    for (let i = 0; i < img.data.length; i += 4) {
      // Rows of slightly brighter stitches plus random fibre noise.
      const row = Math.floor(i / 4 / 128)
      const v = 128 + (row % 3 === 0 ? 30 : 0) + (Math.random() - 0.5) * 70
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  })
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(6, 6)
  return tex
}

function keyboardTexture() {
  return canvasTexture(512, 352, (ctx) => {
    ctx.fillStyle = '#2e2f34'
    ctx.fillRect(0, 0, 512, 352)
    // Keyboard well
    ctx.fillStyle = '#141417'
    ctx.fillRect(40, 14, 432, 180)
    const rows = [14, 14, 13, 12, 10]
    rows.forEach((count, r) => {
      const gap = 4
      const kw = (424 - gap * (count - 1)) / count
      for (let k = 0; k < count; k++) {
        const wide = r === 4 && k === 4
        const x = 44 + k * (kw + gap)
        ctx.fillStyle = '#0a0a0c'
        ctx.fillRect(x, 18 + r * 35, wide ? kw * 3 + gap * 2 : kw, 30)
        if (wide) k += 2
      }
    })
    // Speaker grilles
    ctx.fillStyle = '#1d1e22'
    for (let y = 18; y < 190; y += 7) {
      for (let x = 10; x < 34; x += 7) ctx.fillRect(x, y, 2, 2)
      for (let x = 480; x < 504; x += 7) ctx.fillRect(x, y, 2, 2)
    }
    // Trackpad
    ctx.fillStyle = '#34353b'
    ctx.strokeStyle = '#25262a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(150, 212, 212, 128, 10)
    ctx.fill()
    ctx.stroke()
  })
}

function emblemTexture() {
  return canvasTexture(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256)
    ctx.font = '800 92px "JetBrains Mono", ui-monospace, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = '#ff2020'
    ctx.shadowBlur = 24
    ctx.fillStyle = '#ff3b3b'
    ctx.fillText('</>', 128, 132)
  })
}

/** A capsule from a to b. */
function limb(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const dir = b.clone().sub(a)
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.001, dir.length()), 8, 20), material)
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
  return mesh
}

/** A cylinder from a to b (strings, cuffs). */
function rod(a: THREE.Vector3, b: THREE.Vector3, rTop: number, rBottom: number, material: THREE.Material, radial = 16) {
  const dir = b.clone().sub(a)
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, dir.length(), radial), material)
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
  return mesh
}

interface Rig {
  root: THREE.Group
  torso: THREE.Group
  head: THREE.Group
  lid: THREE.Group
  accent: THREE.MeshStandardMaterial
  screenMaterial: THREE.MeshBasicMaterial
}

function buildFigure(screenTexture: THREE.Texture, lite: boolean): Rig {
  const seg = lite ? 0.65 : 1
  const fabricBump = fabricNoise()
  const fabric = new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.95, bumpMap: fabricBump, bumpScale: 0.6 })
  const rib = new THREE.MeshStandardMaterial({ color: 0x121215, roughness: 1 })
  const string = new THREE.MeshStandardMaterial({ color: 0xd11f1f, roughness: 0.55 })
  const aglet = new THREE.MeshStandardMaterial({ color: 0xc9c9d1, metalness: 1, roughness: 0.25 })
  const glove = new THREE.MeshStandardMaterial({ color: 0x0d0d10, roughness: 0.6 })
  const shadowVoid = new THREE.MeshBasicMaterial({ color: 0x000000 })
  const phone = new THREE.MeshStandardMaterial({ color: 0x1d1d22, roughness: 0.42, metalness: 0.35 })
  const cushion = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.92 })
  const accent = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1a1a, emissiveIntensity: 1, roughness: 0.4 })
  const aluminium = new THREE.MeshStandardMaterial({ color: 0x3a3b40, metalness: 0.9, roughness: 0.33 })
  const deck = new THREE.MeshStandardMaterial({ map: keyboardTexture(), metalness: 0.55, roughness: 0.5 })
  const bezel = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.25, metalness: 0.2 })
  const screenMaterial = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false })
  const emblem = new THREE.MeshBasicMaterial({ map: emblemTexture(), transparent: true, toneMapped: false })

  const root = new THREE.Group()
  const torso = new THREE.Group()
  root.add(torso)

  // ── Hoodie body ────────────────────────────────────────────────────────────────────────
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.34, 10, Math.round(32 * seg)), fabric)
  body.scale.set(1.34, 1, 0.8)
  body.position.set(0, 1.08, 0)
  torso.add(body)
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.11, Math.round(24 * seg), 16), fabric)
    shoulder.scale.set(1.05, 0.86, 0.95)
    shoulder.position.set(s * 0.255, 1.32, -0.005)
    torso.add(shoulder)
  }
  // The hood's fabric gathered at the back of the neck.
  const gather = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), fabric)
  gather.scale.set(1.25, 0.62, 0.85)
  gather.position.set(0, 1.42, -0.07)
  torso.add(gather)
  // Neck cowl: where the hood meets the chest.
  const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.045, 12, Math.round(32 * seg)), fabric)
  cowl.rotation.x = Math.PI / 2 - 0.25
  cowl.position.set(0, 1.405, 0.035)
  cowl.scale.set(1.15, 1, 1)
  torso.add(cowl)

  // Drawstrings with metal aglets: the one red detail on the body.
  for (const s of [-1, 1]) {
    const top = V(s * 0.045, 1.405, 0.155)
    const end = V(s * 0.058, 1.235, 0.185)
    torso.add(rod(top, end, 0.0045, 0.0045, string, 8))
    torso.add(rod(end, V(s * 0.06, 1.215, 0.188), 0.006, 0.006, aglet, 10))
  }

  // ── Arms, holding the laptop out in front ─────────────────────────────────────────────
  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.27, 1.3, 0)
    const elbow = V(s * 0.315, 1.06, 0.06)
    const wrist = V(s * 0.205, 1.0, 0.27)
    torso.add(limb(shoulder, elbow, 0.07, fabric))
    torso.add(limb(elbow, wrist, 0.062, fabric))
    const cuffDir = wrist.clone().sub(elbow).normalize()
    torso.add(rod(wrist.clone().addScaledVector(cuffDir, -0.045), wrist.clone().addScaledVector(cuffDir, 0.005), 0.055, 0.058, rib, 20))
    // Gloved hand under the laptop's edge, thumb resting on top.
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 14), glove)
    hand.scale.set(0.85, 0.62, 1.35)
    hand.position.set(s * 0.178, 1.005, 0.31)
    torso.add(hand)
    torso.add(limb(V(s * 0.176, 1.04, 0.29), V(s * 0.158, 1.046, 0.33), 0.014, glove))
  }
  // Gym patch on the left sleeve.
  const patch = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.05), string)
  patch.position.set(0.345, 1.22, 0.025)
  patch.rotation.z = 0.2
  torso.add(patch)

  // ── Head: hood up, no face, headphones over the hood ──────────────────────────────────
  const head = new THREE.Group()
  head.position.set(0, 1.565, 0.01)
  torso.add(head)
  const OPEN = 0.72
  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.178, Math.round(44 * seg), 30, Math.PI / 2 + OPEN, Math.PI * 2 - OPEN * 2, 0, Math.PI * 0.8),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.95, bumpMap: fabricBump, bumpScale: 0.6, side: THREE.DoubleSide }),
  )
  hood.scale.set(1, 1.13, 1.1)
  hood.rotation.x = -0.16
  head.add(hood)
  // Inside the hood there is only shadow.
  const darkness = new THREE.Mesh(new THREE.SphereGeometry(0.152, 24, 18), shadowVoid)
  darkness.scale.set(1, 1.08, 1)
  darkness.position.set(0, -0.012, -0.004)
  head.add(darkness)

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.014, 12, 56, Math.PI), phone)
  band.position.set(0, 0.0, -0.005)
  band.scale.set(1, 1.08, 1)
  head.add(band)
  for (const s of [-1, 1]) {
    const cup = new THREE.Group()
    cup.position.set(s * 0.205, -0.03, -0.005)
    cup.rotation.z = Math.PI / 2
    head.add(cup)
    cup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.05, 32), phone))
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 10, 28), cushion)
    pad.rotation.x = Math.PI / 2
    pad.position.y = s * -0.028
    cup.add(pad)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.0045, 8, 40), accent)
    ring.rotation.x = Math.PI / 2
    ring.position.y = s * 0.027
    cup.add(ring)
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.06, 0.02), phone)
    yoke.position.set(s * 0.008, 0.05, 0)
    cup.add(yoke)
  }

  // ── The MacBook ───────────────────────────────────────────────────────────────────────
  // Origin on the hinge line. The base reaches toward the camera; the lid stands at the hinge
  // with its screen facing out, so the figure is showing you the work.
  const laptop = new THREE.Group()
  laptop.position.set(0, 1.03, 0.2)
  laptop.rotation.x = 0.1
  torso.add(laptop)
  const W = 0.34
  const D = 0.235
  const H = 0.225
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.012, D), aluminium)
  base.position.set(0, -0.006, D / 2)
  laptop.add(base)
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.008, D - 0.008), deck)
  top.rotation.x = -Math.PI / 2
  top.position.set(0, 0.0004, D / 2)
  laptop.add(top)

  const lid = new THREE.Group()
  lid.position.set(0, 0.004, -0.002)
  lid.rotation.x = LID_CLOSED
  laptop.add(lid)
  const shell = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.007), aluminium)
  shell.position.set(0, H / 2, -0.0035)
  lid.add(shell)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.006, H - 0.006), bezel)
  glass.position.set(0, H / 2, 0.0003)
  lid.add(glass)
  const sw = W - 0.03
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw / (SCREEN_W / SCREEN_H)), screenMaterial)
  screen.position.set(0, H / 2 - 0.002, 0.0006)
  lid.add(screen)
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), emblem)
  mark.rotation.y = Math.PI
  mark.position.set(0, H / 2 + 0.005, -0.0075)
  lid.add(mark)

  return { root, torso, head, lid, accent, screenMaterial }
}

function disposeTree(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose()
      }
      material.dispose()
    }
  })
}

export function createScene(canvas: HTMLCanvasElement, options: SceneOptions): SceneHandle {
  const { reduced, lite } = options
  const maxRatio = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: maxRatio < 2, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(maxRatio)
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const envMap = pmrem.fromScene(room, 0.04).texture
  scene.environment = envMap
  scene.environmentIntensity = 0.3
  room.traverse((c) => {
    const m = c as THREE.Mesh
    if (m.isMesh) {
      m.geometry.dispose()
      ;(m.material as THREE.Material).dispose()
    }
  })

  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 30)

  // Lighting: a cool key, a hard red rim from behind (the silhouette), a cold back fill, and the
  // screen's own glow on the hands.
  scene.add(new THREE.HemisphereLight(0x8a93a8, 0x08080a, 0.45))
  const key = new THREE.DirectionalLight(0xffffff, 1.1)
  key.position.set(-2, 3, 3)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xff2a1f, 4.2)
  rim.position.set(1.8, 2.4, -2.6)
  scene.add(rim)
  const backFill = new THREE.DirectionalLight(0x6f7fff, 1.4)
  backFill.position.set(-2.2, 1.6, -2.2)
  scene.add(backFill)
  const glow = new THREE.PointLight(0xc4d6ff, 0, 1.1, 2)
  glow.position.set(0, 1.12, 0.34)
  scene.add(glow)

  // Screen texture: drawn at 1024×640 logical size, scaled down on lite devices.
  const scale = lite ? 0.75 : 1
  const screenCanvas = document.createElement('canvas')
  screenCanvas.width = Math.round(SCREEN_W * scale)
  screenCanvas.height = Math.round(SCREEN_H * scale)
  const screenCtx = screenCanvas.getContext('2d')
  const screenTexture = new THREE.CanvasTexture(screenCanvas)
  screenTexture.colorSpace = THREE.SRGBColorSpace
  screenTexture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())

  const rig = buildFigure(screenTexture, lite)
  scene.add(rig.root)

  let liveImage: HTMLImageElement | null = null
  function loadLiveImage() {
    if (liveImage) return
    liveImage = new Image()
    liveImage.decoding = 'async'
    liveImage.src = LIVE_IMAGE
    liveImage.onload = () => {
      lastKey = ''
      requestRender()
    }
  }

  // Optional: a real model of the owner, from model.ts.
  let mixer: THREE.AnimationMixer | null = null
  let clipDuration = 0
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
        custom.traverse((child) => {
          const mesh = child as THREE.Mesh
          if (mesh.isMesh && child.name === 'Screen') mesh.material = rig.screenMaterial
        })
        rig.root.visible = false
        scene.add(custom)
        const clip = gltf.animations[0]
        if (clip) {
          mixer = new THREE.AnimationMixer(custom)
          mixer.clipAction(clip).play()
          clipDuration = clip.duration
        }
        requestRender()
      })
      .catch((err: unknown) => console.warn('[workstation] custom model failed to load, keeping the built-in figure', err))
  }

  // ── State ────────────────────────────────────────────────────────────────────────────
  let target = reduced ? 1 : 0
  let progress = target
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  let width = 1
  let height = 1
  let running = false
  let disposed = false
  let lastKey = ''
  let last = performance.now()
  let clock = 0
  // Adaptive resolution: if frames run long, step the pixel ratio down (never back up, so it
  // can't oscillate between two sizes).
  let ratio = maxRatio
  let frameSum = 0
  let frameCount = 0

  const lookAt = V(0, 0, 0)
  function placeCamera(p: number) {
    const aspect = width / height
    const portrait = aspect < 0.85
    const fitH = portrait ? 1.3 : 1.02
    const fitW = 0.95
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const base = Math.max(fitH / 2 / tanHalf, fitW / 2 / (tanHalf * aspect))
    const intro = smooth(p / (LID_OPEN_END + 0.08))
    const outro = smooth((p - 0.7) / 0.3)
    const yaw = lerp(-0.42, 0, intro) + 0.22 * outro + pointer.x * 0.06
    const pitch = lerp(0.52, 0.07, intro) + pointer.y * 0.03
    const dist = base * lerp(1.14, 1, intro) * lerp(1, 0.95, smooth((p - SCREEN_ON) / (1 - SCREEN_ON)))
    lookAt.set(0, portrait ? 1.08 : 1.27, 0.08)
    camera.position.set(
      lookAt.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      lookAt.y + Math.sin(pitch) * dist,
      lookAt.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    )
    camera.lookAt(lookAt)
  }

  function pose(p: number, time: number) {
    const lidK = smooth((p - 0.03) / (LID_OPEN_END - 0.03))
    rig.lid.rotation.x = lerp(LID_CLOSED, LID_OPEN, lidK)
    const power = smooth((p - LID_OPEN_END + 0.03) / (SCREEN_ON - LID_OPEN_END + 0.03))
    glow.intensity = power * 0.9
    rig.screenMaterial.color.setScalar(0.2 + power * 0.8)

    // Music: a slow nod in time with the headphones once the screen is on.
    const beat = reduced ? 0 : Math.sin(time * Math.PI * 2 * 0.85) * power
    const breathe = reduced ? 0 : Math.sin(time * 1.6)
    rig.torso.position.y = breathe * 0.004
    rig.torso.rotation.z = reduced ? 0 : Math.sin(time * 0.55) * 0.012
    rig.head.rotation.x = lerp(0.2, 0.02, lidK) + beat * 0.035 - pointer.y * 0.12
    rig.head.rotation.y = pointer.x * 0.3
    rig.head.rotation.z = beat * 0.012
    rig.accent.emissiveIntensity = 0.5 + power * (0.8 + (reduced ? 0 : 0.5 * Math.max(0, Math.sin(time * Math.PI * 2 * 1.7))))

    if (mixer && clipDuration > 0) mixer.setTime(p * clipDuration * 0.999)

    // Screen
    const step = stepAt(p)
    const [a, b] = stepRange(step)
    const state: ScreenState = {
      step,
      t: p <= SCREEN_ON ? 0 : clamp01((p - a) / (b - a)),
      power,
      caret: Math.floor(time * 2) % 2 === 0,
      live: liveImage,
    }
    if (step >= 2) loadLiveImage()
    const k = screenKey(state)
    if (k !== lastKey && screenCtx) {
      lastKey = k
      screenCtx.setTransform(scale, 0, 0, scale, 0, 0)
      drawScreen(screenCtx, state)
      screenTexture.needsUpdate = true
    }
  }

  function frame(now: number) {
    const dt = Math.min(1 / 30, (now - last) / 1000)
    last = now
    clock += dt
    if (reduced) {
      progress = target
      pointer.x = pointer.tx
      pointer.y = pointer.ty
    } else {
      progress = damp(progress, target, 6, dt)
      pointer.x = damp(pointer.x, pointer.tx, 4, dt)
      pointer.y = damp(pointer.y, pointer.ty, 4, dt)
    }
    pose(progress, clock)
    placeCamera(progress)
    renderer.render(scene, camera)

    if (!reduced && ratio > 1) {
      frameSum += dt
      if (++frameCount === 90) {
        if (frameSum / frameCount > 1 / 42) {
          ratio = Math.max(1, ratio - 0.5)
          renderer.setPixelRatio(ratio)
          renderer.setSize(width, height, false)
        }
        frameSum = 0
        frameCount = 0
      }
    }
  }

  let pending = 0
  function requestRender() {
    if (disposed || running || pending) return
    pending = requestAnimationFrame((now) => {
      pending = 0
      last = now
      frame(now)
    })
  }

  function onContextLost(e: Event) {
    e.preventDefault()
    renderer.setAnimationLoop(null)
    options.onContextLost()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)
  // Canvas text needs the web fonts; repaint the screen once they are in.
  document.fonts?.ready.then(() => {
    lastKey = ''
    requestRender()
  })

  return {
    setProgress(p) {
      target = clamp01(p)
      if (reduced || !running) requestRender()
    },
    setPointer(x, y) {
      pointer.tx = x
      pointer.ty = y
    },
    setRunning(next) {
      // Reduced motion has nothing to animate: it renders on demand only.
      const want = next && !reduced
      if (want === running) return
      running = want
      if (running) {
        last = performance.now()
        renderer.setAnimationLoop(frame)
      } else {
        renderer.setAnimationLoop(null)
        if (next) requestRender()
      }
    },
    resize(w, h, shiftRight) {
      if (w < 1 || h < 1) return
      width = w
      height = h
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      if (shiftRight) camera.setViewOffset(w, h, -w * 0.12, 0, w, h)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
      requestRender()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(pending)
      renderer.setAnimationLoop(null)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      disposeTree(rig.root)
      if (custom) disposeTree(custom)
      screenTexture.dispose()
      envMap.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}
