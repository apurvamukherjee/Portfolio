import * as THREE from 'three'
import type { Baked } from './bake'
import { buildHouses, type House, type Style } from './houses'
import { Mason, type Made } from './mason'
import { hangSigns, type Hung, type SignName } from './signs'
import { LAMP_FROM, LAMP_GAP, LAMP_HIGH, lit, WALL_LEFT, WALL_RIGHT, world } from './shade'
import { BRIDGE, CROSSING, GREEN, OVER, RIVER_FROM } from './trip'
import { headingAt, place } from './way'

/** What stands along the road: houses, lamps, trees, the marble one on the Maidan, the bridge. */

const hash = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v) }
const IRON: Made = { hue: '#1c1f26', rough: 0.45, metal: 0.6 }
const STONE: Made = { hue: '#8b8272', rough: 0.8 }

const OLD = ['#a8763f', '#8d4f38', '#b59a63', '#5f7a66', '#9c5f4d', '#7d6a86', '#b3824a']
const BRICK = ['#7d3524', '#6d2d22', '#8a4630']

interface Plot { sign?: [SignName, number][]; tall?: SignName; roof?: SignName; style?: Style; wide?: number; high?: number; hue?: string; awake?: number }
/** The ones he built something for, in the order he passes them. */
const LEFT: Plot[] = [
  { style: 1, wide: 15, high: 15.5, sign: [['parley', 0]], tall: 'redoraTall', hue: '#7d3524' },
  { style: 0, wide: 17, high: 15, sign: [['redora', -3], ['kiwami', 5]], hue: '#8d4f38', awake: 0.5 },
  { style: 0, wide: 20, high: 14, sign: [['lastDistrict', 0]], tall: 'novelty', hue: '#5b4a80', awake: 0.3 },
  { style: 3, wide: 14, high: 20, sign: [['learnmo', 2]], hue: '#8c8468' },
  { style: 2, wide: 18, high: 24, sign: [['visor', 0]], tall: 'zenithTall', roof: 'zenith', hue: '#2b5560', awake: 0.8 },
  { style: 0, wide: 16, high: 13, sign: [['kettle', 0]], tall: 'kettleTall', hue: '#b59a63', awake: 0.5 },
]
const RIGHT: Plot[] = [
  { style: 3, wide: 16, high: 19, sign: [['learnmo', 3]], hue: '#8c8468' },
  { style: 0, wide: 18, high: 15, sign: [['monopolis', 0]], hue: '#857c92', awake: 0.15 },
  { style: 0, wide: 16, high: 14, sign: [['keystrike', 0]], tall: 'keystrikeTall', hue: '#7a3c66', awake: 0.5 },
  { style: 1, wide: 15, high: 19, sign: [['spency', -2]], tall: 'hotelTall', roof: 'hotel', hue: '#6a4a38', awake: 0.45 },
  { style: 2, wide: 17, high: 23, sign: [['lifeos', 0]], tall: 'voidline', hue: '#22405a', awake: 0.7 },
  { style: 0, wide: 20, high: 15, sign: [['fitcart', 0]], tall: 'frost', hue: '#9c5f4d', awake: 0.35 },
]

