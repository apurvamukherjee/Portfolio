import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CORDS, LAPTOP, WATCH } from './figureData'

/**
 * The figure and its MacBook, built from primitives so there is nothing to download. Sizes are
 * in metres: the laptop is a 14-inch MacBook Pro (31.2 × 22.1 cm), the figure about 1.75 m.
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)

// MacBook Pro 14": width, depth, base thickness, lid height, lid thickness.
const MB_W = 0.312
const MB_D = 0.221
const MB_T = 0.0125
const LID_H = 0.2085
const LID_T = 0.0045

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

/**
 * Braided drawcord as a bump map: a herringbone of short slanted yarns, the two halves leaning
 * opposite ways, so the cord reads as woven tape rather than a smooth plastic strip.
 * u runs along the cord, v across it.
 */
function weaveBump() {
  const tex = canvasTexture(64, 64, (ctx) => {
    const img = ctx.createImageData(64, 64)
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const lean = y < 32 ? 1 : -1
        const yarn = ((x + lean * y * 0.9) % 8 + 8) % 8
        const ridge = Math.max(0, 1 - Math.abs(yarn - 4) / 3.2)
        const edge = Math.abs(y - 32) < 2 || y < 2 || y > 61 ? -40 : 0
        const v = 96 + ridge * 120 + edge + (Math.random() - 0.5) * 24
        const i = (y * 64 + x) * 4
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  })
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

/**
 * A flat woven cord swept along a curve: a rounded, flattened section whose wide face lies on
 * the cloth (`normal` is the cloth's outward direction), with a slight natural twist.
 * UVs: u along the cord (one repeat per centimetre), v across it.
 */
function flatCord(curve: THREE.Curve<THREE.Vector3>, segments: number, halfWidth: number, halfThick: number, normal: THREE.Vector3, twist = 0) {
  const RADIAL = 14
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const across = new THREE.Vector3()
  const up = new THREE.Vector3()
  const length = curve.getLength()
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const p = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t)
    across.crossVectors(normal, tangent).normalize()
    up.crossVectors(tangent, across).normalize()
    // A little twist along its length, as a real cord never lies perfectly flat; none at the ends.
    const a0 = Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) * twist
    const ca = Math.cos(a0)
    const sa = Math.sin(a0)
    for (let j = 0; j <= RADIAL; j++) {
      const a = (j / RADIAL) * Math.PI * 2
      // A stadium: flat faces with rounded edges.
      const w = halfWidth * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55)
      const h = halfThick * Math.sin(a)
      const x = w * ca - h * sa
      const y = w * sa + h * ca
      positions.push(p.x + across.x * x + up.x * y, p.y + across.y * x + up.y * y, p.z + across.z * x + up.z * y)
      uvs.push((t * length) / 0.01, j / RADIAL)
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < RADIAL; j++) {
      const a = i * (RADIAL + 1) + j
      const b = a + RADIAL + 1
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/**
 * Jersey knit as a normal map: rows of small V-shaped loops with fibre noise, so the cotton
 * catches light as cloth rather than a smooth shell. Tiled finely over the garment.
 */
function knitNormal() {
  const N = 256
  const h = new Float32Array(N * N)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      // Each loop is 8 px wide and 6 px tall; its two legs lean in, forming a V.
      const cx = (x % 8) - 3.5
      const cy = (y % 6) / 6
      const leg = Math.abs(Math.abs(cx) - (1 - cy) * 2.2 - 0.6)
      const loop = Math.max(0, 1 - leg / 1.6)
      h[y * N + x] = loop * 0.8 + (Math.random() - 0.5) * 0.35
    }
  }
  const tex = canvasTexture(N, N, (ctx) => {
    const img = ctx.createImageData(N, N)
    const at = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)]
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = (at(x + 1, y) - at(x - 1, y)) * 1.4
        const dy = (at(x, y + 1) - at(x, y - 1)) * 1.4
        const len = Math.hypot(dx, dy, 1)
        const i = (y * N + x) * 4
        img.data[i] = Math.round((-dx / len) * 127 + 128)
        img.data[i + 1] = Math.round((dy / len) * 127 + 128)
        img.data[i + 2] = Math.round((1 / len) * 127 + 128)
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  })
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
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

