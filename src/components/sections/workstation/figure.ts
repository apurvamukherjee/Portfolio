import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SCREEN_H, SCREEN_W } from './screen'

/**
 * The figure and its MacBook, built from primitives so there is nothing to download. Sizes are
 * in metres: the laptop is a 14-inch MacBook Pro (31.2 × 22.1 cm), the figure about 1.75 m.
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)

export const LID_CLOSED = Math.PI / 2
export const LID_OPEN = -0.2

// MacBook Pro 14": width, depth, base thickness, lid height, lid thickness.
const MB_W = 0.312
const MB_D = 0.221
const MB_T = 0.0125
const LID_H = 0.2085
const LID_T = 0.0045
const SCREEN_WIDTH = MB_W - 0.012
const SCREEN_HEIGHT = SCREEN_WIDTH / (SCREEN_W / SCREEN_H)
const SCREEN_Y = 0.0118 + SCREEN_HEIGHT / 2

export function canvasTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) paint(ctx)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Rounded rectangle outline, centred on the origin. */
function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

/** A rounded slab: w × h outline, `thickness` deep along +z, front face at z = 0. */
function slab(w: number, h: number, r: number, thickness: number, bevel: number, curveSegments = 10) {
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
    depth: Math.max(0.0001, thickness - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments,
  })
  geo.translate(0, 0, -(thickness - bevel))
  return geo
}

/** Apple-style logo outline in a 100-unit box (y up), centred. */
function appleShapes(size: number): THREE.Shape[] {
  const k = size / 100
  const P = (x: number, y: number): [number, number] => [(x - 50) * k, (52 - y) * k]
  const b = new THREE.Shape()
  const pts: [number, number, number, number, number, number][] = [
    // c1x, c1y, c2x, c2y, x, y
    [43, 31, 37, 26, 29, 26],
    [15, 26, 5, 38, 5, 55],
    [5, 75, 17, 97, 29, 97],
    [37, 97, 40, 93, 50, 93],
    [60, 93, 63, 97, 71, 97],
    [83, 97, 91, 82, 95, 72],
    [84, 67, 79, 59, 79, 50],
    [79, 41, 84, 36, 90, 33],
    [85, 27, 78, 26, 72, 26],
    [63, 26, 57, 31, 50, 31],
  ]
  b.moveTo(...P(50, 31))
  for (const [c1x, c1y, c2x, c2y, x, y] of pts) b.bezierCurveTo(...P(c1x, c1y), ...P(c2x, c2y), ...P(x, y))
  const leaf = new THREE.Shape()
  leaf.moveTo(...P(50, 23))
  leaf.bezierCurveTo(...P(50, 12), ...P(58, 4), ...P(69, 2))
  leaf.bezierCurveTo(...P(69, 13), ...P(61, 22), ...P(50, 23))
  return [b, leaf]
}