function plan() {
  const houses: House[] = []
  const hung: Hung[] = []
  const stretch = (from: number, to: number, side: number, back: 1 | -1, plots: Plot[] | null, seed: number, kind: 'street' | 'docks') => {
    let s = from, i = 0
    while (s < to - 6) {
      const n = hash(seed + i * 3.7), m = hash(seed + i * 9.1 + 2)
      const plot: Plot = plots && i % 2 === (back > 0 ? 1 : 0) ? plots[(i >> 1) % plots.length] : {}
      const style = plot.style ?? (kind === 'docks' ? (n < 0.7 ? 4 : 1) : n < 0.5 ? 0 : n < 0.72 ? 1 : n < 0.86 ? 3 : 2) as Style
      const wide = Math.min(plot.wide ?? 11 + m * 9, to - s)
      const high = plot.high ?? (style === 4 ? 11 + m * 4 : style === 2 ? 20 + m * 8 : 12 + m * 9)
      const front = side + back * hash(seed + i * 5.3) * 0.7
      const hue = plot.hue ?? (style === 1 || style === 4 ? BRICK[i % BRICK.length] : style === 2 ? '#27465a' : OLD[Math.floor(n * 37) % OLD.length])
      const h: House = { s: s + wide / 2, side: front, back, wide, high, deep: 12 + m * 6, style, hue, seed: hash(seed + i * 1.3) * 0.98 + 0.01, awake: plot.awake ?? 0.16 + 0.3 * m }
      houses.push(h)
      const face = front - back * 0.14
      const word = back < 0 ? 1 : -1
      for (const [sign, off] of plot.sign ?? []) hung.push({ sign, s: h.s + off * word, side: face, up: 4.0, high: off === 0 && !plot.sign?.[1] ? 2.1 : 1.5 })
      if (plot.tall) hung.push({ sign: plot.tall, s: h.s - wide / 2 + 1.2, side: face, up: 9.4, high: 8.6, out: true, flicker: n > 0.8 })
      if (plot.roof) hung.push({ sign: plot.roof, s: h.s, side: front + back * 0.5, up: high + 2.9, high: 4.2 })
      s += wide + (m > 0.8 && kind === 'street' ? 3.2 : 0.02)
      i++
    }
  }
  stretch(-95, GREEN[0] - 6, WALL_LEFT, -1, LEFT, 11, 'street')
  stretch(-95, GREEN[0] - 6, WALL_RIGHT, 1, RIGHT, 47, 'street')
  stretch(GREEN[1] + 8, RIVER_FROM - 8, WALL_LEFT, -1, [...LEFT].reverse(), 83, 'street')
  stretch(GREEN[1] + 8, CROSSING - 11, WALL_RIGHT, 1, [...RIGHT].reverse(), 131, 'street')
  stretch(CROSSING + 11, RIVER_FROM, WALL_RIGHT, 1, RIGHT, 141, 'street')
  stretch(RIVER_FROM + 2, BRIDGE[0] - 8, WALL_RIGHT, 1, null, 177, 'docks')
  // The corner where the tram comes out needs its gap on the left as well.
  return { houses: houses.filter((h) => h.back > 0 || Math.abs(h.s - CROSSING) > h.wide / 2 + 9), hung: hung.filter((h) => h.side > 6 || Math.abs(h.s - CROSSING) > 12) }
}

