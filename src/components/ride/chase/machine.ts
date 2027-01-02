import * as THREE from 'three'
import { FRONT_RIM, HONDA, NEVER_GIVE_UP, REAR_RIM } from '../../sections/street/bikeWriting'
import { SANS } from '../pen'
import type { Baked } from './bake'
import { BONES, hard } from './hard'
import type { Solids } from './solids'
import { stuffAt } from './stuff'
import { headingAt, place } from './way'

/** The bike and me on it: how the wheels turn, how I lean, tuck in, sit up to brake and put a foot down. */

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// The joints, where the sculptor put them. Forward is -z.
const WAIST = v3(0, 0.93, -0.25)
const NECK = v3(0, 1.25, -0.72)
const HIP = v3(0.085, 0.865, -0.26), KNEE = v3(0.2, 0.74, -0.69), ANKLE = v3(0.19, 0.4, -0.37)
const SHOULDER = v3(0.19, 1.2, -0.66), ELBOW = v3(0.345, 0.985, -0.76), WRIST = v3(0.3, 0.93, -0.955)
/** The middle of his fist as it was sculpted, and the middle of the grip. */
const FIST = v3(0.298, 0.912, -1.0), HOLD = v3(0.276, 0.9595, -0.9735)
const REAR = v3(0, 0.298, 0), FRONT = v3(0, 0.298, -1.367)
const CROWN = v3(0, 0.86, -1.1)
/** The bars turn about the line of the fork. */
const STEER = v3(0, 0.86 - 0.298, 1.367 - 1.1).normalize()

const other = (p: THREE.Vector3) => v3(-p.x, p.y, p.z)

export interface Pose {
  s: number
  side: number
  /** Turned away from the road's own direction. */
  yaw: number
  lean: number
  /** Nose up is plus. */
  pitch: number
  steer: number
  /** How far each wheel has rolled, in metres. */
  rear: number
  front: number
  /** 0 sits up, 1 lies on the tank. */
  tuck: number
  /** -1 to 1: hangs off to the left or right. */
  hang: number
  /** 0 on the peg, 1 left foot on the road. */
  foot: number
  brake: number
  lift: number
  time: number
  speed: number
}

