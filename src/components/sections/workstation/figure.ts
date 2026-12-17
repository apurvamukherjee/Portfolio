import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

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

/** A capsule from a to b. */
function limb(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material, radial = 20) {
  const dir = b.clone().sub(a)
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.001, dir.length()), 6, radial), material)
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
  return mesh
}

/**
 * A soft tube swept through points, with an elliptical cross-section that changes along it
 * (fingers, the hand, the thumb). `size(t)` gives the half-width along the side direction and the
 * half-thickness across it, for t from 0 to 1. `side` sets which way "width" points at the start;
 * it is carried along the curve without twisting. The far end closes in a rounded tip.
 */
function sweep(
  points: THREE.Vector3[],
  size: (t: number) => [number, number],
  side: THREE.Vector3,
  material: THREE.Material,
  rings = 24,
  radial = 14,
  roundTip = true,
) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
  const centres = curve.getSpacedPoints(rings - 1)
  const tangents = centres.map((_, i) => curve.getTangentAt(i / (rings - 1)))
  const frame: { c: THREE.Vector3; s: THREE.Vector3; u: THREE.Vector3; w: number; h: number }[] = []
  let s = side.clone()
  centres.forEach((c, i) => {
    const t = tangents[i]
    s = s.addScaledVector(t, -s.dot(t)).normalize()
    const [w, h] = size(i / (rings - 1))
    frame.push({ c, s: s.clone(), u: t.clone().cross(s).normalize(), w, h })
  })
  if (roundTip) {
    // A rounded cap past the last ring.
    const last = frame[frame.length - 1]
    const t = tangents[tangents.length - 1]
    const depth = Math.min(last.w, last.h) * 1.05
    for (let k = 1; k <= 5; k++) {
      const a = (k / 5) * (Math.PI / 2)
      const f = Math.max(Math.cos(a), 0.02)
      frame.push({ c: last.c.clone().addScaledVector(t, depth * Math.sin(a)), s: last.s, u: last.u, w: last.w * f, h: last.h * f })
    }
  }
  const pos: number[] = []
  const uv: number[] = []
  frame.forEach((f, i) => {
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2
      const p = f.c.clone().addScaledVector(f.s, Math.cos(a) * f.w).addScaledVector(f.u, Math.sin(a) * f.h)
      pos.push(p.x, p.y, p.z)
      uv.push(j / radial, i / (frame.length - 1))
    }
  })
  const index: number[] = []
  for (let i = 0; i < frame.length - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j
      const b = a + radial + 1
      index.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, material)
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
 * A row of stitches along a curve: tiny dashes lying on the surface, each one along the curve.
 * `normalAt` gives the surface's outward direction at a point, so every dash lies flat.
 */
function stitches(
  curve: THREE.Curve<THREE.Vector3>,
  count: number,
  material: THREE.Material,
  normalAt: (p: THREE.Vector3) => THREE.Vector3,
) {
  // Machine stitching: short stitches with small gaps, pulled a hair into the cloth, at about
  // twice the density callers ask for, so a row reads as sewn thread rather than a dashed line.
  const n = Math.round(count * 2.2)
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0011, 0.0005, 0.0033), material, n)
  const m = new THREE.Matrix4()
  const x = new THREE.Vector3()
  const y = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const p = curve.getPointAt(t)
    const z = curve.getTangentAt(t)
    y.copy(normalAt(p))
    x.crossVectors(y, z).normalize()
    y.crossVectors(z, x).normalize()
    p.addScaledVector(y, -0.00025)
    m.makeBasis(x, y, z).setPosition(p)
    mesh.setMatrixAt(i, m)
  }
  return mesh
}

/**
 * The rolled hood edge: a flattened band swept along the opening, folded over the edge so it
 * reads as a strip of rib knit rather than a round tube. The rib ridges run across it.
 */