/** Cornices, balconies, awnings and what collects on roofs. */
function dress(m: Mason, houses: House[]) {
  for (const h of houses) {
    const out = -h.back
    const at = (o: number) => h.side + out * o
    const n = hash(h.seed * 71)
    const wall: Made = { hue: h.hue, rough: 0.85 }
    m.box([at(0.12), h.high - 0.1, h.s], [0.62, 0.34, h.wide], wall)
    if (h.style !== 2) m.box([at(0.05), h.high + 0.35, h.s], [0.24, 0.7, h.wide], wall)
    if (h.style < 2) m.box([at(0.12), 4.45, h.s], [0.5, 0.22, h.wide], wall)
    const ground = 4.5, floors = Math.max(1, Math.floor((h.high - ground - 0.7) / 3.5)), fh = (h.high - ground - 0.7) / floors
    if (h.style === 0 || h.style === 3) for (let f = 0; f < floors; f++) {
      if (h.style === 0 && hash(h.seed * 31 + f) < 0.42) continue
      const y = ground + f * fh + 0.12, long = h.style === 3 ? h.wide - 0.6 : h.wide * (0.45 + 0.4 * n)
      const reach = h.style === 3 ? 1.25 : 0.95
      m.box([at(reach / 2), y, h.s], [reach, 0.16, long], wall)
      m.beam([at(reach), y + 0.98, h.s - long / 2], [at(reach), y + 0.98, h.s + long / 2], 0.06, 0.07, IRON)
      m.beam([at(reach), y + 0.55, h.s - long / 2], [at(reach), y + 0.55, h.s + long / 2], 0.03, 0.03, IRON, false)
      const bars = Math.min(44, Math.floor(long / 0.28))
      for (let b = 0; b <= bars; b++) { const z = h.s - long / 2 + (long * b) / bars; m.beam([at(reach), y, z], [at(reach), y + 0.98, z], 0.03, 0.03, IRON, false) }
      // washing left out overnight
      if (hash(h.seed * 17 + f * 3) > 0.62) for (let c = 0; c < 3; c++) m.box([at(reach + 0.06), y + 0.62, h.s - long * 0.3 + c * 0.9], [0.02, 0.8, 0.62], { hue: ['#9a3b4a', '#c9c4b4', '#3a6a86', '#c98f3a'][(c + Math.floor(h.seed * 40)) % 4], rough: 0.95 })
    }
    if (h.style < 2 && n > 0.35) {
      const z = h.s + (hash(h.seed * 5) - 0.5) * h.wide * 0.4, half = h.wide * 0.18
      const stripes = 8
      for (let k = 0; k < stripes; k++) {
        const a = z - half + (2 * half * k) / stripes, b = a + (2 * half) / stripes
        const made: Made = { hue: k % 2 ? '#cfc6ae' : h.seed > 0.5 ? '#8f2a20' : '#1f6a4c', rough: 0.9 }
        m.quad([at(0.05), 3.35, a], [at(0.05), 3.35, b], [at(1.35), 2.72, b], [at(1.35), 2.72, a], made)
        m.quad([at(1.35), 2.72, a], [at(1.35), 2.72, b], [at(1.36), 2.45, b], [at(1.36), 2.45, a], made)
      }
    }
    if (n > 0.3 && h.style !== 2) {
      const z = h.s + (n - 0.6) * h.wide * 0.6, x = h.side + h.back * 2.6
      for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) m.beam([x + dx, h.high, z + dz], [x + dx, h.high + 1.2, z + dz], 0.09, 0.09, IRON, false)
      m.tube([x, h.high + 1.2, z], [x, h.high + 2.9, z], 0.85, 0.8, { hue: '#0e0f13', rough: 0.5 }, 12)
      m.tube([x, h.high + 2.9, z], [x, h.high + 3.2, z], 0.8, 0.2, { hue: '#0e0f13', rough: 0.5 }, 12)
    }
  }
}

/** Old cast iron, one arm over each half of the road. */
function lamp(m: Mason, s: number) {
  const x = 6.3
  m.tube([x, 0.2, s], [x, 0.9, s], 0.2, 0.14, IRON, 10)
  m.tube([x, 0.9, s], [x, LAMP_HIGH + 0.3, s], 0.085, 0.06, IRON, 8)
  m.ball([x, 1.0, s], [0.17, 0.1, 0.17], IRON)
  m.ball([x, LAMP_HIGH + 0.45, s], [0.1, 0.2, 0.1], IRON)
  for (const d of [-1, 1]) {
    const pts: [number, number][] = [[0, -0.5], [0.7, 0.1], [1.5, 0.32], [2.35, 0.2]]
    for (let i = 0; i < 3; i++) m.tube([x + d * pts[i][0], LAMP_HIGH + pts[i][1], s], [x + d * pts[i + 1][0], LAMP_HIGH + pts[i + 1][1], s], 0.045, 0.04, IRON, 6)
    m.tube([x + d * 0.1, LAMP_HIGH - 1.1, s], [x + d * 1.3, LAMP_HIGH + 0.22, s], 0.025, 0.025, IRON, 5)
    m.tube([x + d * 2.4, LAMP_HIGH + 0.3, s], [x + d * 2.4, LAMP_HIGH + 0.02, s], 0.08, 0.34, { ...IRON, hue: '#2a2d35' }, 10)
    m.ball([x + d * 2.4, LAMP_HIGH - 0.02, s], [0.25, 0.13, 0.25], { hue: '#ffc07a', glow: 14 }, 10)
  }
}