/** Fine knit noise for the hoodie fabric, tiled. */
function fabricNoise() {
  const tex = canvasTexture(128, 128, (ctx) => {
    const img = ctx.createImageData(128, 128)
    for (let i = 0; i < img.data.length; i += 4) {
      const px = (i / 4) % 128
      const row = Math.floor(i / 4 / 128)
      // Knit: alternating V stitches, plus fibre noise.
      const stitch = (row + (px % 4 < 2 ? 0 : 1)) % 3 === 0 ? 34 : 0
      const v = 120 + stitch + (Math.random() - 0.5) * 60
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  })
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(7, 7)
  return tex
}

/** Brushed-metal streaks, for the headband and the ear-cup caps. */
function brushedNoise() {
  const tex = canvasTexture(256, 32, (ctx) => {
    ctx.fillStyle = '#808080'
    ctx.fillRect(0, 0, 256, 32)
    for (let i = 0; i < 900; i++) {
      const y = Math.random() * 32
      const g = 100 + Math.random() * 60
      ctx.fillStyle = `rgb(${g},${g},${g})`
      ctx.fillRect(Math.random() * 256, y, 20 + Math.random() * 120, 0.6)
    }
  })
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** The deck around the keys: speaker grilles and the keyboard well, on aluminium. */
function deckTexture() {
  const W = 1024
  const H = Math.round((1024 * MB_D) / MB_W)
  const sx = W / MB_W
  return canvasTexture(W, H, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#46474d')
    g.addColorStop(1, '#3b3c41')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    // Keyboard well
    ctx.fillStyle = '#121215'
    roundRect(ctx, W / 2 - KB_W_HALF * sx - 6, KB_Z0 * sx - 6, KB_W_HALF * 2 * sx + 12, KB_DEPTH * sx + 12, 10)
    ctx.fill()
    // Speaker grilles: fields of fine holes either side of the keys
    ctx.fillStyle = '#1b1b1f'
    const gx = [W / 2 - (KB_W_HALF + 0.0145) * sx, W / 2 + (KB_W_HALF + 0.0055) * sx]
    for (const x0 of gx) {
      for (let y = KB_Z0 * sx; y < (KB_Z0 + KB_DEPTH) * sx; y += 5) {
        for (let x = x0; x < x0 + 0.009 * sx; x += 5) ctx.fillRect(x + ((y / 5) % 2) * 2.5, y, 2, 2)
      }
    }
    // Thumb scoop on the front edge
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    roundRect(ctx, W / 2 - 50, H - 6, 100, 8, 4)
    ctx.fill()
  })
}

// Keyboard layout, in key units (u). Every row is 15u wide.
const U = 0.0185
const KEY_GAP = 0.0023
const KB_W_HALF = (15 * U) / 2
const KB_Z0 = 0.016
const ROWS: { h: number; keys: number[] }[] = [
  { h: 0.62, keys: [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5] },
  { h: 1, keys: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2] },
  { h: 1, keys: [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5] },
  { h: 1, keys: [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.2] },
  { h: 1, keys: [2.35, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.65] },
  { h: 1, keys: [1, 1, 1, 1.25, 5.5, 1.25, 1, 1, -1, 1] },
]
const KB_DEPTH = ROWS.reduce((n, r) => n + r.h, 0) * U

function buildKeyboard(keyMaterial: THREE.Material, touchId: THREE.Material) {
  const group = new THREE.Group()
  const placements: { x: number; z: number; w: number; d: number; touch?: boolean }[] = []
  let z = KB_Z0
  ROWS.forEach((row, r) => {
    let x = -KB_W_HALF
    row.keys.forEach((w, k) => {
      const d = row.h * U
      if (w < 0) {
        // Up/down arrows share one slot, stacked half height.
        placements.push({ x: x + U / 2, z: z + d / 4, w: U, d: d / 2 })
        placements.push({ x: x + U / 2, z: z + (d * 3) / 4, w: U, d: d / 2 })
        x += U
        return
      }
      const width = w * U
      const isArrowLR = r === 5 && (k === 7 || k === 9)
      if (isArrowLR) placements.push({ x: x + width / 2, z: z + (d * 3) / 4, w: width, d: d / 2 })
      else placements.push({ x: x + width / 2, z: z + d / 2, w: width, d, touch: r === 0 && k === row.keys.length - 1 })
      x += width
    })
    z += row.h * U
  })
  const keyGeo = new RoundedBoxGeometry(1, 1, 1, 2, 0.18)
  const keys = new THREE.InstancedMesh(keyGeo, keyMaterial, placements.length)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  placements.forEach((p, i) => {
    m.compose(V(p.x, 0.0006, p.z), q, V(p.w - KEY_GAP, 0.0014, p.d - KEY_GAP))
    keys.setMatrixAt(i, m)
  })
  group.add(keys)
  const t = placements.find((p) => p.touch)
  if (t) {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(t.w - KEY_GAP * 1.6, 0.0016, t.d - KEY_GAP * 1.6), touchId)
    ring.position.set(t.x, 0.0007, t.z)
    group.add(ring)
  }
  return { group, count: placements.length }
}