function hemBand(curve: THREE.Curve<THREE.Vector3>, count: number, normalAt: (p: THREE.Vector3) => THREE.Vector3) {
  const RADIAL = 16
  const HALF_WIDTH = 0.0088
  const THICK = 0.0036
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const across = new THREE.Vector3()
  for (let i = 0; i <= count; i++) {
    const t = (i % count) / count
    const p = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t)
    const n = normalAt(p)
    across.crossVectors(n, tangent).normalize()
    for (let j = 0; j <= RADIAL; j++) {
      const a = (j / RADIAL) * Math.PI * 2
      // A flat oval, lifted so its inner face lies on the shell; slightly fuller at the fold.
      const w = HALF_WIDTH * Math.cos(a)
      const h = THICK * Math.sin(a) * (1 + 0.25 * Math.cos(a)) + THICK * 0.55
      positions.push(p.x + across.x * w + n.x * h, p.y + across.y * w + n.y * h, p.z + across.z * w + n.z * h)
      uvs.push((i / count) * 1.2, j / RADIAL)
    }
  }
  for (let i = 0; i < count; i++) {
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
 * The hood: a sphere with an oval opening in the front. Vertices just inside the opening are
 * pulled out to its outline, so the cut is a clean curve and the rolled hem can stay slim.
 * Returns the shell, the hem, two rows of stitching and the seam over the crown.
 */
function buildHood(material: THREE.Material, hemMaterial: THREE.Material, seamMaterial: THREE.Material, threadMaterial: THREE.Material, seg: number) {
  const R = 0.178
  const geo = new THREE.SphereGeometry(R, Math.round(64 * seg), Math.round(48 * seg), 0, Math.PI * 2, 0, Math.PI * 0.83)
  // Opening: an ellipse around the forward direction, in (azimuth, elevation) angles.
  const AZ = 0.56
  const EL_TOP = 0.52
  const EL_BOTTOM = 0.82
  const angles = (v: THREE.Vector3) => {
    const az = Math.atan2(v.x, v.z)
    const el = Math.asin(THREE.MathUtils.clamp(v.y / v.length(), -1, 1))
    return { az, el, k: Math.abs(az) > Math.PI / 2 ? 9 : Math.hypot(az / AZ, el / (el >= 0 ? EL_TOP : EL_BOTTOM)) }
  }
  const rawPoint = (az: number, el: number, r = R) => V(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r)
  // Below the ears the cloth stops following the skull and falls away onto the neck and the
  // shoulders: the lower part of the shell flares out and drops, so the hood drapes instead of
  // sitting on the body like a ball.
  const drape = (p: THREE.Vector3) => {
    const el = Math.asin(THREE.MathUtils.clamp(p.y / p.length(), -1, 1))
    const t = THREE.MathUtils.smoothstep(-el, 0.25, 1.04) ** 2
    p.x *= 1 + 0.5 * t
    p.z *= 1 + 0.42 * t
    p.y -= R * 0.3 * t
    return p
  }
  const point = (az: number, el: number, r = R) => drape(rawPoint(az, el, r))
  const pos = geo.attributes.position
  const index = geo.index!
  const inside = new Uint8Array(pos.count)
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) inside[i] = angles(v.fromBufferAttribute(pos, i)).k < 1 ? 1 : 0
  // Drop the triangles wholly inside the opening; snap the inner corners of the rest to the outline.
  const keep: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (!tri.every((j) => inside[j])) keep.push(...tri)
  }
  for (let i = 0; i < pos.count; i++) {
    if (!inside[i]) continue
    const { az, el, k } = angles(v.fromBufferAttribute(pos, i))
    const p = rawPoint(az / k, el / k)
    pos.setXYZ(i, p.x, p.y, p.z)
  }
  for (let i = 0; i < pos.count; i++) {
    drape(v.fromBufferAttribute(pos, i))
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.setIndex(keep)
  geo.computeVertexNormals()
  const shell = new THREE.Mesh(geo, material)

  // Rolled hem: a slim tube right on the outline.
  const outline = (scale: number, r: number) => {
    const ring: THREE.Vector3[] = []
    for (let i = 0; i < 72; i++) {
      const t = (i / 72) * Math.PI * 2
      ring.push(point(Math.sin(t) * AZ * scale, Math.cos(t) * (Math.cos(t) >= 0 ? EL_TOP : EL_BOTTOM) * scale, r))
    }
    return new THREE.CatmullRomCurve3(ring, true)
  }
  const out = (p: THREE.Vector3) => p.clone().normalize()
  const edge = new THREE.Group()
  edge.add(new THREE.Mesh(hemBand(outline(1, R), Math.round(160 * seg), out), hemMaterial))
  // Two rows of tonal stitching: one holding the hem, one a finger's width back.
  edge.add(stitches(outline(1.115, R * 1.0045), Math.round(80 * seg), threadMaterial, out))
  edge.add(stitches(outline(1.19, R * 1.0045), Math.round(84 * seg), threadMaterial, out))

  // Seam over the crown, front to the back of the neck, with a row of stitches either side.
  const crown = (dx: number, r: number) => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 40; i++) {
      const el = EL_TOP + 0.06 + (i / 40) * (Math.PI + 0.7 - EL_TOP - 0.06)
      pts.push(drape(V(dx, Math.sin(el), Math.cos(el)).normalize().multiplyScalar(r)))
    }
    return new THREE.CatmullRomCurve3(pts)
  }
  edge.add(new THREE.Mesh(new THREE.TubeGeometry(crown(0, R * 1.001), Math.round(80 * seg), 0.0024, 6, false), seamMaterial))
  for (const dx of [-0.026, 0.026]) edge.add(stitches(crown(dx, R * 1.004), Math.round(88 * seg), threadMaterial, out))
  return { shell, edge, R, AZ, EL_TOP, EL_BOTTOM, point }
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
}