const TREE_V = /* glsl */ `
attribute vec3 way; attribute vec2 turn; attribute vec2 card; attribute float when;
uniform float uTime; varying vec2 vUv,vTurn; varying vec3 vWay,vAt,vUp;
void main(){ vUv=card; vTurn=turn; vWay=way; vUp=normal; vec3 p=position; p.x+=sin(uTime*1.1+when+p.y*.4)*.05*(p.y*.12); vAt=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`
const TREE_F = /* glsl */ `
uniform sampler2D uLeaves; varying vec2 vUv,vTurn; varying vec3 vWay,vAt,vUp;
void main(){ vec4 t=texture2D(uLeaves,vUv); float a=t.a; a=(a-.45)/max(fwidth(a),.0001)+.5; if(a<.05) discard;
  vec3 eye=cameraPosition-vAt; float far=length(eye); vec3 v=toWay(eye/far,vTurn); vec3 n=normalize(vUp);
  vec3 c=mix(vec3(.012,.035,.012),vec3(.075,.13,.03),t.r);
  Surface s=Surface(c,.55,0.,0.,n,.35+.65*t.g,vec3(0.));
  vec3 l=lampAt(vWay,0.); float d2=dot(l,l); s.glow=c*uLampHue*(uLampPower/(d2+26.))*.8*t.r; // lit from below, through the leaves
  gl_FragColor=vec4(air(shade(s,vWay,v,vAt,vTurn),vAt,vWay),clamp(a,0.,1.)); }`

function leaves() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  for (let i = 0; i < 620; i++) {
    const r = Math.sqrt(hash(i + 0.3)) * 218, a = hash(i * 1.7) * 6.283
    const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r * 0.9
    const tone = Math.floor(60 + 195 * hash(i * 2.9)), open = Math.floor(90 + 165 * (r / 218))
    c.save()
    c.translate(x, y)
    c.rotate(hash(i * 4.1) * 6.283)
    c.fillStyle = `rgb(${tone} ${open} 0)`
    c.beginPath()
    c.ellipse(0, 0, 19, 7, 0, 0, 6.283)
    c.fill()
    c.restore()
  }
  const t = new THREE.CanvasTexture(canvas)
  t.anisotropy = 4
  return t
}