/** Light that leaks around the keys when the backlight is on. */
function keyGlowTexture() {
  return canvasTexture(512, 192, (ctx) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, 512, 192)
    const g = ctx.createRadialGradient(256, 96, 10, 256, 96, 300)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(1, '#9aa4b8')
    ctx.fillStyle = g
    ctx.globalAlpha = 0.85
    ctx.fillRect(6, 6, 500, 180)
  })
}

/** Halo around the display: transparent in the middle, a soft glow spilling past the edges. */
function haloTexture() {
  return canvasTexture(256, 160, (ctx) => {
    ctx.clearRect(0, 0, 256, 160)
    ctx.filter = 'blur(14px)'
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.lineWidth = 22
    roundRect(ctx, 40, 32, 176, 96, 8)
    ctx.stroke()
    ctx.filter = 'none'
  })
}

function bezelTextTexture() {
  return canvasTexture(256, 32, (ctx) => {
    ctx.clearRect(0, 0, 256, 32)
    ctx.fillStyle = 'rgba(200,200,210,0.75)'
    ctx.font = '500 20px -apple-system, "Helvetica Neue", Poppins, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('MacBook Pro', 128, 17)
  })
}

function emblemTexture() {
  return canvasTexture(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256)
    ctx.font = '800 92px "JetBrains Mono", ui-monospace, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = '#ff2020'
    ctx.shadowBlur = 20
    ctx.fillStyle = '#ff4a4a'
    ctx.fillText('</>', 128, 132)
  })
}

/** A capsule from a to b. */
function limb(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material, radial = 20) {
  const dir = b.clone().sub(a)
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.001, dir.length()), 6, radial), material)
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
  return mesh
}

/** A cylinder from a to b (strings, cuffs, rods). */
function rod(a: THREE.Vector3, b: THREE.Vector3, rTop: number, rBottom: number, material: THREE.Material, radial = 16) {
  const dir = b.clone().sub(a)
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, dir.length(), radial), material)
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
  return mesh
}

/**
 * The hood: a sphere with an oval opening cut in the front, and a rolled edge around the
 * opening that hides the cut. Returns the shell and the edge.
 */
function buildHood(material: THREE.Material, seg: number) {
  const R = 0.178
  const geo = new THREE.SphereGeometry(R, Math.round(56 * seg), Math.round(40 * seg), 0, Math.PI * 2, 0, Math.PI * 0.83)
  // Opening: an ellipse around the forward direction, in (azimuth, elevation) angles.
  const AZ = 0.56
  const EL_TOP = 0.52
  const EL_BOTTOM = 0.82
  const inOpening = (v: THREE.Vector3) => {
    const az = Math.atan2(v.x, v.z)
    const el = Math.asin(THREE.MathUtils.clamp(v.y / R, -1, 1))
    if (Math.abs(az) > Math.PI / 2) return false
    const elR = el >= 0 ? EL_TOP : EL_BOTTOM
    return (az / AZ) ** 2 + (el / elR) ** 2 < 1
  }
  const pos = geo.attributes.position
  const index = geo.index!
  const keep: number[] = []
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const c = new THREE.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const ia = index.getX(i)
    const ib = index.getX(i + 1)
    const ic = index.getX(i + 2)
    a.fromBufferAttribute(pos, ia)
    b.fromBufferAttribute(pos, ib)
    c.fromBufferAttribute(pos, ic)
    const centroid = a.add(b).add(c).multiplyScalar(1 / 3)
    if (!inOpening(centroid)) keep.push(ia, ib, ic)
  }
  geo.setIndex(keep)
  const shell = new THREE.Mesh(geo, material)

  // Rolled edge: a tube along the opening's boundary, pushed slightly outward.
  const ring: THREE.Vector3[] = []
  const N = 64
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2
    const az = Math.sin(t) * AZ * 0.98
    const el = Math.cos(t) * (Math.cos(t) >= 0 ? EL_TOP : EL_BOTTOM) * 0.98
    const r = R * 1.012
    ring.push(V(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r))
  }
  const edge = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), Math.round(96 * seg), 0.0125, 10, true),
    material,
  )
  return { shell, edge, R, AZ, EL_TOP, EL_BOTTOM }
}