/** Something turned on a lathe: pairs of side and radius. */
function lathe(pairs: [number, number][], stuff: string, closed = false) {
  const g = new THREE.LatheGeometry(pairs.map(([x, r]) => new THREE.Vector2(r, x)), 48)
  g.rotateZ(-Math.PI / 2)
  const n = g.attributes.position.count
  const look = new Uint8Array(n * 2)
  for (let i = 0; i < n; i++) look.set([stuff === 'satin' ? 110 : closed ? 200 : 235, stuffAt(stuff)], i * 2)
  g.setAttribute('look', new THREE.BufferAttribute(look, 2))
  g.deleteAttribute('uv')
  return g
}
function merge(parts: THREE.BufferGeometry[]) {
  const all = { position: [] as number[], normal: [] as number[], look: [] as number[] }, idx: number[] = []
  for (const g of parts) {
    const base = all.position.length / 3
    for (const k of ['position', 'normal', 'look'] as const) for (const v of g.attributes[k].array) all[k].push(v)
    for (const i of g.index!.array) idx.push(base + i)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(all.position, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(all.normal, 3))
  g.setAttribute('look', new THREE.BufferAttribute(new Uint8Array(all.look), 2))
  g.setIndex(idx)
  return g
}
/** A tyre, the rim in it, five broad spokes, and the disc it is braked by. */
function wheel(half: number, rear: boolean) {
  const R = 0.298, BEAD = 0.2325
  const tyre: [number, number][] = []
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26 - 0.5) * 2 * 2.25
    tyre.push([Math.sin(a) * half, R - 0.0405 + Math.cos(a) * 0.0405])
  }
  const lip = half * 0.8
  const parts: THREE.BufferGeometry[] = [
    lathe(tyre, 'rubber'),
    lathe([[-lip, BEAD + 0.003], [-lip - 0.004, BEAD], [-lip - 0.002, BEAD - 0.008], [-lip + 0.012, BEAD - 0.016], [-half * 0.42, 0.192], [-half * 0.3, 0.186], [half * 0.3, 0.186], [half * 0.42, 0.192], [lip - 0.012, BEAD - 0.016], [lip + 0.002, BEAD - 0.008], [lip + 0.004, BEAD], [lip, BEAD + 0.003]].reverse() as [number, number][], 'satin'),
    lathe([[-0.05, 0], [-0.05, 0.03], [-0.03, 0.046], [0.03, 0.046], [0.05, 0.03], [0.05, 0]], 'satin', true),
  ]
  const disc = (x: number, r0: number, r1: number, stuff: string, thick = 0.0045) => lathe([[x - thick / 2, r0], [x - thick / 2, r1], [x + thick / 2, r1], [x + thick / 2, r0], [x - thick / 2, r0]], stuff)
  const bar = (r0: number, r1: number, w0: number, w1: number, deep: number, at: number, x: number, stuff: string, lean = 0) => {
    const box = new THREE.BoxGeometry(deep, r1 - r0, 1, 1, 1, 1)
    const p = box.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + (r0 + r1) / 2
      p.setXYZ(i, p.getX(i) + x, y, p.getZ(i) * (p.getY(i) > 0 ? w1 : w0) + (y - r0) * lean)
    }
    box.applyMatrix4(new THREE.Matrix4().makeRotationX(at))
    box.computeVertexNormals()
    const n = p.count, look = new Uint8Array(n * 2)
    for (let i = 0; i < n; i++) look.set([150, stuffAt(stuff)], i * 2)
    box.setAttribute('look', new THREE.BufferAttribute(look, 2))
    box.deleteAttribute('uv')
    parts.push(box)
  }
  const stud = (r: number, at: number, x: number, big: number) => {
    const g = lathe([[0.0045, 0], [0.0045, big * 0.45], [0.0028, big * 0.5], [0.0045, big * 0.8], [0.003, big], [-0.0045, big]].reverse() as [number, number][], 'alloy', true)
    g.applyMatrix4(new THREE.Matrix4().makeTranslation(x, Math.cos(at) * r, Math.sin(at) * r))
    parts.push(g)
  }
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    bar(0.03, 0.212, 0.046, 0.03, half * 0.5, a, 0, 'satin')
    // a rib down the middle of each
    for (const d of [-1, 1]) bar(0.04, 0.19, 0.014, 0.01, 0.006, a, d * half * 0.27, 'matte')
  }
  // The brakes are on the right; the chain is on the left.
  if (rear) {
    parts.push(disc(0.072, 0.078, 0.11, 'steel'), disc(0.0725, 0.03, 0.06, 'gunmetal'), disc(-0.085, 0.05, 0.098, 'iron', 0.006))
    for (let k = 0; k < 5; k++) bar(0.05, 0.085, 0.014, 0.012, 0.004, k * 1.2566 + 0.4, 0.072, 'gunmetal')
  } else {
    parts.push(disc(0.066, 0.114, 0.148, 'steel'), disc(0.067, 0.045, 0.062, 'alloy', 0.003))
    for (let k = 0; k < 5; k++) {
      const a = k * 1.2566 + 0.3
      for (const d of [-1, 1]) bar(0.058, 0.118, 0.009, 0.008, 0.005, a + d * 0.3, 0.0655, 'cast', d * -0.52)
      stud(0.117, a, 0.0655, 0.0078)
    }
  }
  return merge(parts)
}