function plant(m: Mason, trees: [s: number, side: number, high: number][], lamps: number) {
  const pos: number[] = [], nor: number[] = [], way: number[] = [], turn: number[] = [], card: number[] = [], when: number[] = [], idx: number[] = []
  trees.forEach(([s, side, high], k) => {
    const bark: Made = { hue: '#3a2c20', rough: 0.95 }
    const fork = high * 0.34
    m.tube([side, 0.1, s], [side + 0.1, fork, s], 0.34, 0.24, bark, 8)
    for (let b = 0; b < 4; b++) { const a = b * 1.57 + k; m.tube([side + 0.1, fork - 0.1, s], [side + Math.cos(a) * high * 0.24, high * 0.66, s + Math.sin(a) * high * 0.24], 0.17, 0.07, bark, 6) }
    const cards = 26
    for (let i = 0; i < cards; i++) {
      const u = hash(k * 31 + i) * 2 - 1, a = hash(k * 17 + i * 2.3) * 6.283, r = Math.sqrt(1 - u * u)
      const n = new THREE.Vector3(r * Math.cos(a), u, r * Math.sin(a))
      const c = [side + n.x * high * 0.33, high * 0.72 + n.y * high * 0.2, s + n.z * high * 0.33]
      const size = high * (0.2 + 0.09 * hash(k + i * 5.1))
      const face = new THREE.Vector3(hash(k * 3 + i) - 0.5, hash(k * 5 + i * 1.9) * 0.5 - 0.25, hash(k * 7 + i * 1.1) - 0.5).normalize()
      const ax = new THREE.Vector3(0, 1, 0).cross(face).normalize(), ay = new THREE.Vector3().crossVectors(face, ax)
      const base = pos.length / 3
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = [c[0] + (ax.x * x + ay.x * y) * size, c[1] + (ax.y * x + ay.y * y) * size, c[2] + (ax.z * x + ay.z * y) * size]
        pos.push(...(place(p[2], p[0], p[1], [0, 0, 0]) as number[]))
        way.push(...p)
        nor.push(n.x, n.y, n.z)
        const h = headingAt(p[2])
        turn.push(Math.sin(h), Math.cos(h))
        card.push((x + 1) / 2, (y + 1) / 2)
        when.push(k * 2.1 + i * 0.4)
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  })
  const g = new THREE.BufferGeometry()
  const set = (name: string, a: number[], n: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n))
  set('position', pos, 3); set('normal', nor, 3); set('way', way, 3); set('turn', turn, 2); set('card', card, 2); set('when', when, 1)
  g.setIndex(idx)
  const mesh = new THREE.Mesh(g, lit({ vertex: TREE_V, fragment: TREE_F, uniforms: { uLeaves: { value: leaves() } }, defines: { LAMPS: Math.min(1, lamps) } }, { side: THREE.DoubleSide, alphaToCoverage: true }))
  mesh.matrixAutoUpdate = false
  return mesh
}

/** The marble one: domes and corner towers, standing far back on the grass with the lights on it. */
function victoria(m: Mason) {
  const at = 800, x = -78
  const w: Made = { hue: '#cfc8b8', rough: 0.6, glow: 0.3 }, lit_: Made = { hue: '#ffdf9e', glow: 2.2 }
  const g = (dx: number, y: number, dz: number, sx: number, sy: number, sz: number, made = w) => m.box([x + dx, y, at + dz], [sx, sy, sz], made)
  g(0, 1.4, 0, 46, 2.4, 78)
  g(0, 8.5, 0, 26, 12, 40)
  for (const d of [-1, 1]) { g(0, 6.8, d * 27, 20, 8.6, 16); g(2, 11.6, d * 27, 21, 0.8, 17) }
  g(14, 9.5, 0, 6, 14, 15)
  g(17.1, 7, 0, 0.3, 9, 6.5, lit_)
  for (let i = -4; i <= 4; i++) if (i) { g(13.15, 7, i * 4.3, 0.3, 6, 1.7, lit_); m.tube([x + 13.8, 2.6, at + i * 4.3 + 2], [x + 13.8, 13.6, at + i * 4.3 + 2], 0.42, 0.36, w, 8) }
  g(0, 15, 0, 27.5, 1, 41.5)
  m.tube([x, 15, at], [x, 22, at], 9.4, 9, w, 20)
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; m.tube([x + Math.cos(a) * 9.8, 15.4, at + Math.sin(a) * 9.8], [x + Math.cos(a) * 9.8, 21.6, at + Math.sin(a) * 9.8], 0.36, 0.34, w, 6) }
  m.tube([x, 22, at], [x, 23, at], 10.4, 10.2, w, 20)
  m.ball([x, 23, at], [8.8, 11.5, 8.8], w, 24)
  m.tube([x, 34, at], [x, 37, at], 1.5, 1.2, w, 10)
  m.ball([x, 37, at], [1.5, 1.8, 1.5], w, 10)
  m.tube([x, 38, at], [x, 42, at], 0.16, 0.05, IRON, 6)
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    const a = x + dx * 12, b = at + dz * 33
    m.tube([a, 10, b], [a, 16, b], 2.9, 2.7, w, 12)
    m.ball([a, 16.2, b], [2.9, 3.6, 2.9], w, 14)
    m.tube([a, 19.5, b], [a, 21.6, b], 0.16, 0.05, IRON, 5)
  }
}

