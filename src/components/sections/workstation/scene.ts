import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { CUSTOM_MODEL } from './model'
import { buildFigure, disposeTree, LID_CLOSED, LID_OPEN } from './figure'
import { createHoodCode } from './hoodCode'
import { drawScreen, screenKey, SCREEN_H, SCREEN_W, type ScreenState } from './screen'
import { LID_OPEN_END, SCREEN_ON, stepAt, stepRange } from './steps'
import { projectAt, projectImage } from './chapterScreens'

/**
 * The scroll scene, in plain three.js (no React renderer: one canvas, one loop, nothing to
 * reconcile). React owns the layout and feeds this its inputs: scroll progress, pointer
 * position, whether the section is on screen, and taps. Everything that moves eases or springs
 * toward its target inside the render loop, so input never shows up as a jump or a jitter.
 */

export interface SceneOptions {
  reduced: boolean
  /** Narrow or touch-first device: lower resolution textures and pixel ratio. */
  lite: boolean
  onContextLost: () => void
}

export type ScenePart = 'laptop' | 'hood' | 'phones'
export type Poke = ScenePart | 'laptop-double'

export interface SceneHandle {
  setProgress(p: number): void
  /**
   * Where the reader is in the story after the hero: 0 while still in the hero, 1..6 for the
   * chapters (fractions are the camera moving between them). `local` is how far through the
   * current chapter they are, 0..1, for what the screen shows.
   */
  setChapter(pos: number, local: number): void
  /** -1..1 on both axes, 0 at the centre. */
  setPointer(x: number, y: number): void
  setRunning(running: boolean): void
  /** shiftRight: nudge the figure right of centre once the story column shows, on wide screens. */
  resize(width: number, height: number, shiftRight: boolean): void
  /** Which part of the figure is under a point given in canvas pixels, if any. */
  pick(x: number, y: number): ScenePart | null
  poke(what: Poke): void
  setHacker(on: boolean): void
  /** The code in the hood settles into a word for a moment. */
  reveal(word: string): void
  dispose(): void
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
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

const LIVE_IMAGE = '/assets/projects/visor/home.webp'

/**
 * How the camera, the head and the lid sit in each chapter of the story. Index 0 is unused (the
 * hero has its own scroll-driven moves); the scene eases from the hero into chapter 1 and then
 * from one chapter's pose to the next.
 * side: +1 puts the figure right of centre (text on the left), -1 left, 0 centred. Only on wide
 * screens; phones keep the figure centred near the top instead.
 */
interface Pose {
  yaw: number
  pitch: number
  dist: number
  lookY: number
  side: number
  headX: number
  headY: number
  lid: number
  typing: number
}
const POSES: Pose[] = [
  { yaw: 0.22, pitch: 0.07, dist: 0.95, lookY: 0, side: 1, headX: 0, headY: 0, lid: 1, typing: 0 },
  // 1 Boot up: settles in front, a touch to the side.
  { yaw: 0.08, pitch: 0.1, dist: 1, lookY: 0, side: 1, headX: 0.04, headY: -0.12, lid: 1, typing: 0 },
  // 2 About: the camera swings to the figure's left and the head turns toward the words.
  { yaw: -0.5, pitch: 0.12, dist: 0.98, lookY: 0.02, side: 1, headX: 0, headY: -0.36, lid: 1, typing: 0 },
  // 3 Toolkit: over the shoulder, close, looking down at the keys.
  { yaw: 0.14, pitch: 0.28, dist: 0.86, lookY: -0.04, side: 1, headX: 0.2, headY: 0.04, lid: 1, typing: 1 },
  // 4 The journey: from the other side, the figure on the left now.
  { yaw: 0.55, pitch: 0.14, dist: 1.02, lookY: 0, side: -1, headX: 0.04, headY: 0.32, lid: 1, typing: 0 },
  // 5 Projects: in on the screen as it flips through the work.
  { yaw: -0.18, pitch: 0.06, dist: 0.9, lookY: -0.04, side: 1, headX: 0.12, headY: -0.06, lid: 1, typing: 0.4 },
  // 6 Out in the world, then say hi: pulled back and centred, the lid half shut, looking up.
  { yaw: 0, pitch: 0.2, dist: 1.32, lookY: -0.14, side: 0, headX: -0.08, headY: 0, lid: 0.5, typing: 0 },
]
const CHAPTER_TINT = [0xffffff, 0x7fa8ff, 0xff6a6a, 0x8affb0, 0x7fa8ff, 0xffffff, 0xffb27a].map((c) => new THREE.Color(c))
const KEYS = Object.keys(POSES[0]) as (keyof Pose)[]
/** The chapter pose at a point in the story, blended between neighbouring chapters. */
function chapterPose(pos: number, out: Pose): Pose {
  const c = Math.min(POSES.length - 1, Math.max(1, pos))
  const i = Math.min(POSES.length - 2, Math.floor(c))
  const f = smooth(c - i)
  for (const k of KEYS) out[k] = lerp(POSES[i][k], POSES[i + 1][k], f)
  return out
}
const STEP_TINT = [0xff6a6a, 0x7fa8ff, 0x8affb0, 0xffffff].map((c) => new THREE.Color(c))
const GLOW_BASE = new THREE.Color(0xc4d6ff)
const FORTUNES = [
  'it works on my machine. ship it.',
  'git commit -m "final final v2"',
  '99 bugs in the code. fixed one. 117.',
  'npm install sleep: not found',
  'coffee.status === 200',
  'you found an easter egg. there are more.',
]

function particleTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.3, 'rgba(255,255,255,0.5)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new THREE.CanvasTexture(canvas)
}

