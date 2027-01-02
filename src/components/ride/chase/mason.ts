import * as THREE from 'three'
import type { Baked } from './bake'
import { flat, FLAT } from './houses'
import { lit } from './shade'
import { headingAt, place } from './way'

/**
 * Builds everything small and hard: lamps, balconies, rails, the bridge. It works on a straight road (right,
 * up, along) and only bends it to the real one at the end.
 */

type P = [right: number, up: number, along: number]
export interface Made {
  hue: string
  rough?: number
  metal?: number
  /** Light of its own, over what the colour gives. */
  glow?: number
}
const RUN = 200

class Heap {
  way: number[] = []
  nor: number[] = []
  hue: number[] = []
  mat: number[] = []
  idx: number[] = []
}

export class Mason {
  private heaps = new Map<number, Heap>()
  private tint = new THREE.Color()

  private heap(s: number) {
    const key = Math.floor(s / RUN)
    let h = this.heaps.get(key)
    if (!h) this.heaps.set(key, (h = new Heap()))
    return h
  }

  /** Four corners, counter-clockwise from the side it is seen from. */
  quad(a: P, b: P, c: P, d: P, made: Made) {
    const h = this.heap(a[2])
    const base = h.way.length / 3
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    // The road's frame is left-handed, hence the other way round.
    const n = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]]
    const l = Math.hypot(...n) || 1
    this.tint.set(made.hue)
    for (const p of [a, b, c, d]) {
      h.way.push(...p)
      h.nor.push(n[0] / l, n[1] / l, n[2] / l)
      h.hue.push(this.tint.r, this.tint.g, this.tint.b)
      h.mat.push(made.rough ?? 0.6, made.metal ?? 0, made.glow ?? 0)
    }
    h.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  /** A box round a middle point: how wide across, how high, how long along. */
  box([x, y, z]: P, [w, h, l]: P, made: Made) {
    this.beam([x, y, z - l / 2], [x, y, z + l / 2], w, h, made)
  }

  /** A bar from one point to another: `w` across it, `h` the other way. */
  beam(a: P, b: P, w: number, h: number, made: Made, ends = true) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    const side = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(d).normalize()
    const up = new THREE.Vector3().crossVectors(d, side).normalize()
    const at = (p: P, i: number, j: number): P => [p[0] + side.x * i * w * 0.5 + up.x * j * h * 0.5, p[1] + side.y * i * w * 0.5 + up.y * j * h * 0.5, p[2] + side.z * i * w * 0.5 + up.z * j * h * 0.5]
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let k = 0; k < 4; k++) {
      const [i0, j0] = ring[k], [i1, j1] = ring[(k + 1) % 4]
      this.out(at(a, i0, j0), at(a, i1, j1), at(b, i1, j1), at(b, i0, j0), made, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2])
    }
    if (!ends) return
    for (const [p, q] of [[a, b], [b, a]]) this.out(at(p, -1, -1), at(p, 1, -1), at(p, 1, 1), at(p, -1, 1), made, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2])
  }

  /** A quad turned so that it faces away from `from`. */
  private out(a: P, b: P, c: P, d: P, made: Made, from: P) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    const n = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]]
    const mid = [(a[0] + c[0]) / 2 - from[0], (a[1] + c[1]) / 2 - from[1], (a[2] + c[2]) / 2 - from[2]]
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] >= 0) this.quad(a, b, c, d, made)
    else this.quad(a, d, c, b, made)
  }

  /** A round bar, thicker at one end if you like. */
  tube(a: P, b: P, r0: number, r1: number, made: Made, sides = 8) {
    const h = this.heap(a[2])
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    const side = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(d).normalize()
    const up = new THREE.Vector3().crossVectors(d, side)
    const base = h.way.length / 3
    this.tint.set(made.hue)
    for (let i = 0; i <= sides; i++) {
      const t = (i / sides) * Math.PI * 2
      const n = [0, 1, 2].map((k) => side.getComponent(k) * Math.cos(t) + up.getComponent(k) * Math.sin(t))
      for (const [p, r] of [[a, r0], [b, r1]] as [P, number][]) {
        h.way.push(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r)
        h.nor.push(...n)
        h.hue.push(this.tint.r, this.tint.g, this.tint.b)
        h.mat.push(made.rough ?? 0.5, made.metal ?? 0, made.glow ?? 0)
      }
      if (i < sides) h.idx.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2)
    }
  }

  ball([x, y, z]: P, [rx, ry, rz]: P, made: Made, sides = 10) {
    const rows = Math.max(3, sides >> 1)
    const h = this.heap(z)
    const base = h.way.length / 3
    this.tint.set(made.hue)
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) {
      const a = (j / rows) * Math.PI, b = (i / sides) * Math.PI * 2
      const n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]
      h.way.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz)
      const m = [n[0] / rx, n[1] / ry, n[2] / rz], l = Math.hypot(...m)
      h.nor.push(m[0] / l, m[1] / l, m[2] / l)
      h.hue.push(this.tint.r, this.tint.g, this.tint.b)
      h.mat.push(made.rough ?? 0.5, made.metal ?? 0, made.glow ?? 0)
      if (j < rows && i < sides) {
        const k = base + j * (sides + 1) + i
        h.idx.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
      }
    }
  }

  finish(baked: Baked, lamps: number) {
    const material = lit({ vertex: MADE, fragment: SEEN, uniforms: { ...flat, uSkin: { value: baked.plaster.skin } }, defines: { LAMPS: Math.min(1, lamps) } }, { side: THREE.DoubleSide })
    const group = new THREE.Group()
    for (const h of this.heaps.values()) {
      const count = h.way.length / 3
      const pos = new Float32Array(count * 3), turn = new Float32Array(count * 2)
      for (let i = 0; i < count; i++) {
        const s = h.way[i * 3 + 2], a = headingAt(s)
        place(s, h.way[i * 3], h.way[i * 3 + 1], pos, i * 3)
        turn[i * 2] = Math.sin(a)
        turn[i * 2 + 1] = Math.cos(a)
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      g.setAttribute('way', new THREE.Float32BufferAttribute(h.way, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(h.nor, 3))
      g.setAttribute('turn', new THREE.BufferAttribute(turn, 2))
      g.setAttribute('hue', new THREE.Float32BufferAttribute(h.hue, 3))
      g.setAttribute('mat', new THREE.Float32BufferAttribute(h.mat, 3))
      g.setIndex(h.idx)
      const mesh = new THREE.Mesh(g, material)
      mesh.matrixAutoUpdate = false
      group.add(mesh)
    }
    this.heaps.clear()
    return group
  }
}

const MADE = /* glsl */ `${FLAT}
attribute vec3 way,hue,mat; attribute vec2 turn;
varying vec3 vWay,vAt,vUp,vHue,vMat; varying vec2 vTurn;
void main(){ vWay=way; vAt=position; vUp=normal; vTurn=turn; vHue=hue; vMat=mat; gl_Position=stand(position,way); }`
const SEEN = /* glsl */ `
uniform sampler2D uSkin; uniform float uFlat;
varying vec3 vWay,vAt,vUp,vHue,vMat; varying vec2 vTurn;
void main(){
  vec3 eye=cameraPosition-vAt; float far=length(eye); vec3 v=toWay(eye/far,vTurn);
  vec3 n=normalize(vUp); if(uFlat!=0.) v=n; if(dot(n,v)<0.) n=-n;
  vec3 a=abs(n); vec2 uv=a.y>.6?vWay.xz:a.x>a.z?vWay.zy:vWay.xy;
  vec4 skin=texture2D(uSkin,uv*.45);
  float worn=.45+1.1*skin.r*skin.r+.25*(skin.a-.5);
  Surface s=Surface(vHue*mix(worn,1.,min(1.,vMat.z)),clamp(vMat.x+(skin.a-.5)*.2,.08,1.),vMat.y,0.,n,.85,vHue*vMat.z);
  vec3 c=shade(s,vWay,v,vAt,vTurn);
  gl_FragColor=vec4(uFlat!=0.?c:air(c,vAt,vWay),1.);
}`