/** Howrah Bridge: two towers on the banks, the arms reaching out from them, the middle hung between. */
function howrah(m: Mason) {
  const [from, to] = BRIDGE
  const long = to - from
  const steel: Made = { hue: '#5d6477', rough: 0.48, metal: 0.55 }
  const dark: Made = { hue: '#3c4150', rough: 0.55, metal: 0.5 }
  const L = -12.2, R = 21.8
  const towers = [from + long * 0.2, to - long * 0.2]
  // How high the top chord is, all the way over
  const top = (s: number) => {
    const near = Math.min(...towers.map((t) => Math.abs(s - t)))
    const inside = s > towers[0] && s < towers[1]
    const reach = inside ? (towers[1] - towers[0]) / 2 : long * 0.2
    const t = Math.min(1, near / reach)
    return inside ? 24 + 58 * Math.pow(1 - t, 1.7) : 14 + 68 * Math.pow(1 - t, 1.25)
  }
  const foot = (s: number) => { const near = Math.min(...towers.map((t) => Math.abs(s - t))); return near < 60 ? -5 * (1 - near / 60) : 0.4 }
  const PANEL = 14.1
  const count = Math.round(long / PANEL)
  for (let i = 0; i < count; i++) {
    const a = from + (long * i) / count, b = from + (long * (i + 1)) / count, c = (a + b) / 2
    for (const x of [L, R]) {
      const [ta, tb] = [top(a), top(b)]
      m.beam([x, ta, a], [x, tb, b], 1.15, 1.25, steel, false)
      m.beam([x, foot(a), a], [x, foot(b), b], 0.95, 1.1, steel, false)
      m.beam([x, foot(a), a], [x, ta, a], 0.72, 0.72, steel, false)
      // the K in every panel
      const mid = (foot(b) + tb) / 2
      m.beam([x, foot(a), a], [x, mid, b], 0.55, 0.5, dark, false)
      m.beam([x, ta, a], [x, mid, b], 0.55, 0.5, dark, false)
      if (ta > 34) for (const k of [0.25, 0.75]) m.beam([x, foot(a) + (ta - foot(a)) * k, a], [x, foot(b) + (tb - foot(b)) * k, b], 0.3, 0.3, dark, false)
      m.box([x + (x < 0 ? 0.62 : -0.62), foot(a) + 1.1, a], [0.08, 2, 1.7], steel)
    }
    // over his head: struts, and an X between them
    const y = Math.max(9.6, Math.min(top(a) - 0.6, 12.5))
    m.beam([L, y, a], [R, y, a], 0.6, 0.85, steel, false)
    m.beam([L, y + 1.9, a], [R, y + 1.9, a], 0.4, 0.5, steel, false)
    for (let k = 0; k < 8; k++) { const x0 = L + ((R - L) * k) / 8, x1 = L + ((R - L) * (k + 1)) / 8; m.beam([x0, k % 2 ? y : y + 1.9, a], [x1, k % 2 ? y + 1.9 : y, a], 0.16, 0.16, dark, false) }
    m.beam([L, y + 0.4, a], [R, y + 0.4, b], 0.3, 0.3, dark, false)
    m.beam([R, y + 0.4, a], [L, y + 0.4, b], 0.3, 0.3, dark, false)
    for (const x of [L, R]) { const d = x < 0 ? 1 : -1; m.beam([x, y - 3.4, a], [x + d * 3.4, y, a], 0.35, 0.35, steel, false) }
    // rails along the footways
    for (const x of [-9.5, 19.1]) {
      for (const h of [0.5, 0.85, 1.2]) m.beam([x, h, a], [x, h, b], 0.07, 0.07, dark, false)
      for (let k = 0; k < 7; k++) m.beam([x, 0.1, a + (k * PANEL) / 7], [x, 1.25, a + (k * PANEL) / 7], 0.08, 0.08, dark, false)
      m.beam([x, -0.5, a], [x, -0.5, b], 0.4, 1.3, steel, false)
    }
    // a small light on each post, blue and amber by turns, the way the bridge wears them
    for (const x of [L, R]) m.box([x + (x < 0 ? 0.7 : -0.7), 7.5, c], [0.12, 0.12, PANEL * 0.84], { hue: i % 2 ? '#5f7bff' : '#c05cff', glow: 3.2 })
  }
  for (const t of towers) {
    for (const x of [L, R]) {
      for (const d of [-3.2, 3.2]) { m.beam([x, -8, t + d * 1.8], [x, 84, t + d * 0.35], 1.7, 1.5, steel); for (let y = 6; y < 78; y += 9) m.beam([x, y, t - d * (1.8 - y * 0.0172)], [x, y + 9, t + d * (1.8 - (y + 9) * 0.0172)], 0.4, 0.4, dark, false) }
      m.box([x, -5, t], [7, 6, 16], STONE)
    }
    for (const y of [16, 30, 44, 58, 72, 83]) m.beam([L, y, t], [R, y, t], 1.3, 1.5, steel)
    for (let y = 16; y < 80; y += 14) { m.beam([L, y, t], [R, y + 14, t], 0.6, 0.6, dark, false); m.beam([R, y, t], [L, y + 14, t], 0.6, 0.6, dark, false) }
    m.ball([6.3, 85, t], [0.4, 0.4, 0.4], { hue: '#ff2a1a', glow: 20 })
  }
}