export function createScene(canvas: HTMLCanvasElement, options: SceneOptions): SceneHandle {
  const { reduced, lite } = options
  const maxRatio = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: maxRatio < 2, alpha: true, powerPreference: 'high-performance' })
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

  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 30)

  // Lighting: a cool key, a hard red rim from behind (the silhouette), a cold back fill, the
  // screen's glow on the hands, and a faint red light from the code inside the hood.
  scene.add(new THREE.HemisphereLight(0x8a93a8, 0x08080a, 0.45))
  const key = new THREE.DirectionalLight(0xffffff, 1.15)
  key.position.set(-2, 3, 3)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xff2a1f, 2.6)
  // From behind and to the right, low enough that its reflection off the closed lid misses the
  // camera, so the silver MacBook never reads as pink in the opening shot.
  rim.position.set(2.4, 1.7, -2.2)
  scene.add(rim)
  const backFill = new THREE.DirectionalLight(0x6f7fff, 1.5)
  backFill.position.set(-2.2, 1.6, -2.2)
  scene.add(backFill)
  // A top light that catches the lid and its logo in the opening shot.
  const top = new THREE.SpotLight(0xffffff, 0, 3, 0.5, 0.6, 1.5)
  top.position.set(0.4, 2.4, 0.9)
  top.target.position.set(0, 1.03, 0.36)
  scene.add(top, top.target)
  const glow = new THREE.PointLight(0xc4d6ff, 0, 1.1, 2)
  glow.position.set(0, 1.12, 0.4)
  scene.add(glow)
  // Kept inside the hood, so the code lights the hood's inside and not the chest below it.
  const hoodLight = new THREE.PointLight(0xff2020, 0.3, 0.26, 2)
  hoodLight.position.set(0, 1.583, 0.075)
  scene.add(hoodLight)

  // Screen texture: drawn at 1024×640 logical size, sharper on capable devices.
  const scale = lite ? 0.85 : 1.5
  const screenCanvas = document.createElement('canvas')
  screenCanvas.width = Math.round(SCREEN_W * scale)
  screenCanvas.height = Math.round(SCREEN_H * scale)
  const screenCtx = screenCanvas.getContext('2d')
  const screenTexture = new THREE.CanvasTexture(screenCanvas)
  screenTexture.colorSpace = THREE.SRGBColorSpace
  screenTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const hood = createHoodCode(lite ? 192 : 256, reduced ? 1 : 18)
  const codeTexture = new THREE.CanvasTexture(hood.canvas)
  codeTexture.colorSpace = THREE.SRGBColorSpace

  const rig = buildFigure(screenTexture, codeTexture, lite)
  scene.add(rig.root)

  // Dust in the light: slow points drifting up through the rim light.
  const dustCount = reduced ? 0 : lite ? 120 : 260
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
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const dust = new THREE.Points(dustGeo, dustMat)
  if (dustCount) scene.add(dust)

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
  let target = 0
  let progress = 0
  let chapterTarget = 0
  let chapter = 0
  let chapterLocal = 0
  const cp: Pose = { ...POSES[1] }
  // 0 in the hero, 1 once the story has moved into the chapters.
  let story = 0
  const images = new Map<string, HTMLImageElement>()
  function image(src: string | undefined): HTMLImageElement | null {
    if (!src) return null
    let img = images.get(src)
    if (!img) {
      img = new Image()
      img.decoding = 'async'
      img.src = src
      img.onload = () => {
        lastKey = ''
        requestRender()
      }
      images.set(src, img)
    }
    return img
  }
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  let width = 1
  let height = 1
  let shift = false
  let shiftK = -2
  let shiftY = 0
  let running = false
  let disposed = false
  let lastKey = ''
  let last = performance.now()
  let clock = 0
  // Intro: a one-time slow dolly in when the scene first appears.
  let intro = reduced ? 1 : 0
  // Springs: the lid and the head overshoot a touch and settle, like real things with weight.
  const lid: Spring = { x: LID_CLOSED, v: 0 }
  const headX: Spring = { x: 0.24, v: 0 }
  const headY: Spring = { x: 0, v: 0 }
  const strings: Spring[] = [
    { x: 0, v: 0 },
    { x: 0, v: 0 },
  ]
  let prevTorsoY = 0
  // Easter eggs
  let lidEggUntil = -1
  let lidEggAngle = 0
  let bassUntil = -1
  let eggUntil = -1
  let egg: string | null = null
  let fortune = 0
  let hacker = false
  // Adaptive resolution: if frames run long, step the pixel ratio down (never back up, so it
  // can't oscillate between two sizes).
  let ratio = maxRatio
  let frameSum = 0
  let frameCount = 0

  const lookAt = V(0, 0, 0)
  function placeCamera(p: number) {
    const aspect = width / height
    const portrait = aspect < 1
    // Phones and portrait tablets give the canvas only the top two thirds of the screen (the name
    // and the chapter cards sit below it), so the figure is framed close: hood to hem, edge to edge.
    const fitH = portrait ? 1.05 : 1.08
    const fitW = portrait ? 0.78 : 0.95
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const base = Math.max(fitH / 2 / tanHalf, fitW / 2 / (tanHalf * aspect))
    const open = smooth(p / (LID_OPEN_END + 0.08))
    const outro = smooth((p - 0.7) / 0.3)
    const introK = smooth(intro)
    const s = story
    const heroYaw = lerp(-0.42, 0, open) + 0.22 * outro
    const heroPitch = lerp(0.34, 0.07, open)
    const heroDist = lerp(1.12, 1, open) * lerp(1, 0.95, smooth((p - SCREEN_ON) / (1 - SCREEN_ON)))
    const yaw = lerp(heroYaw, cp.yaw, s) + pointer.x * 0.06 + (1 - introK) * -0.25
    const pitch = lerp(heroPitch, cp.pitch, s) + pointer.y * 0.03 + (1 - introK) * 0.12
    // Phones keep the figure whole at the top of the screen, so their close-ups are gentler.
    const chapterDist = portrait ? lerp(1, cp.dist, 0.5) : cp.dist
    const dist = base * lerp(heroDist, chapterDist, s) * lerp(1.4, 1, introK)
    lookAt.set(0, (portrait ? 1.33 : 1.27) + cp.lookY * s * (portrait ? 0.5 : 1), 0.08)
    camera.position.set(
      lookAt.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      lookAt.y + Math.sin(pitch) * dist,
      lookAt.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    )
    camera.lookAt(lookAt)
    // Slide the figure right of centre as the story column comes in on wide screens; in the
    // chapters it moves to whichever side leaves room for the words. On phones it stays centred
    // in its own top band of the screen instead, so it needs no shift.
    const heroWant = shift ? smooth((p - 0.06) / 0.12) : 0
    const want = shift ? lerp(heroWant, cp.side, s) : 0
    const wantY = 0
    if (shiftK < -1.5 || Math.abs(want - shiftK) > 0.0005 || Math.abs(wantY - shiftY) > 0.0005) {
      shiftK = shiftK < -1.5 || reduced ? want : lerp(shiftK, want, 0.2)
      shiftY = reduced ? wantY : lerp(shiftY, wantY, 0.2)
      if (Math.abs(shiftK) > 0.001 || shiftY > 0.001)
        camera.setViewOffset(width, height, -width * 0.13 * shiftK, height * 0.09 * shiftY, width, height)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
    }
  }

  function pose(p: number, time: number, dt: number) {
    const heroLid = smooth((p - 0.03) / (LID_OPEN_END - 0.03))
    const scrollLid = lerp(LID_CLOSED, LID_OPEN, lerp(heroLid, cp.lid, story))
    const lidTarget = time < lidEggUntil ? lidEggAngle : scrollLid
    if (reduced) lid.x = lidTarget
    else stepSpring(lid, lidTarget, 70, 11, dt)
    rig.lid.rotation.x = lid.x
    const openness = clamp01((LID_CLOSED - lid.x) / (LID_CLOSED - LID_OPEN))

    const power = smooth((p - LID_OPEN_END + 0.03) / (SCREEN_ON - LID_OPEN_END + 0.03)) * smooth(openness * 1.4)
    const boot = reduced ? 1 : clamp01((p - (LID_OPEN_END - 0.01)) / (SCREEN_ON + 0.03 - LID_OPEN_END))
    glow.intensity = power
    rig.screenMaterial.color.setScalar(0.15 + power * 0.85)
    const step = stepAt(p)
    const sc = story > 0.02 ? Math.max(1, Math.round(chapter)) : 0
    const tint = sc ? CHAPTER_TINT[sc] : STEP_TINT[step]
    rig.halo.color.copy(tint).multiplyScalar(power * 0.55)
    glow.color.copy(tint).lerp(GLOW_BASE, 0.6)
    // Typing: the keys flicker under the hands.
    const typing = reduced ? 0 : cp.typing * story
    const tap = typing * Math.abs(Math.sin(time * 13.7) * Math.sin(time * 5.3))
    rig.keyGlow.color.setScalar(power * (0.32 + tap * 0.4))

    // The Apple logo catches a sweep of light while the lid is shut (the opening shot).
    const closed = 1 - smooth(openness * 3)
    const sweep = reduced ? 0.4 : Math.pow(Math.max(0, Math.sin(time * 0.9)), 12)
    rig.logo.emissiveIntensity = 0.04 + closed * (0.1 + sweep * 0.9)
    top.intensity = 6 * closed + 1.2

    // Music: a slow nod, lighter before the screen is on; a hard headbang after a tap.
    const bass = time < bassUntil ? Math.min(1, (bassUntil - time) / 0.4) : 0
    const tempo = bass > 0 ? 2.2 : 0.85
    const beatAmp = reduced ? 0 : 0.35 + power * 0.65 + bass * 3
    const beat = Math.sin(time * Math.PI * 2 * tempo) * beatAmp
    const breathe = reduced ? 0 : Math.sin(time * 1.6)
    rig.torso.position.y = breathe * 0.004 + (bass > 0 ? Math.abs(beat) * -0.004 : 0) - tap * 0.0012
    rig.torso.rotation.z = reduced ? 0 : Math.sin(time * 0.55) * 0.012
    // The head follows the pointer, but only a little: a glance, not a swivel.
    // Reduced motion keeps the head still; otherwise a tiny idle drift keeps it alive between moves.
    const look = reduced ? 0 : 1
    const idleX = reduced ? 0 : Math.sin(time * 0.37) * 0.012
    const idleY = reduced ? 0 : Math.sin(time * 0.23 + 1.3) * 0.02
    const hx = lerp(0.24, 0.02, openness) + cp.headX * story + beat * 0.035 + pointer.y * 0.09 * look + idleX
    const hy = cp.headY * story + pointer.x * 0.22 * look + idleY
    if (reduced) {
      headX.x = hx
      headY.x = hy
    } else {
      stepSpring(headX, hx, 55, 11, dt)
      stepSpring(headY, hy, 40, 10.5, dt)
    }
    rig.head.rotation.x = headX.x
    rig.head.rotation.y = headY.x
    // A slight tilt into the turn, as a real head does.
    rig.head.rotation.z = beat * 0.012 - headY.x * 0.12
    // The shoulders follow a fraction of the turn, so it reads as a person turning, not a puppet's head.
    rig.torso.rotation.y = headY.x * 0.08
    rig.accent.emissiveIntensity =
      0.5 + power * (0.8 + (reduced ? 0 : 0.6 * Math.max(0, Math.sin(time * Math.PI * 2 * tempo * 2)))) + bass * 2
    rig.led.color.setRGB(1, 0.16, 0.16).multiplyScalar(reduced ? 1 : 0.5 + 0.5 * Math.sin(time * 3))

    // Drawstrings swing from the body's movement and settle.
    const vy = dt > 0 ? (rig.torso.position.y - prevTorsoY) / dt : 0
    prevTorsoY = rig.torso.position.y
    rig.strings.forEach((pivot, i) => {
      const s = strings[i]
      if (!reduced) {
        s.v += -vy * 6 + (i ? 1 : -1) * headY.v * 0.05
        stepSpring(s, Math.sin(time * 0.7 + i) * 0.015, 30, 2.4, dt)
      }
      // The cords hang from the hood, so undo the head's nod and tilt to keep them hanging down.
      // They lie on the chest, so they only swing outward, away from it, never into it.
      pivot.rotation.x = Math.min(0, s.x) - rig.head.rotation.x
      pivot.rotation.y = -rig.head.rotation.y
      pivot.rotation.z = s.x * 0.16 * (i ? 1 : -1) - rig.head.rotation.z
    })

    // The code in the hood: brighter when the screen is on.
    if (hood.update(time, 0.75 + power * 0.25)) codeTexture.needsUpdate = true
    hoodLight.intensity = hacker ? 0.12 : 0.15 + power * 0.08
    hoodLight.color.setHex(hacker ? 0x30ff70 : 0xff2020)

    if (mixer && clipDuration > 0) mixer.setTime(p * clipDuration * 0.999)

    // Screen
    if (time > eggUntil) egg = null
    const [a, b] = stepRange(step)
    const state: ScreenState = {
      step,
      t: hacker ? time : p <= SCREEN_ON ? 0 : clamp01((p - a) / (b - a)),
      power,
      caret: Math.floor(time * 2) % 2 === 0,
      live: liveImage,
      boot,
      egg,
      hacker,
      chapter: sc,
      ct: sc === Math.floor(chapter + 1e-4) ? chapterLocal : sc < chapter ? 1 : 0,
      image: sc === 5 ? image(projectImage(projectAt(chapterLocal))) : null,
    }
    if (step >= 2) loadLiveImage()
    const k = screenKey(state)
    if (k !== lastKey && screenCtx) {
      lastKey = k
      screenCtx.setTransform(scale, 0, 0, scale, 0, 0)
      drawScreen(screenCtx, state)
      screenTexture.needsUpdate = true
    }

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

  function frame(now: number) {
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000))
    last = now
    clock += dt
    if (reduced) {
      progress = target
      chapter = chapterTarget
      pointer.x = pointer.tx
      pointer.y = pointer.ty
    } else {
      progress = damp(progress, target, 6, dt)
      chapter = damp(chapter, chapterTarget, 4.5, dt)
      if (Math.abs(chapter - chapterTarget) < 1e-4) chapter = chapterTarget
      pointer.x = damp(pointer.x, pointer.tx, 4, dt)
      pointer.y = damp(pointer.y, pointer.ty, 4, dt)
      intro = Math.min(1, intro + dt / 2.2)
    }
    story = smooth(Math.min(1, chapter))
    chapterPose(chapter, cp)
    pose(progress, clock, dt)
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
    hood.burst()
    requestRender()
  })

  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()

  return {
    setProgress(p) {
      target = clamp01(p)
      if (reduced || !running) requestRender()
    },
    setChapter(pos, local) {
      chapterTarget = Math.min(POSES.length - 1, Math.max(0, pos))
      chapterLocal = clamp01(local)
      if (reduced || !running) requestRender()
    },
    setPointer(x, y) {
      pointer.tx = THREE.MathUtils.clamp(x, -1, 1)
      pointer.ty = THREE.MathUtils.clamp(y, -1, 1)
      if (reduced) requestRender()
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
      shift = shiftRight
      shiftK = -2 // recompute the view offset on the next frame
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
      const isOpen = rig.lid.rotation.x < LID_CLOSED - 0.6
      if (what === 'laptop') {
        if (!isOpen) {
          // Peek: lift the lid a little and let it fall shut again.
          lidEggAngle = LID_CLOSED - 0.9
          lidEggUntil = t + 0.9
        } else {
          egg = FORTUNES[fortune++ % FORTUNES.length]
          eggUntil = t + 3.6
          lastKey = ''
        }
      } else if (what === 'laptop-double') {
        if (isOpen) {
          lidEggAngle = LID_CLOSED - 0.05
          lidEggUntil = t + 0.65
        }
      } else if (what === 'hood') {
        hood.burst()
      } else if (what === 'phones') {
        bassUntil = t + 1.8
      }
      requestRender()
    },
    setHacker(on) {
      hacker = on
      hood.setMode(on ? 'hacker' : 'normal')
      lastKey = ''
      requestRender()
    },
    reveal(word) {
      hood.reveal(word)
      requestRender()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(pending)
      renderer.setAnimationLoop(null)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      disposeTree(rig.root)
      if (custom) disposeTree(custom)
      dustGeo.dispose()
      dustMat.map?.dispose()
      dustMat.dispose()
      screenTexture.dispose()
      codeTexture.dispose()
      envMap.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}