export function buildFigure(codeTexture: THREE.Texture, lite: boolean): Rig {
  const seg = lite ? 0.7 : 1
  const fabricBump = fabricNoise()
  const brushed = brushedNoise()
  const ribBump = ribNoise()
  const knit = knitNormal()
  knit.repeat.set(26, 26)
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
  const hoodFabric = cloth({ color: 0x121214, roughness: 0.96, normalMap: knit, normalScale: knitScale })
  const lining = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 1, normalMap: knit, normalScale: knitScale, envMapIntensity: 0.4, side: THREE.BackSide })
  // Rib knit (hood edge, collar, cuffs, hem): matte, no sheen, deep ridges.
  const rib = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 1, bumpMap: ribBump, bumpScale: 2.2, envMapIntensity: 0.45 })
  const seam = new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 1, envMapIntensity: 0.4 })
  // Tonal thread: a shade off the cloth, so stitching reads up close without drawing a line.
  const thread = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 1, envMapIntensity: 0.3 })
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
  // The shadow inside the pocket mouth, where the hand goes in.
  const shadow = new THREE.MeshBasicMaterial({ color: 0x010102 })

  const root = new THREE.Group()
  const torso = new THREE.Group()
  root.add(torso)

  // ── Hoodie body ────────────────────────────────────────────────────────────────────────
  // The body is one lathed shell: hem, waist, chest, then the slope of the shoulders into the
  // neck. Its cross-section is an ellipse (wider than deep). Proportions are an athletic adult's
  // who trains: broad shoulders and a full chest over a trim waist (a gentle V-taper), and
  // shoulders that carry out from a thicker neck before they round down into the arms.
  const BODY_X = 1
  const BODY_Z = 0.7
  const keyProfile: [number, number][] = [
    [0.2, 0.78], [0.197, 0.84], [0.188, 0.95], [0.193, 1.05], [0.214, 1.15], [0.233, 1.23],
    [0.243, 1.29], [0.245, 1.335], [0.234, 1.37], [0.208, 1.398], [0.17, 1.421], [0.127, 1.44],
    [0.097, 1.452], [0.085, 1.458],
  ]
  // Resample the outline smoothly into many rows, so the folds below have vertices to move.
  const profile: [number, number][] = new THREE.SplineCurve(keyProfile.map(([r, y]) => new THREE.Vector2(r, y)))
    .getSpacedPoints(Math.round(84 * seg))
    .map((p) => [p.x, p.y])
  /**
   * How far the cloth stands out from the smooth shell at angle phi (0 is the front) and height
   * y: bunching above the hem, drapes falling from under the hood, diagonal pulls from the
   * armpits toward the laptop, and creases at the sides under the arms.
   */
  const foldAt = (phi: number, y: number) => {
    const g = (c: number, w: number) => Math.exp(-(((y - c) / w) ** 2))
    const front = Math.max(0, Math.cos(phi))
    const side = Math.exp(-(((Math.abs(phi) - 1.35) / 0.3) ** 2))
    const bunch = g(0.9, 0.07) * Math.sin(phi * 11 + Math.sin(phi * 3) * 1.4)
    const drape = g(1.14, 0.16) * Math.sin(phi * 6 + 0.6) * front
    // Under the hood the weight of the hood pulls soft vertical folds down the upper chest.
    const neck = g(1.36, 0.06) * Math.sin(phi * 9 + 0.4) * front ** 2
    // The arms bend forward, so the cloth pulls in shallow diagonals from each armpit.
    const pull = g(1.2, 0.09) * Math.sin(Math.abs(phi) * 7 - (y - 1.2) * 38) * front * Math.min(1, Math.abs(phi) * 2.5)
    const pit = g(1.2, 0.05) * Math.sin(y * 150 + Math.abs(phi) * 4) * side
    // Pressed flat where the MacBook is held against the chest, so the folds never poke through it.
    const rest = 1 - 0.85 * front * g(1.12, 0.1) * Math.exp(-(((phi - 0.42) / 0.75) ** 2))
    // A fuller chest pushes the front of the cloth out, and the fleece pulls flatter across it.
    const chest = g(1.27, 0.08) * front ** 1.6
    const taut = 1 - 0.45 * g(1.27, 0.07) * front
    return (0.0065 * bunch + 0.0052 * drape * taut + 0.005 * neck + 0.0052 * pull * taut + 0.006 * pit) * rest + 0.011 * chest
  }
  const radiusAt = (y: number) => {
    for (let i = 1; i < profile.length; i++) {
      const [r1, y1] = profile[i]
      const [r0, y0] = profile[i - 1]
      if (y <= y1) return THREE.MathUtils.lerp(r0, r1, THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1))
    }
    return profile[profile.length - 1][0]
  }
  /** A point on the body's surface at height y, x across, lifted off it by `lift`. */
  const onBody = (x: number, y: number, lift = 0.003) => {
    const r = radiusAt(y)
    const a = r * BODY_X
    const b = r * BODY_Z
    const u = THREE.MathUtils.clamp(x / a, -1, 1)
    const z = b * Math.sqrt(1 - u * u)
    const n = V(x / (a * a), 0, z / (b * b)).normalize()
    // Follow the folds, so seams, stitches and prints sit on the cloth rather than float.
    const k = 1 + foldAt(Math.atan2(x / BODY_X, z / BODY_Z), y) / r
    return V(x * k, y, z * k).addScaledVector(n, lift)
  }
  const bodyNormal = (p: THREE.Vector3) => {
    const r = radiusAt(p.y)
    return V(p.x / (r * BODY_X) ** 2, 0, Math.max(0, p.z) / (r * BODY_Z) ** 2).normalize()
  }
  const bodyGeo = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    Math.round(112 * seg),
    Math.PI, // seam at the back
  )
  {
    // Soft folds: ripples where the fleece bunches above the hem, and long drapes down the front.
    const pos = bodyGeo.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const r = Math.hypot(v.x, v.z)
      if (r < 1e-4) continue
      const d = foldAt(Math.atan2(v.x, v.z), v.y)
      pos.setXYZ(i, v.x * (1 + d / r), v.y, v.z * (1 + d / r))
    }
    bodyGeo.computeVertexNormals()
  }
  const body = new THREE.Mesh(bodyGeo, fabric)
  body.scale.set(BODY_X, 1, BODY_Z)
  torso.add(body)

  // Raglan seams from the collar to each underarm, with a row of stitching beside them.
  for (const s of [-1, 1]) {
    const line = (lift: number, shift: number) =>
      new THREE.CatmullRomCurve3(
        [[0.092, 1.452], [0.146, 1.428], [0.196, 1.398], [0.226, 1.34], [0.236, 1.25]].map(([x, y]) => onBody(s * (x + shift), y, lift)),
      )
    torso.add(new THREE.Mesh(new THREE.TubeGeometry(line(0.0015, 0), 40, 0.0022, 6, false), seam))
    torso.add(stitches(line(0.0028, 0.007), Math.round(38 * seg), thread, bodyNormal))
  }

  // Neckband where the hood is sewn on: a slim ribbed band, lower at the front.
  const neck = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 10, Math.round(56 * seg)), rib)
  neck.rotation.x = Math.PI / 2 + 0.32
  neck.scale.set(1.08, 1, 0.82)
  neck.position.set(0, 1.447, 0.018)
  torso.add(neck)

  // Ribbed hem.
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.204, 0.203, 0.064, Math.round(56 * seg), 1, true), rib)
  hem.scale.set(BODY_X, 1, BODY_Z)
  hem.position.set(0, 0.802, 0)
  torso.add(hem)
  ribBump.repeat.set(36, 1)

  // Kangaroo pocket: a front panel, narrower at the top, with stitched edges. The right hand is
  // in it: the cloth bulges over the knuckles and the right opening gapes around the wrist.
  const POCKET_HAND = V(-0.04, 0.918, 0)
  const POCKET_MOUTH_Z = onBody(-0.074, 0.93, 0).z - 0.006
  {
    const y0 = 0.86
    const h = 0.14
    const span = 1.05
    const geo = new THREE.CylinderGeometry(0.236, 0.236, h, 32, 8, true, -span / 2, span)
    const pos = geo.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const t = (v.y + h / 2) / h
      const raw = Math.atan2(v.x, v.z)
      const phi = raw * THREE.MathUtils.lerp(1, 0.62, t)
      const y = y0 + v.y + h / 2
      const base = radiusAt(y)
      const x = Math.sin(phi) * base * BODY_X
      const bulge = 0.026 * Math.exp(-(((x - POCKET_HAND.x) / 0.045) ** 2) - (((y - POCKET_HAND.y) / 0.04) ** 2))
      // The right edge (raw at -span/2) lifts off the body round the wrist.
      const gape = 0.02 * Math.exp(-(((raw + span / 2) / 0.12) ** 2)) * Math.exp(-(((y - 0.93) / 0.045) ** 2))
      const r = base + 0.004 + bulge + gape
      pos.setXYZ(i, Math.sin(phi) * r, v.y, Math.cos(phi) * r)
    }
    geo.computeVertexNormals()
    const pocket = new THREE.Mesh(geo, fabric)
    pocket.scale.set(BODY_X, 1, BODY_Z)
    pocket.position.y = y0 + h / 2
    torso.add(pocket)
    // Outline: top, the two slanted hand openings, bottom.
    const corner = (side: number, top: boolean) => {
      const phi = (side * span) / 2 * (top ? 0.62 : 1)
      const y = top ? y0 + h - 0.006 : y0 + 0.006
      return onBody(Math.sin(phi) * (radiusAt(y) * BODY_X), y, 0.006)
    }
    for (const [a, b] of [[corner(-1, true), corner(1, true)], [corner(-1, false), corner(1, false)], [corner(-1, false), corner(-1, true)], [corner(1, false), corner(1, true)]]) {
      const mid = onBody((a.x + b.x) / 2, (a.y + b.y) / 2, 0.006)
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      torso.add(stitches(curve, Math.max(8, Math.round(curve.getLength() / 0.008)), thread, bodyNormal))
    }
    // The dark of the pocket's inside, seen past the wrist in the right opening.
    const mouth = new THREE.CatmullRomCurve3([0.89, 0.91, 0.93, 0.95, 0.97].map((y) => {
      const t = (y - y0) / h
      const phi = (-span / 2) * THREE.MathUtils.lerp(1, 0.62, t)
      return onBody(Math.sin(phi) * radiusAt(y) * BODY_X + 0.004, y, 0.002)
    }))
    torso.add(new THREE.Mesh(new THREE.TubeGeometry(mouth, 16, 0.0045, 6, false), shadow))
  }

  // BLUORNG wordmark on the left chest, wrapped onto the curve of the body.
  {
    const w = 0.096
    const h = w * (96 / 512)
    const cx = 0.1
    const cy = 1.3
    const geo = new THREE.PlaneGeometry(w, h, 32, 4)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const at = onBody(cx + pos.getX(i), cy + pos.getY(i), 0.0011)
      pos.setXYZ(i, at.x, at.y, at.z)
    }
    geo.computeVertexNormals()
    torso.add(new THREE.Mesh(geo, chestPrint))
  }

  // ── The MacBook's place: shut, held flat against the chest by the left arm ─────────────
  // Laptop space: x across, y up out of the lid (the Apple logo side), z from the hinge (0) to
  // the front edge (MB_D). Stood on end with the hinge up and the logo toward the viewer, tipped
  // so the end over the left elbow sits a little higher, and leaned with the chest.
  const MB_TILT = 0.1
  const MB_LEAN = 0.08
  const laptopQ = new THREE.Quaternion()
    .setFromAxisAngle(V(1, 0, 0), MB_LEAN)
    .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), MB_TILT))
    .multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2))
  const MB_CENTRE = V(0.118, 1.118, 0)
  const laptopO = new THREE.Vector3()
  /** A point given in laptop space, in torso space. */
  const lp = (x: number, y: number, z: number) => V(x, y, z).applyQuaternion(laptopQ).add(laptopO)
  {
    // Centre it, then push it out along z until the whole back of the base clears the cloth.
    laptopO.copy(MB_CENTRE).sub(V(0, -MB_T / 2, MB_D / 2).applyQuaternion(laptopQ))
    laptopO.z = 0
    let push = 0
    for (let i = 0; i <= 8; i++) {
      for (let j = 0; j <= 6; j++) {
        const p = lp(-MB_W / 2 + (MB_W * i) / 8, -MB_T - 0.0012, (MB_D * j) / 6)
        const r = radiusAt(p.y)
        if (Math.abs(p.x) >= r * BODY_X) continue
        push = Math.max(push, onBody(p.x, p.y, 0.006).z - p.z)
      }
    }
    laptopO.z = push
  }
  /** Height of the lid's outer face above the base's top, in laptop space. */
  const LID_FACE = 0.0015 + LID_T

  // ── Arms: the left holds the MacBook to the chest, the right is in the pocket ───────────
  // Sleeves over trained arms: a rounded shoulder cap (deltoid), a fuller upper arm where the
  // biceps fills the sleeve, a forearm thicker below the elbow that tapers to the wrist, and a
  // snug cuff. Both upper arms hang close to the sides.
  const UPPER = 0.06
  const FORE = 0.052
  const CUFF = 0.041
  const crease = (at: THREE.Vector3, axis: THREE.Vector3, radius: number, tilt: number, arc = 1.25) => {
    const fold = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.0036, 8, 28, Math.PI * arc), fabric)
    fold.position.copy(at)
    fold.quaternion.setFromUnitVectors(V(0, 0, 1), axis)
    fold.rotateZ(tilt)
    torso.add(fold)
  }
  const sleeve = (s: number, shoulder: THREE.Vector3, elbow: THREE.Vector3, wrist: THREE.Vector3, bunch: [number, number][]) => {
    torso.add(limb(shoulder, shoulder.clone().lerp(elbow, 0.08), UPPER * 1.06, fabric))
    torso.add(rod(shoulder, elbow, UPPER * 0.88, UPPER, fabric, 24))
    torso.add(limb(elbow, elbow.clone().lerp(wrist, 0.02), UPPER * 0.9, fabric))
    // Deltoid: the shoulder cap rounds out over the top and outside of the arm.
    const delt = new THREE.Mesh(new THREE.SphereGeometry(UPPER, 24, 16), fabric)
    delt.position.copy(shoulder.clone().lerp(elbow, 0.12)).add(V(s * 0.004, 0, 0))
    delt.scale.set(1, 1.3, 1)
    torso.add(delt)
    const up = elbow.clone().sub(shoulder).normalize()
    const dir = wrist.clone().sub(elbow).normalize()
    // Biceps and triceps: the sleeve swells a little through the middle of the upper arm.
    const belly = new THREE.Mesh(new THREE.SphereGeometry(UPPER * 0.98, 24, 16), fabric)
    belly.position.copy(shoulder.clone().lerp(elbow, 0.52)).add(V(0, 0, 0.003))
    belly.quaternion.setFromUnitVectors(UP, up)
    belly.scale.set(1, 2.3, 1)
    torso.add(belly)
    // Forearm: fuller below the elbow, slimmer toward the wrist.
    torso.add(rod(elbow, wrist, FORE * 0.84, UPPER * 0.88, fabric, 24))
    const fore = new THREE.Mesh(new THREE.SphereGeometry(FORE * 0.98, 22, 14), fabric)
    fore.position.copy(elbow.clone().lerp(wrist, 0.24))
    fore.quaternion.setFromUnitVectors(UP, dir)
    fore.scale.set(1, 2.1, 1)
    torso.add(fore)
    // Creases: the inside of the bent elbow, and the sleeve bunched above the cuff.
    crease(elbow.clone().addScaledVector(up, -0.035), up, UPPER * 0.91, s * 0.5)
    crease(elbow.clone().addScaledVector(dir, 0.03), dir, UPPER * 0.87, s * 0.3 + 0.4)
    crease(elbow.clone().addScaledVector(dir, 0.055), dir, UPPER * 0.86, s * 1.9 + 0.4, 0.9)
    for (const [t, tilt] of bunch) {
      const at = elbow.clone().lerp(wrist, t)
      crease(at, dir, THREE.MathUtils.lerp(UPPER * 0.88, FORE * 0.84, t) + 0.0005, s * tilt)
    }
    // Ribbed cuff, snug at the wrist.
    torso.add(rod(wrist.clone().addScaledVector(dir, -0.045), wrist.clone().addScaledVector(dir, 0.004), CUFF * 1.02, CUFF * 1.08, rib, 28))
    return { up, dir }
  }

  // Left arm (the figure's left is +x). The forearm crosses in front of the lower part of the
  // MacBook and the hand lies flat on the lid, fingers toward the other shoulder, pressing it in.
  {
    const s = 1
    const shoulder = V(0.236, 1.318, -0.006)
    const elbow = V(0.272, 1.07, 0.085)
    const across = V(-1, 0, 0).applyQuaternion(laptopQ) // along the bottom edge, toward the right
    // The wrist rests on the lid's lower edge, the forearm's width standing off the lid face.
    const edgeLine = lp(0, LID_FACE + FORE * 0.78, MB_D - 0.024)
    // Slide along the edge until the forearm has its length.
    const FORE_LEN = 0.262
    let wrist = edgeLine.clone()
    for (let k = 0; k < 40; k++) {
      const d = wrist.distanceTo(elbow)
      wrist = wrist.addScaledVector(across, (FORE_LEN - d) * 0.9)
    }
    sleeve(s, shoulder, elbow, wrist, [[0.52, 1.2], [0.64, 2.6], [0.76, 0.3]])
    // BLUORNG running down the outside of the left sleeve, turned toward the viewer.
    {
      const axis = elbow.clone().sub(shoulder).normalize()
      const centre = shoulder.clone().lerp(elbow, 0.5)
      const out = V(1, 0, 1.1).normalize()
      out.addScaledVector(axis, -out.dot(axis)).normalize()
      const sleeveR = UPPER * 0.98 + 0.0028
      const geo = new THREE.PlaneGeometry(0.068, 0.068 * (80 / 512), 12, 1)
      const pos = geo.attributes.position
      const side = out.clone().cross(axis).normalize()
      for (let i = 0; i < pos.count; i++) {
        // Letters run top to bottom along the arm; each column wraps round the sleeve's radius.
        const along = pos.getX(i)
        const angle = pos.getY(i) / sleeveR
        const p = centre.clone().addScaledVector(axis, along)
        p.addScaledVector(out, Math.cos(angle) * sleeveR).addScaledVector(side, Math.sin(angle) * sleeveR)
        pos.setXYZ(i, p.x, p.y, p.z)
      }
      geo.computeVertexNormals()
      torso.add(new THREE.Mesh(geo, sleevePrint))
    }
    // Gloved hand, built in laptop space (u across, y out of the lid, v down from the hinge). The
    // back of the hand lies on the lid past the wrist; four tapered fingers run to the MacBook's
    // far end, curl round it and tuck in behind; the thumb grows out of the palm and lies on the
    // lid, pressing it in. Each part is one smooth swept shape, so the hand stays a handful of
    // meshes.
    const invQ = laptopQ.clone().invert()
    const toLocal = (p: THREE.Vector3) => p.clone().sub(laptopO).applyQuaternion(invQ)
    const hand = new THREE.Group()
    hand.position.copy(laptopO)
    hand.quaternion.copy(laptopQ)
    torso.add(hand)
    const L = (u: number, lift: number, v: number) => V(u, LID_FACE + lift, v)
    const wl = toLocal(wrist)
    const armDir = wl.clone().sub(toLocal(elbow)).normalize()
    const wristDir = wrist.clone().sub(elbow).normalize()
    const endU = -MB_W / 2
    const handV = Math.min(wl.z - 0.02, MB_D - 0.046)
    const knuckleU = endU + 0.03
    const vAxis = V(0, 0, 1)
    const smooth = (table: [number, number, number][], s: number): [number, number] => {
      if (s <= table[0][0]) return [table[0][1], table[0][2]]
      for (let i = 1; i < table.length; i++) {
        const [s1, w1, h1] = table[i]
        if (s <= s1) {
          const [s0, w0, h0] = table[i - 1]
          const k = THREE.MathUtils.smoothstep(s, s0, s1)
          return [THREE.MathUtils.lerp(w0, w1, k), THREE.MathUtils.lerp(h0, h1, k)]
        }
      }
      const last = table[table.length - 1]
      return [last[1], last[2]]
    }

    // Wrist and back of the hand: round at the wrist, then broad and flatter across the back.
    const handPts = [
      wl.clone().addScaledVector(armDir, -0.03),
      wl.clone(),
      wl.clone().addScaledVector(armDir, 0.022).setY(LID_FACE + THREE.MathUtils.lerp(wl.y - LID_FACE, 0.016, 0.45)),
      L(THREE.MathUtils.lerp(wl.x, knuckleU, 0.6), 0.016, THREE.MathUtils.lerp(wl.z, handV, 0.75)),
      L(knuckleU + 0.003, 0.0152, handV),
    ]
    const handCurve = new THREE.CatmullRomCurve3(handPts, false, 'centripetal')
    const handLen = handCurve.getLength()
    // The ribbed cuff gathers in to the wrist; the glove is slim from there on.
    torso.add(rod(wrist.clone().addScaledVector(wristDir, 0.002), wrist.clone().addScaledVector(wristDir, 0.011), CUFF * 0.7, CUFF * 1.0, rib, 28))
    const handSize: [number, number, number][] = [
      [0, 0.03, 0.026],
      [0.03, 0.026, 0.019],
      [0.042, 0.0245, 0.0172],
      [0.064, 0.0243, 0.0165],
      [0.09, 0.038, 0.0138],
      [Math.max(handLen, 0.1), 0.042, 0.012],
    ]
    hand.add(sweep(handPts, (t) => smooth(handSize, t * handLen), vAxis, glove, 28, 18))

    // Fingers: index nearest the thumb (toward the hinge). Each runs over the lid to the end,
    // round the corner, down the end and round behind, as far as its length takes it. Joints
    // swell a little; the four fan slightly closer together toward the tips.
    const lidMid = (LID_FACE - MB_T) / 2
    for (let f = 0; f < 4; f++) {
      const r = [0.0092, 0.0097, 0.0092, 0.0081][f]
      const len = [0.086, 0.095, 0.09, 0.073][f]
      const back = [0.002, 0, 0.002, 0.008][f]
      const R = r + 0.0007
      const path = [
        L(knuckleU + 0.02 + back, 0.0155, 0),
        L(knuckleU + back, 0.0165, 0),
        L(endU + 0.011, R + 0.0018, 0),
      ]
      for (const deg of [90, 120, 150, 180]) {
        const a = THREE.MathUtils.degToRad(deg)
        path.push(V(endU + R * Math.cos(a), LID_FACE + R * Math.sin(a), 0))
      }
      path.push(V(endU - R, lidMid, 0))
      for (const deg of [180, 210, 240, 270]) {
        const a = THREE.MathUtils.degToRad(deg)
        path.push(V(endU + R * Math.cos(a), -MB_T + R * Math.sin(a), 0))
      }
      path.push(V(endU + 0.03, -MB_T - R, 0), V(endU + 0.06, -MB_T - R, 0))
      // Walk the path densely and stop where the finger ends.
      const dense = new THREE.CatmullRomCurve3(path, false, 'centripetal').getSpacedPoints(160)
      const pts: THREE.Vector3[] = []
      let walked = 0
      for (let i = 0; i < dense.length; i++) {
        if (i > 0) walked += dense[i].distanceTo(dense[i - 1])
        // Arc length from the knuckle (the path starts 2 cm back, inside the hand).
        const fromKnuckle = walked - 0.02
        if (fromKnuckle > len) break
        const spread = (f - 1.5) * 0.0205 * (1 - 0.12 * Math.max(0, fromKnuckle) / len)
        pts.push(dense[i].clone().setZ(handV + spread))
      }
      const total = len + 0.02
      const size = (t: number): [number, number] => {
        const k = Math.max(0, (t * total - 0.02) / len)
        const bump = (at: number) => Math.exp(-(((k - at) / 0.07) ** 2))
        const rr = r * THREE.MathUtils.lerp(1, 0.74, k) * (1 + 0.09 * bump(0.42) + 0.06 * bump(0.7))
        return [rr, rr * 0.9]
      }
      hand.add(sweep(pts, size, vAxis, glove, 26, 12))
    }

    // Thumb: from the ball of the thumb on the palm's hinge side, angled up the lid toward the
    // end, its pad resting on the lid.
    {
      const rootU = THREE.MathUtils.lerp(wl.x, knuckleU, 0.34)
      const rootV = THREE.MathUtils.lerp(wl.z, handV, 0.6) - 0.03
      const d0 = V(-0.66, 0, -0.75)
      const d1 = V(-0.9, 0, -0.44)
      const at = (k: number, lift: number) => {
        const d = d0.clone().lerp(d1, k).normalize()
        return L(rootU + d.x * 0.055 * k, lift, rootV + d.z * 0.055 * k)
      }
      const thumbPts = [at(-0.15, 0.014), at(0, 0.0155), at(0.35, 0.0145), at(0.68, 0.0118), at(1, 0.0098)]
      const thumbSide = V(0.75, 0, -0.66)
      const thumbSize = (t: number): [number, number] => {
        const w = THREE.MathUtils.lerp(0.0132, 0.0094, t) * (1 + 0.05 * Math.exp(-(((t - 0.62) / 0.1) ** 2)))
        return [w, w * 0.86]
      }
      hand.add(sweep(thumbPts, thumbSize, thumbSide, glove, 20, 12))
    }

    // A plain black watch, snug on the wrist just past the cuff, its face toward the viewer.
    {
      const s = 0.052
      const [w, h] = smooth(handSize, s)
      const c = handCurve.getPointAt(s / handLen)
      const along = handCurve.getTangentAt(s / handLen)
      const out = V(0, 1, 0).addScaledVector(along, -along.y).normalize()
      const side = along.clone().cross(out).normalize()
      const ring: THREE.Vector3[] = []
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2
        ring.push(c.clone().addScaledVector(side, Math.cos(a) * (w + 0.0019)).addScaledVector(out, Math.sin(a) * (h + 0.0019)))
      }
      hand.add(sweep(ring, () => [0.0045, 0.0017], along, watchBand, 33, 6, false))
      // Twelve o'clock points up the lid, so the time reads upright from the front.
      const twelve = side.z < 0 ? side : side.clone().negate()
      const three = twelve.clone().cross(out)
      const watch = new THREE.Mesh(new RoundedBoxGeometry(0.029, 0.034, 0.008, 3, 0.0035), watchCase)
      watch.position.copy(c).addScaledVector(out, h + 0.0045)
      watch.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(three, twelve, out))
      hand.add(watch)
      const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.023, 0.028), watchFace)
      dial.position.copy(watch.position).addScaledVector(out, 0.0041)
      dial.quaternion.copy(watch.quaternion)
      hand.add(dial)
    }
  }

  // Right arm: elbow out a little, forearm down and in, the hand pushed into the kangaroo
  // pocket through its slanted opening. The cuff disappears into the pocket.
  {
    const s = -1
    const shoulder = V(-0.236, 1.318, -0.006)
    const elbow = V(-0.302, 1.07, 0.05)
    const wrist = V(-0.074, 0.93, POCKET_MOUTH_Z)
    sleeve(s, shoulder, elbow, wrist, [[0.5, 1.4], [0.63, 2.4], [0.74, 0.6], [0.84, 2.0]])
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
  const hood = buildHood(hoodFabric, rib, seam, thread, seg)
  hoodFrame.add(hood.shell, hood.edge)
  // Lining: the same shell, seen from inside.
  hoodFrame.add(new THREE.Mesh(hood.shell.geometry, lining))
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
  // lies on the chest, drifting a little back in toward the middle as it goes, and ends in a
  // matte metal aglet. They hang from pivots so they can sway; the scene keeps the pivots
  // hanging straight down as the head turns.
  const strings: THREE.Group[] = []
  hoodFrame.updateMatrix()
  // The cords hang in the head's (scaled) space, so their sizes are given in body units and
  // divided back out here.
  const inv = 1 / HEAD_K
  const CORD_HALF_W = 0.0052
  const CORD_HALF_T = 0.0016
  const AGLET = 0.019
  for (const s of [-1, 1]) {
    const eye = hood.point(s * 0.2, -0.79, hood.R * 1.004).applyMatrix4(hoodFrame.matrix)
    const pivot = new THREE.Group()
    pivot.position.copy(eye)
    head.add(pivot)
    // Eyelet: a flat ring pressed into the cloth with a dark hole, facing out of the hood.
    const facing = V(0, -0.35, 1).normalize()
    const eyelet = new THREE.Group()
    eyelet.scale.setScalar(inv)
    eyelet.quaternion.setFromUnitVectors(V(0, 0, 1), facing)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0064, 0.0017, 10, 28), gunmetal)
    ring.scale.z = 0.55
    eyelet.add(ring)
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0049, 20), voidMat)
    hole.position.z = -0.0004
    eyelet.add(hole)
    pivot.add(eyelet)
    // Walk down from the eyelet in torso space (the head is at rest while this is built). The two
    // cords are a few millimetres apart in length, as real ones always are.
    const LENGTH = s < 0 ? 0.192 : 0.187
    const CLEAR = CORD_HALF_T + 0.0022
    const pts: THREE.Vector3[] = []
    const top = eye.clone().multiplyScalar(HEAD_K).add(head.position)
    const cur = top.clone()
    cur.z += 0.002
    pts.push(cur.clone())
    let walked = 0
    while (walked < LENGTH) {
      const k = walked / LENGTH
      // Out of the eyelet it curls outward, then drifts gently back in and settles vertical.
      const drift = 0.0062 * Math.sin(Math.min(1, k / 0.22) * Math.PI * 0.5) - 0.0052 * k * k
      const next = cur.clone()
      next.x = top.x + s * drift
      next.y -= 0.0035
      next.z = Math.max(cur.z - 0.0008, onBody(next.x, next.y, CLEAR).z)
      walked += next.distanceTo(cur)
      cur.copy(next)
      pts.push(cur.clone())
    }
    const local = pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1).map((q) => q.sub(head.position).multiplyScalar(inv).sub(eye))
    const cord = new THREE.CatmullRomCurve3(local, false, 'centripetal')
    pivot.add(new THREE.Mesh(flatCord(cord, Math.round(80 * seg), CORD_HALF_W * inv, CORD_HALF_T * inv, V(0, 0.15, 1).normalize(), s * 0.35), string))
    // Aglet: a flat, round-ended metal tip crimped over the cord's end, a touch wider than it.
    const end = cord.getPoint(1)
    const along = cord.getTangent(1)
    const aglet = new THREE.Mesh(new RoundedBoxGeometry(CORD_HALF_W * 2.15 * inv, AGLET * inv, CORD_HALF_T * 2.6 * inv, 3, CORD_HALF_T * 1.2 * inv), gunmetal)
    const faceOut = V(0, 0.15, 1).normalize()
    faceOut.addScaledVector(along, -faceOut.dot(along)).normalize()
    aglet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along.clone().cross(faceOut).normalize(), along, faceOut))
    aglet.position.copy(end).addScaledVector(along, (AGLET * 0.5 - 0.003) * inv)
    pivot.add(aglet)
    strings.push(pivot)
  }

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