export interface Rig {
  root: THREE.Group
  torso: THREE.Group
  head: THREE.Group
  laptop: THREE.Group
  lid: THREE.Group
  strings: THREE.Group[]
  /** Pickable parts, for taps. */
  parts: { laptop: THREE.Object3D; hood: THREE.Object3D; phones: THREE.Object3D }
  accent: THREE.MeshStandardMaterial
  led: THREE.MeshBasicMaterial
  logo: THREE.MeshStandardMaterial
  screenMaterial: THREE.MeshBasicMaterial
  halo: THREE.MeshBasicMaterial
  keyGlow: THREE.MeshBasicMaterial
  codeMaterial: THREE.MeshBasicMaterial
}

export function buildFigure(screenTexture: THREE.Texture, codeTexture: THREE.Texture, lite: boolean): Rig {
  const seg = lite ? 0.7 : 1
  const fabricBump = fabricNoise()
  const brushed = brushedNoise()
  const fabric = new THREE.MeshStandardMaterial({ color: 0x1b1b20, roughness: 0.94, bumpMap: fabricBump, bumpScale: 0.7 })
  const hoodFabric = fabric.clone()
  hoodFabric.side = THREE.DoubleSide
  const rib = new THREE.MeshStandardMaterial({ color: 0x131316, roughness: 1, bumpMap: fabricBump, bumpScale: 1.2 })
  const seam = new THREE.MeshStandardMaterial({ color: 0x0e0e11, roughness: 1 })
  const string = new THREE.MeshStandardMaterial({ color: 0xd11f1f, roughness: 0.55 })
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9d9e0, metalness: 1, roughness: 0.16 })
  const glove = new THREE.MeshStandardMaterial({ color: 0x0d0d10, roughness: 0.55, bumpMap: fabricBump, bumpScale: 0.3 })
  const voidMat = new THREE.MeshBasicMaterial({ color: 0x000000 })
  // Headphones
  const shellPlastic = new THREE.MeshStandardMaterial({ color: 0x18181c, roughness: 0.38, metalness: 0.2 })
  const bandMetal = new THREE.MeshStandardMaterial({ color: 0x5a5c63, metalness: 1, roughness: 0.32, roughnessMap: brushed })
  const capMetal = new THREE.MeshStandardMaterial({ color: 0x2c2d33, metalness: 1, roughness: 0.3, roughnessMap: brushed })
  const leather = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.55, bumpMap: fabricBump, bumpScale: 0.15 })
  const meshFabric = new THREE.MeshStandardMaterial({ color: 0x1e1e23, roughness: 1, bumpMap: fabricBump, bumpScale: 1.5 })
  const accent = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1a1a, emissiveIntensity: 1, roughness: 0.4 })
  const led = new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false })
  const emblem = new THREE.MeshBasicMaterial({ map: emblemTexture(), transparent: true, toneMapped: false, depthWrite: false })
  // MacBook
  const aluminium = new THREE.MeshStandardMaterial({ color: 0x3d3e44, metalness: 0.92, roughness: 0.36 })
  const deck = new THREE.MeshStandardMaterial({ map: deckTexture(), metalness: 0.6, roughness: 0.45 })
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6 })
  const touchId = new THREE.MeshStandardMaterial({ color: 0x0d0d10, metalness: 0.6, roughness: 0.2 })
  const trackpadMat = new THREE.MeshStandardMaterial({ color: 0x404147, metalness: 0.4, roughness: 0.22 })
  const portMat = new THREE.MeshBasicMaterial({ color: 0x050506 })
  const hingeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1d, metalness: 0.7, roughness: 0.4 })
  const glassBlack = new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 0.08, metalness: 0.4 })
  const glare = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.05, metalness: 1, transparent: true, opacity: 0.22, depthWrite: false })
  const logo = new THREE.MeshStandardMaterial({ color: 0xe8e8ee, metalness: 1, roughness: 0.08, emissive: 0xffffff, emissiveIntensity: 0.05 })
  const screenMaterial = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false })
  const halo = new THREE.MeshBasicMaterial({
    map: haloTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    color: 0x000000,
  })
  const keyGlow = new THREE.MeshBasicMaterial({ map: keyGlowTexture(), color: 0x000000, toneMapped: false })
  const codeMaterial = new THREE.MeshBasicMaterial({ map: codeTexture, toneMapped: false })

  const root = new THREE.Group()
  const torso = new THREE.Group()
  root.add(torso)

  // ── Hoodie body ────────────────────────────────────────────────────────────────────────
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.34, 10, Math.round(36 * seg)), fabric)
  body.scale.set(1.34, 1, 0.8)
  body.position.set(0, 1.08, 0)
  torso.add(body)
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.11, Math.round(28 * seg), 18), fabric)
    shoulder.scale.set(1.05, 0.86, 0.95)
    shoulder.position.set(s * 0.255, 1.32, -0.005)
    torso.add(shoulder)
    // Raglan seam from the collar to the underarm.
    const curve = new THREE.CatmullRomCurve3([V(s * 0.1, 1.43, 0.09), V(s * 0.2, 1.38, 0.1), V(s * 0.27, 1.27, 0.085), V(s * 0.3, 1.17, 0.05)])
    torso.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0028, 6, false), seam))
  }
  // Fabric gathered at the back of the neck, and the cowl where the hood meets the chest.
  const gather = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 18), fabric)
  gather.scale.set(1.25, 0.62, 0.85)
  gather.position.set(0, 1.42, -0.07)
  torso.add(gather)
  const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.04, 14, Math.round(40 * seg)), fabric)
  cowl.rotation.x = Math.PI / 2 - 0.25
  cowl.position.set(0, 1.405, 0.035)
  cowl.scale.set(1.18, 1, 1)
  torso.add(cowl)
  // Ribbed hem, just visible under the laptop.
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.258, 0.06, Math.round(40 * seg), 1, true), rib)
  hem.scale.set(1, 1, 0.62)
  hem.position.set(0, 0.79, 0)
  torso.add(hem)

  // Drawstrings: each hangs from a pivot at the eyelet so it can swing.
  const strings: THREE.Group[] = []
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(s * 0.045, 1.4, 0.158)
    torso.add(pivot)
    const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.0065, 0.002, 6, 16), chrome)
    eyelet.position.set(0, 0.003, 0.001)
    pivot.add(eyelet)
    pivot.add(rod(V(0, 0, 0), V(s * 0.01, -0.1, 0.012), 0.0045, 0.0045, string, 8))
    pivot.add(rod(V(s * 0.01, -0.1, 0.012), V(s * 0.0106, -0.12, 0.013), 0.0058, 0.0058, chrome, 10))
    strings.push(pivot)
  }

  // ── Arms, holding the laptop out in front ─────────────────────────────────────────────
  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.27, 1.3, 0)
    const elbow = V(s * 0.315, 1.06, 0.06)
    const wrist = V(s * 0.205, 1.0, 0.27)
    torso.add(limb(shoulder, elbow, 0.07, fabric))
    torso.add(limb(elbow, wrist, 0.062, fabric))
    // Sleeve folds: two soft rings bunched above the cuff.
    const dir = wrist.clone().sub(elbow).normalize()
    for (const t of [0.55, 0.72]) {
      const at = elbow.clone().lerp(wrist, t)
      const fold = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0055, 8, 24), fabric)
      fold.position.copy(at)
      fold.quaternion.setFromUnitVectors(V(0, 0, 1), dir)
      torso.add(fold)
    }
    torso.add(rod(wrist.clone().addScaledVector(dir, -0.05), wrist.clone().addScaledVector(dir, 0.006), 0.056, 0.059, rib, 24))
    // Gloved hand: palm under the laptop's edge, fingers curled under, thumb on the deck.
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.044, 20, 14), glove)
    palm.scale.set(0.8, 0.6, 1.3)
    palm.position.set(s * 0.17, 1.0, 0.31)
    torso.add(palm)
    for (let f = 0; f < 4; f++) {
      const z = 0.29 + f * 0.017
      torso.add(limb(V(s * 0.158, 0.996, z), V(s * 0.128, 1.008, z + 0.006), 0.0085, glove, 10))
    }
    torso.add(limb(V(s * 0.168, 1.03, 0.285), V(s * 0.146, 1.029, 0.325), 0.011, glove, 12))
    // Knuckle strap with a red stitch, gym-glove style.
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.05), rib)
    strap.position.set(s * 0.19, 1.012, 0.305)
    torso.add(strap)
  }
  // Gym patch on the left sleeve.
  const patch = new THREE.Mesh(new RoundedBoxGeometry(0.006, 0.05, 0.05, 2, 0.004), string)
  patch.position.set(0.345, 1.22, 0.025)
  patch.rotation.z = 0.2
  torso.add(patch)

  // ── Head: hood up, a field of encrypted code where a face would be, headphones ────────
  const head = new THREE.Group()
  head.position.set(0, 1.565, 0.01)
  torso.add(head)
  const hoodFrame = new THREE.Group()
  hoodFrame.scale.set(1, 1.13, 1.1)
  hoodFrame.rotation.x = -0.16
  head.add(hoodFrame)
  const hood = buildHood(hoodFabric, seg)
  hoodFrame.add(hood.shell, hood.edge)
  // Code field: a recessed curved panel just inside the opening.
  const codeR = 0.14
  const code = new THREE.Mesh(
    new THREE.SphereGeometry(codeR, 40, 32, Math.PI / 2 - 1.05, 2.1, Math.PI / 2 - 1.15, 2.15),
    codeMaterial,
  )
  // Set back from the rim so the hood overhangs it and the code sits in shadow.
  code.position.set(0, -0.01, -0.03)
  hoodFrame.add(code)
  const darkness = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18), voidMat)
  darkness.scale.set(1, 1.04, 0.96)
  darkness.position.set(0, -0.01, -0.04)
  hoodFrame.add(darkness)

  // Headphones
  const phones = new THREE.Group()
  head.add(phones)
  const BAND_START = Math.PI * 0.12
  const BAND_Y = -0.005
  const CUP_Y = -0.05
  const bandArc = new THREE.TorusGeometry(0.212, 0.009, 10, Math.round(72 * seg), Math.PI - BAND_START * 2)
  const band = new THREE.Mesh(bandArc, bandMetal)
  band.rotation.z = BAND_START
  band.scale.set(1, 1.06, 2.2)
  band.position.set(0, BAND_Y, -0.004)
  phones.add(band)
  const cushionBand = new THREE.Mesh(new THREE.TorusGeometry(0.197, 0.013, 12, Math.round(56 * seg), Math.PI * 0.62), leather)
  cushionBand.rotation.z = Math.PI * 0.19
  cushionBand.scale.set(1, 1.06, 1.7)
  cushionBand.position.set(0, BAND_Y, -0.004)
  phones.add(cushionBand)
  for (const s of [-1, 1]) {
    // Band end, slider rods and the yoke that holds the cup.
    const endX = s * 0.212 * Math.cos(BAND_START)
    const endY = BAND_Y + 0.212 * 1.06 * Math.sin(BAND_START)
    const capEnd = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.03, 0.036, 2, 0.006), shellPlastic)
    capEnd.position.set(endX, endY, -0.004)
    phones.add(capEnd)
    // Extendable sliders from the band end down into the top of the yoke.
    const yokeTop = CUP_Y + 0.07 * 1.15
    for (const dz of [-0.009, 0.009]) {
      phones.add(rod(V(endX, endY - 0.01, dz - 0.004), V(s * 0.224, yokeTop, dz - 0.004), 0.0028, 0.0028, chrome, 10))
    }
    const cup = new THREE.Group()
    cup.position.set(s * 0.212, CUP_Y, -0.004)
    phones.add(cup)
    // Yoke: an arc over the cup, from front pivot to back pivot.
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.0055, 8, 40, Math.PI), shellPlastic)
    yoke.rotation.y = Math.PI / 2
    yoke.position.set(s * 0.012, 0, 0)
    yoke.scale.set(1, 1.15, 1)
    cup.add(yoke)
    for (const dz of [-0.07, 0.07]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.01, 14), chrome)
      pin.rotation.z = Math.PI / 2
      pin.position.set(s * 0.012, 0, dz)
      cup.add(pin)
    }
    // The cup: an oval housing, a brushed cap with an accent ring and the </> mark, the pad.
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.068, 0.038, Math.round(40 * seg)), shellPlastic)
    housing.rotation.z = Math.PI / 2
    housing.scale.set(1.16, 1, 1)
    housing.position.x = s * 0.004
    cup.add(housing)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.058, 0.006, Math.round(40 * seg)), capMetal)
    cap.rotation.z = Math.PI / 2
    cap.scale.set(1.16, 1, 1)
    cap.position.x = s * 0.025
    cup.add(cap)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0028, 8, 48), accent)
    ring.rotation.y = Math.PI / 2
    ring.scale.set(1, 1.16, 1)
    ring.position.x = s * 0.0255
    cup.add(ring)
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), emblem)
    mark.rotation.y = s * Math.PI / 2
    mark.position.x = s * 0.0285
    cup.add(mark)
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.019, 14, 36), leather)
    pad.rotation.y = Math.PI / 2
    pad.scale.set(1, 1.18, 0.8)
    pad.position.x = s * -0.022
    cup.add(pad)
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.046, 28), meshFabric)
    inner.rotation.y = -s * Math.PI / 2
    inner.scale.set(1, 1.18, 1)
    inner.position.x = s * -0.026
    cup.add(inner)
    if (s < 0) {
      // Status light on the left cup.
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 10, 8), led)
      dot.position.set(s * 0.019, -0.062, 0.03)
      cup.add(dot)
    }
  }

  // ── The MacBook ───────────────────────────────────────────────────────────────────────
  // Origin on the hinge line. The base reaches toward the camera; the lid stands at the hinge
  // with its screen facing out, so the figure is showing you the work.
  const laptop = new THREE.Group()
  laptop.position.set(0, 1.03, 0.2)
  laptop.rotation.x = 0.1
  torso.add(laptop)

  const baseGeo = slab(MB_W, MB_D, 0.011, MB_T, 0.0018)
  baseGeo.rotateX(-Math.PI / 2) // outline now lies in XZ; thickness runs from y = 0 (deck) down
  baseGeo.translate(0, 0, MB_D / 2)
  const base = new THREE.Mesh(baseGeo, aluminium)
  laptop.add(base)
  const deckPlane = new THREE.Mesh(new THREE.PlaneGeometry(MB_W - 0.006, MB_D - 0.006), deck)
  deckPlane.rotation.x = -Math.PI / 2
  deckPlane.position.set(0, 0.0004, MB_D / 2)
  laptop.add(deckPlane)
  // Backlight under the keys (lit with the screen), then the keys themselves.
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(KB_W_HALF * 2 + 0.004, KB_DEPTH + 0.004), keyGlow)
  glowPlane.rotation.x = -Math.PI / 2
  glowPlane.position.set(0, 0.0006, KB_Z0 + KB_DEPTH / 2)
  laptop.add(glowPlane)
  const keyboard = buildKeyboard(keyMat, touchId)
  keyboard.group.position.y = 0.0002
  laptop.add(keyboard.group)
  const pad = new THREE.Mesh(slab(0.15, 0.088, 0.006, 0.0006, 0.0002, 6), trackpadMat)
  pad.geometry.rotateX(-Math.PI / 2)
  pad.position.set(0, 0.0011, KB_Z0 + KB_DEPTH + 0.006 + 0.044)
  laptop.add(pad)
  // Ports: MagSafe and two USB-C on the left; HDMI, USB-C and SD on the right.
  const portY = -MB_T / 2
  const ports: [number, number, number][] = [
    [-1, 0.05, 0.011],
    [-1, 0.08, 0.0085],
    [-1, 0.095, 0.0085],
    [1, 0.05, 0.014],
    [1, 0.075, 0.0085],
    [1, 0.11, 0.024],
  ]
  for (const [s, z, len] of ports) {
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0032, len), portMat)
    port.position.set(s * (MB_W / 2 + 0.0002), portY, z)
    laptop.add(port)
  }
  for (const [x, z] of [[-0.13, 0.02], [0.13, 0.02], [-0.13, 0.2], [0.13, 0.2]]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.0012, 16), hingeMat)
    foot.position.set(x, -MB_T - 0.0005, z)
    laptop.add(foot)
  }
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, MB_W - 0.05, 20), hingeMat)
  hinge.rotation.z = Math.PI / 2
  hinge.position.set(0, -0.003, -0.0015)
  laptop.add(hinge)

  const lid = new THREE.Group()
  lid.position.set(0, 0.0015, -0.0025)
  lid.rotation.x = LID_CLOSED
  laptop.add(lid)
  const shellGeo = slab(MB_W, LID_H, 0.011, LID_T, 0.0014)
  shellGeo.translate(0, LID_H / 2, 0)
  lid.add(new THREE.Mesh(shellGeo, aluminium))
  const glassGeo = new THREE.ShapeGeometry(roundedRectShape(MB_W - 0.003, LID_H - 0.003, 0.0095), 10)
  const glass = new THREE.Mesh(glassGeo, glassBlack)
  glass.position.set(0, LID_H / 2, 0.0003)
  lid.add(glass)
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_WIDTH, SCREEN_HEIGHT), screenMaterial)
  screen.position.set(0, SCREEN_Y, 0.0005)
  lid.add(screen)
  // The notch, with a camera lens.
  const notchShape = roundedRectShape(0.03, 0.009, 0.003)
  const notch = new THREE.Mesh(new THREE.ShapeGeometry(notchShape, 6), glassBlack)
  notch.position.set(0, SCREEN_Y + SCREEN_HEIGHT / 2 + 0.0015, 0.0007)
  lid.add(notch)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0013, 16), new THREE.MeshStandardMaterial({ color: 0x10142a, metalness: 1, roughness: 0.05 }))
  lens.position.set(0, SCREEN_Y + SCREEN_HEIGHT / 2 + 0.0012, 0.0009)
  lid.add(lens)
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.00375), new THREE.MeshBasicMaterial({ map: bezelTextTexture(), transparent: true, depthWrite: false }))
  label.position.set(0, 0.0055, 0.0006)
  lid.add(label)
  // Glass glare over the display, and the light spilling past its edges.
  const glarePlane = new THREE.Mesh(new THREE.PlaneGeometry(MB_W - 0.004, LID_H - 0.004), glare)
  glarePlane.position.set(0, LID_H / 2, 0.0011)
  lid.add(glarePlane)
  const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_WIDTH * (256 / 176), SCREEN_HEIGHT * (160 / 96)), halo)
  haloPlane.position.set(0, SCREEN_Y, 0.0016)
  lid.add(haloPlane)
  // Apple logo on the back of the lid, mirror-polished.
  const logoGeo = new THREE.ShapeGeometry(appleShapes(0.052), 16)
  const logoMesh = new THREE.Mesh(logoGeo, logo)
  // Facing out of the back of the lid, and turned so it reads upright from in front of the
  // figure while the lid is shut.
  logoMesh.rotation.set(0, Math.PI, Math.PI)
  logoMesh.position.set(0, LID_H / 2 + 0.004, -LID_T - 0.0002)
  lid.add(logoMesh)

  return {
    root,
    torso,
    head,
    laptop,
    lid,
    strings,
    parts: { laptop, hood: hoodFrame, phones },
    accent,
    led,
    logo,
    screenMaterial,
    halo,
    keyGlow,
    codeMaterial,
  }
}

export function disposeTree(object: THREE.Object3D) {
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