/** A dark watch face: a thin red ring and the time, dim so it never pulls the eye. */
function watchFaceTexture() {
  return canvasTexture(128, 160, (ctx) => {
    ctx.fillStyle = '#030304'
    ctx.fillRect(0, 0, 128, 160)
    ctx.strokeStyle = 'rgba(255,50,40,0.75)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(64, 80, 46, -Math.PI / 2, Math.PI * 1.1)
    ctx.stroke()
    ctx.fillStyle = 'rgba(230,230,240,0.85)'
    ctx.font = '600 30px ui-monospace, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('10:09', 64, 82)
  })
}

function emblemTexture(color = '#ff4a4a', glow: string | null = '#ff2020') {
  return canvasTexture(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256)
    ctx.font = '800 92px "JetBrains Mono", ui-monospace, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (glow) {
      ctx.shadowColor = glow
      ctx.shadowBlur = 20
    }
    ctx.fillStyle = color
    ctx.fillText('</>', 128, 132)
  })
}

/** A wordmark set in wide-tracked capitals, light on transparent, for prints on the hoodie. */
function wordmarkTexture(text: string, width = 512, height = 96) {
  const tex = canvasTexture(width, height, (ctx) => {
    ctx.clearRect(0, 0, width, height)
    ctx.font = `800 ${Math.round(height * 0.56)}px "Helvetica Neue", Arial, Poppins, sans-serif`
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#dedcd5'
    // Track the letters out by hand: canvas letterSpacing isn't everywhere yet.
    const gap = height * 0.16
    const widths = [...text].map((c) => ctx.measureText(c).width)
    let x = (width - (widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1))) / 2
    ;[...text].forEach((c, i) => {
      ctx.fillText(c, x, height / 2 + height * 0.03)
      x += widths[i] + gap
    })
    // Screen-print texture: the ink is broken by the knit underneath in tiny specks.
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < width * height * 0.05; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.25 + Math.random() * 0.6})`
      ctx.fillRect(Math.random() * width, Math.random() * height, 1 + Math.random() * 1.5, 1)
    }
    ctx.globalCompositeOperation = 'source-over'
  })
  tex.anisotropy = 4
  return tex
}

/** Rib knit: fine vertical ridges, for the hem, cuffs and neckband. */
function ribNoise() {
  const tex = canvasTexture(64, 16, (ctx) => {
    for (let x = 0; x < 64; x++) {
      const v = 110 + Math.round(70 * Math.sin((x / 64) * Math.PI * 2 * 8) ** 2) + Math.round((Math.random() - 0.5) * 20)
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.fillRect(x, 0, 1, 16)
    }
  })
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}



/** A cylinder from a to b (strings, cuffs, rods). */
function rod(a: THREE.Vector3, b: THREE.Vector3, rTop: number, rBottom: number, material: THREE.Material, radial = 16) {
  const dir = b.clone().sub(a)
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, dir.length(), radial), material)
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
  return mesh
}




export interface Rig {
  root: THREE.Group
  torso: THREE.Group
  head: THREE.Group
  laptop: THREE.Group
  strings: THREE.Group[]
  /** Pickable parts, for taps. */
  parts: { laptop: THREE.Object3D; hood: THREE.Object3D; phones: THREE.Object3D }
  accent: THREE.MeshStandardMaterial
  led: THREE.MeshBasicMaterial
  logo: THREE.MeshStandardMaterial
  codeMaterial: THREE.MeshBasicMaterial
  /** Settles once the figure model has loaded and is in place; rejects if it can't load. */
  ready: Promise<void>
}

/** The figure model: the hoodie, the gloved hand and the prints. A lighter one for weak devices. */
const MODEL_URL = (lite: boolean) => `${import.meta.env.BASE_URL}assets/models/${lite ? 'figure-lite' : 'figure'}.glb`

export function buildFigure(codeTexture: THREE.Texture, lite: boolean): Rig {
  const seg = lite ? 0.7 : 1
  const fabricBump = fabricNoise()
  const brushed = brushedNoise()
  const ribBump = ribNoise()
  const knit = knitNormal()
  // The model's texture coordinates are in metres: about 3 cm a repeat.
  knit.repeat.set(30, 30)
  // Cloth: a soft sheen on capable devices gives the brushed-fleece look; plain on lite ones.
  const cloth = (params: THREE.MeshPhysicalMaterialParameters): THREE.MeshStandardMaterial =>
    lite
      ? new THREE.MeshStandardMaterial({ envMapIntensity: 0.5, ...params })
      : new THREE.MeshPhysicalMaterial({
          // Cotton: a soft, low sheen at grazing angles and very little gloss head-on.
          sheen: 0.32,
          sheenRoughness: 0.9,
          sheenColor: 0x34343c,
          specularIntensity: 0.35,
          envMapIntensity: 0.5,
          ...params,
        })
  // Heavyweight black cotton, everything tonal: the only light colour is the Bluorng print.
  const knitScale = new THREE.Vector2(0.55, 0.55)
  const fabric = cloth({ color: 0x121214, roughness: 0.96, normalMap: knit, normalScale: knitScale })
  // Inside the hood: almost black, so the opening reads as a dark void round the code.
  const lining = new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 1, envMapIntensity: 0.2 })
  // Rib knit (hood edge, collar, cuffs, hem): matte, no sheen, deep ridges.
  const rib = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 1, bumpMap: ribBump, bumpScale: 2.2, envMapIntensity: 0.45 })
  // Flat braided cotton drawcord, the same black as the body.
  const string = new THREE.MeshStandardMaterial({ color: 0x141417, roughness: 0.94, bumpMap: weaveBump(), bumpScale: 1.4, envMapIntensity: 0.4 })
  // Eyelets and aglets: dark gunmetal, satin, so they sit in the cloth instead of shining on it.
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x3a3b41, metalness: 0.85, roughness: 0.42, envMapIntensity: 0.8 })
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
  const brandPrint = (map: THREE.Texture) =>
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.82,
      color: 0xd8d8d8,
      normalMap: knit,
      normalScale: new THREE.Vector2(0.35, 0.35),
      envMapIntensity: 0.5,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  const chestPrint = brandPrint(wordmarkTexture('BLUORNG'))
  const sleevePrint = brandPrint(wordmarkTexture('BLUORNG', 512, 80))
  // MacBook
  // Silver aluminium: a fine, fairly tight satin finish, so the room's neutral reflection gives
  // it its colour and the red rim light only catches a narrow band instead of tinting the lid.
  const aluminium = new THREE.MeshStandardMaterial({ color: 0xb9bcc3, metalness: 1, roughness: 0.24, envMapIntensity: 1.25 })
  const portMat = new THREE.MeshBasicMaterial({ color: 0x050506 })
  const hingeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1d, metalness: 0.7, roughness: 0.4 })
  const logo = new THREE.MeshStandardMaterial({ color: 0xe8e8ee, metalness: 1, roughness: 0.08, emissive: 0xffffff, emissiveIntensity: 0.05 })
  const codeMaterial = new THREE.MeshBasicMaterial({ map: codeTexture, toneMapped: false })
  // Watch: a matte black case and strap, the face dark with a thin red ring.
  const watchBand = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.7 })
  const watchCase = new THREE.MeshStandardMaterial({ color: 0x1c1d21, metalness: 0.8, roughness: 0.35 })
  const watchFace = new THREE.MeshBasicMaterial({ map: watchFaceTexture(), toneMapped: false })

  const root = new THREE.Group()
  const torso = new THREE.Group()
  root.add(torso)

  // ── The MacBook's place: shut, held flat against the chest by the left arm ─────────────
  // Laptop space: x across, y up out of the lid (the Apple logo side), z from the hinge (0) to
  // the front edge (MB_D). The pose comes from the figure model, so the hand, the sleeve and the
  // cloth it presses into all fit it exactly.
  const laptopO = V(...LAPTOP.origin)
  const laptopQ = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(V(...LAPTOP.basis[0]), V(...LAPTOP.basis[1]), V(...LAPTOP.basis[2])),
  )
  // The hoodie, the gloved hand and the prints come from the figure model (loadFigureModel);
  // the watch's case and face are built here, on the wrist the model measured.
  {
    const watch = new THREE.Mesh(new RoundedBoxGeometry(0.027, 0.032, 0.0075, 3, 0.0033), watchCase)
    const basis = new THREE.Matrix4().makeBasis(V(...WATCH.x), V(...WATCH.y), V(...WATCH.z))
    watch.quaternion.setFromRotationMatrix(basis)
    watch.position.set(...WATCH.centre)
    torso.add(watch)
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.021, 0.026), watchFace)
    dial.quaternion.copy(watch.quaternion)
    dial.position.copy(watch.position).addScaledVector(V(...WATCH.z), 0.0039)
    torso.add(dial)
  }

  // ── Head: hood up, a field of encrypted code where a face would be, headphones ────────
  // A head in proportion to the body: the hood and headphones are modelled at one size and the
  // whole head is scaled down to sit on a neck above the shoulders.
  const HEAD_K = 0.86
  const head = new THREE.Group()
  head.position.set(0, 1.583, 0.006)
  head.scale.setScalar(HEAD_K)
  torso.add(head)
  const hoodFrame = new THREE.Group()
  hoodFrame.scale.set(1, 1.13, 1.1)
  hoodFrame.rotation.x = -0.16
  head.add(hoodFrame)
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

  // Drawstrings: flat braided cords, each threaded through a dark metal eyelet at the bottom
  // corner of the hood opening. Each leaves its eyelet with a soft outward curl, then falls and
  // lies on the chest, drifting a little back in toward the middle, and ends in a matte metal
  // aglet. Their paths were walked down the model's chest. The bottom of the hood stays with the
  // body when the head turns, so they hang from the torso, on pivots so they can sway.
  const strings: THREE.Group[] = []
  const CORD_HALF_W = 0.0052
  const CORD_HALF_T = 0.0016
  const AGLET = 0.019
  CORDS.forEach((c, i) => {
    const s = i === 0 ? -1 : 1
    const eye = V(...c.eyelet)
    const pivot = new THREE.Group()
    pivot.position.copy(eye)
    torso.add(pivot)
    // Eyelet: a flat ring pressed into the cloth with a dark hole, facing out of the hood.
    const eyelet = new THREE.Group()
    eyelet.quaternion.setFromUnitVectors(V(0, 0, 1), V(...c.normal))
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0015, 10, 28), gunmetal)
    ring.scale.z = 0.55
    eyelet.add(ring)
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0042, 20), voidMat)
    hole.position.z = -0.0003
    eyelet.add(hole)
    pivot.add(eyelet)
    const cord = new THREE.CatmullRomCurve3(c.path.map((p) => V(...p).sub(eye)), false, 'centripetal')
    pivot.add(new THREE.Mesh(flatCord(cord, Math.round(80 * seg), CORD_HALF_W, CORD_HALF_T, V(0, 0.15, 1).normalize(), s * 0.35), string))
    // Aglet: a flat, round-ended metal tip crimped over the cord's end, a touch wider than it.
    const end = cord.getPoint(1)
    const along = cord.getTangent(1)
    const aglet = new THREE.Mesh(new RoundedBoxGeometry(CORD_HALF_W * 2.15, AGLET, CORD_HALF_T * 2.6, 3, CORD_HALF_T * 1.2), gunmetal)
    const faceOut = V(0, 0.15, 1).normalize()
    faceOut.addScaledVector(along, -faceOut.dot(along)).normalize()
    aglet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along.clone().cross(faceOut).normalize(), along, faceOut))
    aglet.position.copy(end).addScaledVector(along, AGLET * 0.5 - 0.003)
    pivot.add(aglet)
    strings.push(pivot)
  })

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

  // ── The MacBook, shut ────────────────────────────────────────────────────────────────
  // Origin on the hinge line, placed and turned above. Only what shows on a closed machine is
  // built: the base, its ports and feet, the hinge, the lid's shell and the Apple logo.
  const laptop = new THREE.Group()
  laptop.position.copy(laptopO)
  laptop.quaternion.copy(laptopQ)
  torso.add(laptop)

  const baseGeo = slab(MB_W, MB_D, 0.011, MB_T, 0.0018)
  baseGeo.rotateX(-Math.PI / 2) // outline now lies in XZ; thickness runs from y = 0 (deck) down
  baseGeo.translate(0, 0, MB_D / 2)
  laptop.add(new THREE.Mesh(baseGeo, aluminium))
  // The dark line between base and lid, and the thumb scoop in the front edge.
  const gap = new THREE.Mesh(new THREE.BoxGeometry(MB_W - 0.008, 0.0012, MB_D - 0.006), portMat)
  gap.position.set(0, 0.0008, MB_D / 2)
  laptop.add(gap)
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.0026, 0.0022), portMat)
  scoop.position.set(0, 0.0004, MB_D + 0.0001)
  laptop.add(scoop)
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

  // The lid, shut over the deck: its shell, and the mirror-polished logo on its back.
  const lid = new THREE.Group()
  lid.position.set(0, 0.0015, -0.0025)
  lid.rotation.x = Math.PI / 2
  laptop.add(lid)
  const shellGeo = slab(MB_W, LID_H, 0.011, LID_T, 0.0014)
  shellGeo.translate(0, LID_H / 2, 0)
  lid.add(new THREE.Mesh(shellGeo, aluminium))
  const logoGeo = new THREE.ShapeGeometry(appleShapes(0.052), 16)
  const logoMesh = new THREE.Mesh(logoGeo, logo)
  // Facing out of the back of the lid, and turned so it reads upright with the hinge on top.
  logoMesh.rotation.set(0, Math.PI, Math.PI)
  logoMesh.position.set(0, LID_H / 2 + 0.004, -LID_T - 0.0002)
  lid.add(logoMesh)

  // A hood-sized shape inside the hood, never drawn, so a tap anywhere on the hood counts.
  const hoodPick = new THREE.Mesh(new THREE.SphereGeometry(0.178, 16, 12), new THREE.MeshBasicMaterial({ visible: false }))
  hoodFrame.add(hoodPick)

  // ── The figure model ─────────────────────────────────────────────────────────────────
  // The hoodie is one piece of cloth (body, sleeves, cuffs, pocket and hood) skinned to two
  // bones: the body's and the head's. The head bone is hung inside the head group, so the top of
  // the hood turns with the head while its bottom stays on the shoulders. The model's materials
  // are named; each takes the matching material built above.
  const byName: Record<string, THREE.Material> = {
    fabric,
    lining,
    rib,
    glove,
    watchBand,
    void: voidMat,
    printChest: chestPrint,
    printSleeve: sleevePrint,
  }
  const ready = Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
  ]).then(async ([{ GLTFLoader }, { MeshoptDecoder }]) => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const gltf = await loader.loadAsync(MODEL_URL(lite))
    const model = gltf.scene
    let headBone: THREE.Object3D | undefined
    model.traverse((o) => {
      if ((o as THREE.Bone).isBone && o.name === 'Head') headBone = o
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const swap = (m: THREE.Material) => {
        const mine = byName[m.name] ?? fabric
        m.dispose()
        return mine
      }
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material)
      mesh.frustumCulled = false
    })
    torso.add(model)
    if (headBone) {
      // Same place at rest, now driven by the head: undo the head's scale so the cloth isn't scaled.
      head.add(headBone)
      headBone.position.set(0, 0, 0)
      headBone.quaternion.identity()
      headBone.scale.setScalar(1 / HEAD_K)
    }
  })


  return {
    root,
    torso,
    head,
    laptop,
    strings,
    parts: { laptop, hood: hoodFrame, phones },
    accent,
    led,
    logo,
    codeMaterial,
    ready,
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