/** The wall between him and the river. */
function parapet(m: Mason) {
  for (let s = RIVER_FROM; s < BRIDGE[0] - 4; s += 4) {
    const e = Math.min(BRIDGE[0] - 4, s + 4)
    m.box([-9.4, 0.36, (s + e) / 2], [0.42, 0.4, e - s], STONE)
    m.box([-9.4, 1.12, (s + e) / 2], [0.5, 0.16, e - s], STONE)
    for (let k = 0; k < 4; k++) m.tube([-9.4, 0.55, s + 0.5 + k], [-9.4, 1.05, s + 0.5 + k], 0.11, 0.09, STONE, 6)
    if (Math.round((s - RIVER_FROM) / 4) % 4 === 0) m.box([-9.4, 0.75, s], [0.6, 1.3, 0.6], STONE)
  }
}

/** Tram wires and the tangle of everything else that hangs over a street here. */
function wires() {
  const pos: number[] = []
  const sag = (a: [number, number, number], b: [number, number, number], deep: number) => {
    for (let i = 0; i < 12; i++) for (const t of [i / 12, (i + 1) / 12]) pos.push(...(place(a[2] + (b[2] - a[2]) * t, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - deep * 4 * t * (1 - t), [0, 0, 0]) as number[]))
  }
  for (const [from, to] of [[-60, GREEN[0]], [GREEN[1], RIVER_FROM]]) for (let s = from; s < to; s += 30) {
    for (let k = 0; k < 4; k++) sag([-10.8, 6.6 + k * 0.28, s], [-10.8, 6.6 + k * 0.28, s + 30], 0.5 + k * 0.17)
    sag([-11, 7.4, s + 9], [19.6, 8.2, s + 14 + 8 * hash(s)], 1.1)
    if (hash(s + 3) > 0.4) sag([-11, 9.8, s + 21], [19.6, 9.2, s + 15], 0.8)
  }
  for (const d of [-0.75, 0.75]) sag([-60, 5.5, CROSSING + d], [70, 5.5, CROSSING + d], 0)
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#07070b', transparent: true, opacity: 0.75 }))
  lines.matrixAutoUpdate = false
  return lines
}