/** The smoked screen: a sheet bent round the nose, its edges swept back. */
function bentScreen() {
  const ease = (t: number, pts: [number, number][]) => {
    let i = 0
    while (i < pts.length - 2 && t > pts[i + 1][0]) i++
    const [[a, p], [b, q]] = [pts[i], pts[i + 1]]
    return p + (q - p) * ((t - a) / (b - a))
  }
  const ACROSS = 24, UP = 14
  const pos: number[] = [], idx: number[] = []
  for (let j = 0; j <= UP; j++) for (let i = 0; i <= ACROSS; i++) {
    const t = j / UP, u = (i / ACROSS) * 2 - 1
    const wide = ease(t, [[0, 0.116], [0.35, 0.156], [0.7, 0.168], [0.9, 0.158], [1, 0.138]])
    const x = u * wide, q = x * x
    const z = ease(t, [[0, 1.262], [0.2, 1.222], [0.45, 1.166], [0.72, 1.105], [1, 1.05]]) - q * (4.3 - 0.5 * t)
    const y = ease(t, [[0, 0.964], [0.2, 1.01], [0.45, 1.064], [0.72, 1.11], [1, 1.141]]) + q * (1.4 - 3.6 * t)
    pos.push(x, y, -z)
    if (i < ACROSS && j < UP) { const k = j * (ACROSS + 1) + i; idx.push(k, k + 1, k + ACROSS + 2, k, k + ACROSS + 2, k + ACROSS + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const n = pos.length / 3, look = new Uint8Array(n * 2)
  for (let i = 0; i < n; i++) look.set([240, stuffAt('screen')], i * 2)
  g.setAttribute('look', new THREE.BufferAttribute(look, 2))
  return g
}

/** Block capitals, 14 wide and 16 tall, as on the drawn bike. */
const BLOCK: Record<string, string> = {
  A: 'M0 16V4L4 0H14V16H9V11H5V16ZM5 4.500V7.200H9V4.500Z',
  B: 'M0 0H11L14 3V6.500L12.500 8L14 9.500V13L11 16H0ZM5 4V6.200H9V4ZM5 9.800V12H9V9.800Z',
  C: 'M0 4L4 0H14V4.500H5V11.500H14V16H0Z',
  D: 'M0 0H10L14 4V12L10 16H0ZM5 4.500V11.500H9V4.500Z',
  E: 'M0 0H14V4H5V6H12V10H5V12H14V16H0Z',
  K: 'M0 0H5V6L9 0H14.500L10 7.500L14.500 16H9L5 9.500V16H0Z',
  R: 'M0 0H14V9.500H10L14.500 16H9L5 10.500V16H0ZM5 4V6.500H9V4Z',
  S: 'M14 0H0V9.500H9V12H0V16H14V6.500H5V4H14Z',
  T: 'M0 0H14V4.500H9.500V16H4.500V4.500H0Z',
  2: 'M0 0H14V9.500H5V12H14V16H0V6.500H9V4H0Z',
  5: 'M14 0H0V9.500H9V12H0V16H14V6.500H5V4H14Z',
  0: 'M0 0H14V16H0ZM5 4V12H9V4Z',
}
const VIPER = 'M0 -3L8 0L14 24L19 3H28L15 45ZM31 3H39V28H31ZM43 3H61L65 7V15L61 19H51V28H43ZM51 8V14H57V8ZM69 3H90V8H77V13H88V18H77V23H90V28H69ZM94 3H113L117 7V14L113 18L124 38L112 28L106 19H102V28H94ZM102 8V13H109V8Z'
const CBR = 'M14 0H46L42 8H20L12 20H38L34 28H6Q-3 28 0 19L6 5Q8 0 14 0ZM53 0H84Q92 0 90 7Q88 12 83 14Q88 16 86 21Q84 28 75 28H41ZM60 7L58 11.500H76Q80 9 78 7ZM54 16.500L51 21.500H73Q76 19 74 16.500ZM97 0H128Q137 0 134 8Q132 14 124 17L140 32L122 28L110 17.500H102L98 28H85ZM104 7L102 11.500H121Q124 9 122 7Z'
const WHITE = '#eceef2', RED = '#e2231a'

/**
 * Every sticker, on one sheet. The big half is one side of the bike as you would see it from the side, tail
 * on the left, 1.95 by 1.3 metres. Below it: what faces other ways (see CUTS).
 */
const SIDE = { left: -0.35, wide: 1.95, high: 1.3 }
/** The small pictures under it: where on the sheet, in shares of it. */
export const CUTS = { bag: [0, 0, 0.2, 0.3333], nose: [0.2, 0, 0.16, 0.3333], top: [0.36, 0, 0.3, 0.3333], rim: [0.66, 0, 0.3333, 0.3333] } as const

function drawDecal(scale: number) {
  const size = 2048 * scale
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  const deep = (size * 2) / 3
  /** From metres on the side of the bike. */
  const on = (z: number, y: number, draw: () => void, turn = 0, long = 1) => {
    c.save()
    c.scale(size / SIDE.wide, deep / SIDE.high)
    c.translate(z - SIDE.left, SIDE.high - y)
    c.rotate((turn * Math.PI) / 180)
    c.scale(long, long)
    draw()
    c.restore()
  }
  const shape = (d: string, paint: string) => {
    c.fillStyle = paint
    c.fill(new Path2D(d), 'evenodd')
  }
  const word = (text: string, paint: string, from = 0) =>
    [...text].forEach((l, i) => {
      c.save()
      c.translate(from + i * 16, 0)
      shape(BLOCK[l], paint)
      c.restore()
    })
  const lean = (k: number) => c.transform(1, 0, Math.tan((k * Math.PI) / 180), 1, 0, 0)

  on(0.768, 0.9, () => shape(HONDA, WHITE), 14, 0.082 / 630)
  on(0.022, 0.826, () => { lean(-8); shape(VIPER, WHITE) }, 18, 0.092 / 124)
  on(0.975, 0.7475, () => { c.scale(1, 0.72); shape(CBR, WHITE) }, 5, 0.16 / 140)
  on(1.0, 0.7222, () => { c.scale(1, 0.62); lean(-14); word('250', WHITE); word('R', RED, 49) }, 3, 0.094 / 64)
  const signs: [number, number, number, number][] = [[1.03, 0.606, 0.082, 0.84], [1.016, 0.541, 0.078, 0.9], [1.0, 0.479, 0.086, 0.86], [0.987, 0.413, 0.098, 0.64]]
  signs.forEach(([z, y, wide, high], i) => on(z, y, () => { c.scale(1, high); shape(NEVER_GIVE_UP[i], WHITE) }, 3, wide / 100))
  // Along the frame tube: a black strip with the two words on it
  on(0.474, 0.449, () => {
    c.fillStyle = '#121215'
    c.fillRect(-4, -4, 172, 24)
    lean(-8)
    word('TRACK', RED)
    word('BREED', WHITE, 84)
  }, -32.5, 0.15 / 164)
  on(1.298, 0.556, () => { lean(-10); word('ABS', WHITE) }, 62, 0.06 / 46)
  // The push pin off the board, on its string
  on(0.708, 0.196, () => {
    shape('M-40 6Q-40 -6 -26 -8L-10 -20Q4 -26 14 -14L36 -12Q42 -2 36 10Q20 20 -8 18L-30 18Q-40 16 -40 6Z', WHITE)
    c.strokeStyle = RED
    c.lineWidth = 4
    c.stroke(new Path2D('M-32 8Q-16 16 0 6T32 0'))
    shape('M-9 -10A9 9 0 1 0 9 -10A9 9 0 1 0 -9 -10Z', RED)
  }, -4, 0.08 / 80)
  on(0.646, 0.3975, () => shape(HONDA, '#787b84'), 0, 0.06 / 630)

  const into = ([x, y, w, h]: readonly number[], draw: (w: number, h: number) => void) => {
    c.save()
    c.translate(x * size, (1 - y - h) * size)
    c.beginPath()
    c.rect(0, 0, w * size, h * size)
    c.clip()
    draw(w * size, h * size)
    c.restore()
  }
  into(CUTS.bag, (w, h) => {
    c.font = `800 ${0.17 * h}px ${SANS}`
    c.textAlign = 'center'
    c.fillStyle = '#e9ebf2'
    c.translate(w / 2, h * 0.26)
    c.scale(0.5, 1)
    c.fillText('APURVA', 0, 0)
  })
  // Seen from above: the two red signs on the tank, the one on the tail, and what is on the nose
  into(CUTS.top, (w, h) => {
    const k = w / 0.3
    // Two strips of it: 16 cm of the tail, and 25 cm of the tank
    const spot = (x: number, z: number, long: number, turn = 0) => {
      const [from, deep, at, share] = z < 0.3 ? [-0.2, 0.16, 0, 0.3] : [0.55, 0.25, 0.33, 0.67]
      c.save()
      c.translate(w / 2 + x * k, h - (at + ((z - from) / deep) * share) * h)
      c.scale(1, (share * h) / deep / k)
      c.rotate((turn * Math.PI) / 180)
      c.scale((long * k) / 100, (long * k) / 100)
      // By brush: each stroke lands heavy and leaves thin
      for (const [x1, y1, x2, y2, heavy] of [[-42, -24, 40, -30, 12], [-32, -3, 30, -7, 10], [-48, 21, 48, 14, 13], [-15, -46, -19, 30, 12], [17, -44, 10, 46, 13], [-22, 24, -42, 46, 10], [20, 20, 44, 44, 12]]) {
        const [dx, dy] = [x2 - x1, y2 - y1]
        const l = Math.hypot(dx, dy)
        const [nx, ny] = [(-dy / l) * heavy, (dx / l) * heavy]
        shape(`M${x1 - nx * 0.5} ${y1 - ny * 0.5}Q${x1 - (dx / l) * heavy * 0.7} ${y1 - (dy / l) * heavy * 0.7} ${x1 + nx * 0.5} ${y1 + ny * 0.5}Q${x1 + dx * 0.5 + nx * 0.22} ${y1 + dy * 0.5 + ny * 0.22} ${x2 + nx * 0.36} ${y2 + ny * 0.36}L${x2 + (dx / l) * heavy * 0.5} ${y2 + (dy / l) * heavy * 0.5}L${x2 - nx * 0.3} ${y2 - ny * 0.3}Q${x1 + dx * 0.5 - nx * 0.3} ${y1 + dy * 0.5 - ny * 0.3} ${x1 - nx * 0.5} ${y1 - ny * 0.5}Z`, RED)
      }
      c.restore()
    }
    // Down its left edge, on its side: what the number plates say
    c.save()
    c.translate(w * 0.108, h * 0.265)
    c.rotate(Math.PI / 2)
    const [long, high] = [h * 0.45, w * 0.2167]
    c.strokeStyle = c.fillStyle = '#15151a'
    c.lineWidth = high * 0.035
    c.strokeRect(-long / 2 + high * 0.06, -high * 0.44, long - high * 0.12, high * 0.88)
    c.font = `700 ${high * 0.52}px ${SANS}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('MASK 8975', 0, high * 0.04, long * 0.86)
    c.restore()
    spot(0.034, 0.62, 0.07, 12)
    spot(0.046, 0.722, 0.052, 20)
    spot(0, -0.118, 0.06)
  })
  // On the nose, seen from the front: the name, and two white eyes like the man on the board
  into(CUTS.nose, (w, h) => {
    const spot = (x: number, y: number, draw: () => void, long: number) => {
      c.save()
      c.translate(w / 2 + (x / 0.3) * w, h - ((y - 0.8) / 0.2) * h)
      c.scale(w / 0.3, h / 0.2)
      c.scale(long, long)
      draw()
      c.restore()
    }
    spot(-0.031, 0.958, () => shape(HONDA, WHITE), 0.062 / 630)
    spot(0, 0.9, () => shape('M-24 -10L-3 2Q-6 11 -14 9Q-22 5 -24 -10ZM24 -10L3 2Q6 11 14 9Q22 5 24 -10Z', WHITE), 0.066 / 48)
  })
  // Round the rims. Left half: the back wheel. Right half: the front.
  into(CUTS.rim, (w, h) => {
    for (const [i, signs] of [REAR_RIM, FRONT_RIM].entries()) {
      signs.forEach((d, n) => {
        c.save()
        c.translate((w / 4) * (n + 0.5), h * (0.25 + 0.5 * i))
        c.scale(w / 4 / 62, w / 4 / 62)
        shape(d, WHITE)
        c.restore()
      })
    }
  })
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.premultiplyAlpha = true
  t.anisotropy = 8
  return t
}

const swing = (from: THREE.Vector3, to: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, out: THREE.Matrix4) => {
  const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 0).subVectors(to, from).normalize(), v3(0, 0, 0).subVectors(b, a).normalize())
  return out.makeTranslation(a.x, a.y, a.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-from.x, -from.y, -from.z))
}
/** Where the joint between two bones goes, given both ends and which way it should point. */
function bend(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
  const d = v3(0, 0, 0).subVectors(b, a)
  const l = Math.min(d.length(), (l1 + l2) * 0.9995)
  d.normalize()
  const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l)
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x))
  const side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize()
  return a.clone().addScaledVector(d, x).addScaledVector(side, h)
}

export function buildMachine(solids: Solids, baked: Baked, options: { lamps: number; decal: number }) {
  const decal = drawDecal(options.decal)
  const bones = Array.from({ length: BONES }, () => new THREE.Matrix4())
  const shared = { uOrigin: { value: new THREE.Vector3() }, uWayAt: { value: new THREE.Vector2() }, uTurn: { value: new THREE.Vector2(0, 1) }, uBrake: { value: 0 }, uAmber: { value: 0 } }
  const body = hard(baked, { lamps: options.lamps, uniforms: shared, decal })
  const skin = hard(baked, { lamps: options.lamps, uniforms: { ...shared, uBones: { value: bones } }, boned: true, decal })
  const rearTyre = hard(baked, { lamps: options.lamps, uniforms: { ...shared, uSpin: { value: new THREE.Vector2(0, 0.072) } }, decal })
  const frontTyre = hard(baked, { lamps: options.lamps, uniforms: { ...shared, uSpin: { value: new THREE.Vector2(0, 0.057) } }, decal })
  const glass = hard(baked, { lamps: 1, uniforms: shared, seeThrough: true })

  const root = new THREE.Group()
  const frame = new THREE.Group()
  const fork = new THREE.Group()
  root.add(frame)
  frame.add(fork)
  const pairs: { mesh: THREE.Mesh; main: THREE.Material; mirror: THREE.Material }[] = []
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: { main: THREE.Material; mirror: THREE.Material }) => {
    const mesh = new THREE.Mesh(g, m.main)
    mesh.frustumCulled = false
    to.add(mesh)
    pairs.push({ mesh, ...m })
    return mesh
  }
  add(frame, solids.bike, body)
  add(frame, solids.rider, skin)
  add(fork, solids.front, body)
  const screen = add(frame, bentScreen(), glass)
  screen.renderOrder = 5
  const back = add(frame, wheel(0.072, true), rearTyre)
  back.position.copy(REAR)
  const front = add(fork, wheel(0.057, false), frontTyre)
  front.position.copy(FRONT)
  root.traverse((o) => (o.matrixAutoUpdate = false))

  const spot = [0, 0, 0]
  const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
  const headAt = v3(0, 0, 0), headDir = v3(0, 0, -1), tailAt = v3(0, 0, 0)
  const upper = SHOULDER.distanceTo(ELBOW), fore = ELBOW.distanceTo(WRIST), thigh = HIP.distanceTo(KNEE), shin = KNEE.distanceTo(ANKLE)

  function pose(p: Pose) {
    const turn = headingAt(p.s)
    place(p.s, p.side, 0, spot)
    shared.uOrigin.value.set(spot[0], 0, spot[2])
    shared.uWayAt.value.set(p.s, p.side)
    shared.uTurn.value.set(Math.sin(turn), Math.cos(turn))
    shared.uBrake.value = p.brake
    e.set(p.pitch, -(turn + p.yaw), -p.lean, 'YZX')
    root.matrix.makeRotationFromEuler(e).setPosition(spot[0], p.lift, spot[2])

    // The bars, and the grips with them
    m1.makeTranslation(CROWN.x, CROWN.y, CROWN.z).multiply(m2.makeRotationAxis(STEER, -p.steer)).multiply(m2.makeTranslation(-CROWN.x, -CROWN.y, -CROWN.z))
    fork.matrix.copy(m1)
    back.matrix.makeRotationX(-p.rear / 0.298).setPosition(REAR)
    front.matrix.makeRotationX(-p.front / 0.298).setPosition(FRONT)
    const steer = m1.clone()

    // ── Me ──
    const wind = Math.min(1, p.speed / 54)
    const buzz = Math.sin(p.time * 47) * 0.0016 * wind
    const sit = 1 - p.tuck
    const shift = v3(p.hang * 0.11, -Math.abs(p.hang) * 0.02 + buzz - 0.006, -0.03 - p.tuck * 0.03 + sit * 0.01)
    const hips = bones[0].makeTranslation(WAIST.x + shift.x, WAIST.y + shift.y, WAIST.z + shift.z).multiply(m2.makeRotationFromEuler(e.set(sit * 0.05, p.hang * 0.12, -p.hang * 0.14))).multiply(m2.makeTranslation(-WAIST.x, -WAIST.y, -WAIST.z)).clone()
    const torso = bones[1].makeTranslation(WAIST.x + shift.x, WAIST.y + shift.y, WAIST.z + shift.z).multiply(m2.makeRotationFromEuler(e.set(sit * 0.3 - p.tuck * 0.2, p.hang * 0.16, -p.hang * 0.24))).multiply(m2.makeTranslation(-WAIST.x, -WAIST.y, -WAIST.z))
    const neck = NECK.clone().applyMatrix4(torso)
    bones[2].makeTranslation(neck.x, neck.y - p.tuck * 0.012, neck.z).multiply(m2.makeRotationFromEuler(e.set(sit * -0.02 + p.tuck * 0.06, p.hang * -0.3, p.hang * 0.02 + p.lean * 0.35))).multiply(m2.makeTranslation(-NECK.x, -NECK.y, -NECK.z))
    for (const [k, mir] of [[0, other], [1, (x: THREE.Vector3) => x.clone()]] as const) {
      const sign = k ? 1 : -1
      const [s0, e0, w0] = [mir(SHOULDER), mir(ELBOW), mir(WRIST)]
      // His fist, moved from where it was sculpted to where the grip is
      const fist = mir(FIST), hold = mir(HOLD)
      m1.copy(steer).multiply(m2.makeTranslation(hold.x, hold.y, hold.z)).multiply(m2.makeRotationZ(-sign * 0.36)).multiply(m2.makeTranslation(-fist.x, -fist.y, -fist.z))
      const sh = s0.clone().applyMatrix4(torso), wr = w0.clone().applyMatrix4(m1)
      const el = bend(sh, wr, upper, fore, v3(sign * (1 + p.hang * sign * 0.5), -0.75 + p.tuck * 0.25, 0.25))
      swing(s0, e0, sh, el, bones[3 + k * 3])
      swing(e0, w0, el, wr, bones[4 + k * 3])
      bones[5 + k * 3].copy(m1)
      const [h0, k0, a0] = [mir(HIP), mir(KNEE), mir(ANKLE)]
      const hp = h0.clone().applyMatrix4(hips)
      const down = k === 0 ? p.foot : 0
      const ank = a0.clone().add(v3(sign * 0.014, -0.012, 0.004)).lerp(v3(-0.36, 0.145, -0.36), down)
      const out = Math.max(0, p.hang * sign)
      const kn = bend(hp, ank, thigh, shin, v3(sign * (0.28 + out * 1.3 + down * 0.5), 0.55 - out * 0.2, -1))
      swing(h0, k0, hp, kn, bones[9 + k * 2])
      swing(k0, a0, kn, ank, bones[10 + k * 2])
    }
    root.updateMatrixWorld(true)
    headAt.set(0, 0.83, -1.42).applyMatrix4(root.matrix)
    headDir.set(p.steer * 0.3, -0.075, -1).normalize().applyQuaternion(q.setFromRotationMatrix(root.matrix))
    tailAt.set(0, 0.86, 0.2).applyMatrix4(root.matrix)
  }
  return { root, pairs, pose, headAt, headDir, tailAt, uniforms: shared, dispose: () => decal.dispose() }
}