/** A soft ball of light round every lamp, and the light it drops through the wet air. */
function halos() {
  const spots: number[] = [], turn: number[] = []
  for (let k = -3; k * LAMP_GAP < OVER + 200; k++) for (const x of [3.9, 8.7]) {
    spots.push(...(place(LAMP_FROM + k * LAMP_GAP, x, LAMP_HIGH, [0, 0, 0]) as number[]))
    turn.push(0)
  }
  const g = new THREE.InstancedBufferGeometry()
  const plane = new THREE.PlaneGeometry(2, 2)
  g.index = plane.index
  g.setAttribute('position', plane.attributes.position)
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots), 3))
  g.instanceCount = spots.length / 3
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: world,
    vertexShader: /* glsl */ `attribute vec3 spot; varying vec2 vP; varying float vFar; void main(){ vP=position.xy; vec4 m=viewMatrix*vec4(spot,1.); vFar=-m.z; vP.y=position.y*4.6-3.4; m.xy+=vec2(position.x*5.2,(position.y*4.6-3.4)*1.); m.z+=.4; gl_Position=projectionMatrix*m; }`,
    fragmentShader: /* glsl */ `uniform vec3 uLampHue; uniform float uFog; varying vec2 vP; varying float vFar;
      void main(){ vec2 p=vec2(vP.x*5.2,vP.y); float r=length(p); float ball=.34/(1.+r*r*7.)+.05*exp(-r*.9);
        float down=max(-p.y,0.); float cone=smoothstep(1.,.15,abs(p.x)/(.3+down*.62))*exp(-down*.3)*step(p.y,0.)*.05;
        float edge=smoothstep(1.,.7,abs(vP.x))*smoothstep(-8.,-6.,vP.y);
        gl_FragColor=vec4(uLampHue*(ball+cone)*edge*exp(-vFar*uFog*1.3)*smoothstep(1.5,6.,vFar),0.); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  mesh.frustumCulled = false
  return mesh
}

export function buildCity(baked: Baked, options: { lamps: number; signScale: number }) {
  const group = new THREE.Group()
  const { houses, hung } = plan()
  const m = new Mason()
  dress(m, houses)
  for (let k = -3; k * LAMP_GAP < OVER + 200; k++) {
    const s = LAMP_FROM + k * LAMP_GAP
    if (Math.abs(s - CROSSING) > 4) lamp(m, s)
  }
  const trees: [number, number, number][] = []
  for (let s = GREEN[0] + 12; s < GREEN[1] - 8; s += 17) {
    trees.push([s + hash(s) * 6, -11.5 - hash(s + 1) * 2.5, 9 + hash(s + 2) * 4])
    trees.push([s + 8 + hash(s + 4) * 6, 21 + hash(s + 5) * 3, 9 + hash(s + 6) * 5])
    if (hash(s + 8) > 0.5 && Math.abs(s - 800) > 60) trees.push([s, -34 - hash(s) * 30, 12])
    if (hash(s + 9) > 0.4) trees.push([s, 42 + hash(s) * 40, 12])
  }
  for (let s = RIVER_FROM + 20; s < BRIDGE[0] - 30; s += 46) trees.push([s, -7.6, 8.5 + hash(s) * 2])
  const green = plant(m, trees, options.lamps)
  victoria(m)
  parapet(m)
  howrah(m)
  const signs = hangSigns(hung, options.signScale)
  // the frame the roof signs stand on
  for (const h of hung) if (h.up > 14) for (const d of [-0.42, 0.42]) { const w = signs.wideOf(h.sign, h.high) * d; m.beam([h.side + 0.1, h.up - h.high / 2 - 2, h.s + w], [h.side + 0.1, h.up + h.high / 2, h.s + w], 0.12, 0.12, IRON, false) }
  const fronts = buildHouses(houses, baked, (h) => (h.style === 2 ? 1 : h.seed > 0.55 ? 0.5 : 0.28), options.lamps)
  const made = m.finish(baked, options.lamps)
  group.add(fronts, made, signs.mesh, green, wires(), halos())
  return { group, walls: [fronts, made, signs.mesh], sheet: signs.sheet }
}
