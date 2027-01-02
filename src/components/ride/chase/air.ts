import * as THREE from 'three'
import type { Baked } from './bake'
import type { Riding } from './riding'
import { LIGHT, lit, NOISE } from './shade'
import { place } from './way'

/**
 * What the tyres leave behind: black on the road, smoke over it, and the spray of a wet night. The smoke is
 * lit like everything else, so it goes yellow under a lamp and red behind his brake light.
 */

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

interface Puff {
  on: boolean
  age: number
  life: number
  /** Side, up and along, and how fast each changes. */
  at: [number, number, number]
  v: [number, number, number]
  from: number
  to: number
  turn: number
  spin: number
  thick: number
  spray: boolean
}

const SMOKE = {
  vertex: /* glsl */ `${NOISE}${LIGHT}
  attribute vec4 spot,feel; attribute vec3 way; varying vec2 vUv; varying vec4 vC; varying vec3 vAt,vWay;
  void main(){
    vec2 q=position.xy; float co=cos(feel.x),si=sin(feel.x);
    vec4 mv=viewMatrix*vec4(spot.xyz,1.); mv.xy+=vec2(q.x*co-q.y*si,q.x*si+q.y*co)*spot.w;
    vec3 c=uMid*.8+uTop*.4+uLow*.45+uHaze*.5;
    for(int i=-1;i<=1;i++){ vec3 l=lampAt(way,float(i)); float d2=dot(l,l); c+=uLampHue*(uLampPower/(d2+26.)*.62*smoothstep(-.06,.4,l.y/sqrt(d2))); }
    vec3 b=uTailAt-spot.xyz; c+=vec3(1.,.05,.02)*(uTail*feel.z/(dot(b,b)+.6));
    vec3 h=spot.xyz-uHeadAt; float hd=length(h); c+=vec3(1.,.95,.84)*(uHead*.5*pow(smoothstep(.8,1.,dot(h/hd,uHeadDir)),3.)/(hd*hd+30.));
    c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.62)*.86;
    // whatever comes right up to the lens gives way
    vC=vec4(c,feel.y*smoothstep(.7,2.6,-mv.z)); vUv=q*.5+.5; vAt=spot.xyz; vWay=way;
    gl_Position=projectionMatrix*mv; }`,
  fragment: /* glsl */ `uniform sampler2D uPuff; varying vec2 vUv; varying vec4 vC; varying vec3 vAt,vWay;
  void main(){ vec4 t=texture2D(uPuff,vUv); float a=t.a*vC.a; if(a<.003) discard; gl_FragColor=vec4(air(vC.rgb*(.55+.75*t.g),vAt,vWay),a); }`,
}
/** The mask in the picture's fourth channel is somebody else's (see look.ts): smoke leaves it alone. */
const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const

const BOX = [20, 8, 24] as const

export function buildAir(baked: Baked, { puffs, drops, marks }: { puffs: number; drops: number; marks: number }) {
  const group = new THREE.Group()
  group.matrixAutoUpdate = false

  // ── Smoke and spray ──
  const quad = new THREE.PlaneGeometry(2, 2)
  const g = new THREE.InstancedBufferGeometry()
  g.index = quad.index
  g.setAttribute('position', quad.attributes.position)
  const own = (name: string, n: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(puffs * n), n)
    a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  }
  const spot = own('spot', 4), way = own('way', 3), feel = own('feel', 4)
  const smoke = new THREE.Mesh(g, lit({ vertex: SMOKE.vertex, fragment: SMOKE.fragment, uniforms: { uPuff: { value: baked.puff } }, defines: { LAMPS: 1 } }, OVER))
  smoke.frustumCulled = smoke.visible = false
  smoke.renderOrder = 6
  const all: Puff[] = Array.from({ length: puffs }, () => ({ on: false, age: 0, life: 1, at: [0, 0, 0], v: [0, 0, 0], from: 0, to: 1, turn: 0, spin: 0, thick: 0, spray: false }))
  let next = 0
  const puff = (p: Omit<Puff, 'on' | 'age' | 'turn' | 'spin'>) => {
    Object.assign(all[next], p, { on: true, age: 0, turn: Math.random() * 6.3, spin: (Math.random() - 0.5) * 1.6 })
    next = (next + 1) % puffs
  }

  // ── Rubber on the road: a ribbon that ends where a new one begins ──
  const line = new THREE.BufferGeometry()
  const points = new THREE.BufferAttribute(new Float32Array(marks * 6), 3).setUsage(THREE.DynamicDrawUsage)
  const looks = new THREE.BufferAttribute(new Float32Array(marks * 6), 3).setUsage(THREE.DynamicDrawUsage)
  const joins = new THREE.BufferAttribute(new Uint16Array(marks * 6), 1).setUsage(THREE.DynamicDrawUsage)
  line.setAttribute('position', points)
  line.setAttribute('look', looks)
  line.setIndex(joins)
  const rubber = new THREE.Mesh(
    line,
    lit(
      {
        vertex: 'attribute vec3 look; varying vec3 vL; varying vec3 vAt; void main(){ vL=look; vAt=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        // It left itself on the road, black, and on both sides of that the line of water it pushed away.
        fragment: /* glsl */ `varying vec3 vL,vAt; void main(){ float x=abs(vL.x); float core=smoothstep(.8,.62,x); float rib=.66+.34*smoothstep(.16,.3,abs(fract(vL.x*2.9)-.5));
          float skip=.74+.26*noise(vec2(vL.y*3.1,vL.x*2.)); float rim=smoothstep(.66,.8,x)*smoothstep(1.,.86,x)*(.35+.65*noise(vec2(vL.y*9.,vL.x)));
          float a=clamp(vL.z*max(core*rib*skip*1.15,rim*.55),0.,.96); vec3 c=mix(vec3(.0012,.0012,.0015),uLampHue*.05+uMid*.16,rim*(1.-core)); gl_FragColor=vec4(air(c,vAt,vec3(0.)),a); }`,
      },
      { ...OVER, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 },
    ),
  )
  rubber.frustumCulled = rubber.visible = false
  rubber.renderOrder = 3
  let laid = 0
  let pen: { s: number; i: number } | null = null
  const here = [0, 0, 0]
  const lay = (s: number, side: number, half: number, dark: number, turn: number) => {
    const i = laid % marks
    for (const e of [-1, 1]) {
      const k = i * 2 + (e > 0 ? 1 : 0)
      place(s - Math.sin(turn) * e * half, side + Math.cos(turn) * e * half, 0.012, here)
      points.setXYZ(k, here[0], here[1], here[2])
      looks.setXYZ(k, e, s, dark)
    }
    // Only joined to the one before it if the tyre never let go in between.
    const a = pen && laid - 1 === pen.i ? ((laid - 1) % marks) * 2 : i * 2
    const b = i * 2
    joins.array.set(a === b || i === 0 ? [b, b, b, b, b, b] : [a, a + 1, b, b, a + 1, b + 1], i * 6)
    // The oldest gives up its place.
    const after = ((i + 1) % marks) * 6
    joins.array.fill(0, after, after + 6)
    points.needsUpdate = looks.needsUpdate = joins.needsUpdate = true
    pen = { s, i: laid++ }
    line.setDrawRange(0, Math.min(laid, marks) * 6)
    rubber.visible = true
  }

  // ── The drizzle: a box of it goes with the lens ──
  const drop = new THREE.InstancedBufferGeometry()
  drop.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3))
  drop.setIndex([0, 1, 2, 0, 2, 3])
  drop.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: drops * 3 }, () => Math.random()), 3))
  const fall = { uFall: { value: new THREE.Vector3() }, uTrail: { value: new THREE.Vector3(0, -0.2, 0) } }
  const rain = new THREE.Mesh(
    drop,
    lit(
      {
        vertex: /* glsl */ `attribute vec3 seed; uniform vec3 uFall,uTrail; varying float vA; varying vec2 vQ;
        void main(){ vec3 box=vec3(${BOX.map((v) => v.toFixed(1)).join()}); vec3 p=fract(seed+(uFall-cameraPosition)/box)*box-box*.5; float d=length(p);
          vec3 m=p+uTrail*.5; vec3 w=cross(normalize(uTrail),normalize(m)); w=normalize(w+1e-5)*(.0022+.0009*d);
          vQ=position.xy; vA=smoothstep(.6,2.2,d)*smoothstep(12.,5.,d)/(1.+length(uTrail)*1.6);
          gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p+uTrail*position.y+w*position.x*2.,1.); }`,
        uniforms: fall,
        fragment: 'varying float vA; varying vec2 vQ; void main(){ float a=vA*.5*(1.-abs(vQ.x*2.))*(1.-abs(vQ.y*2.-1.)); gl_FragColor=vec4(uMid*1.3+uTop*.6+uLampHue*.5,a); }',
      },
      OVER,
    ),
  )
  rain.frustumCulled = false
  rain.renderOrder = 7
  rain.visible = drops > 0
  drop.instanceCount = drops
  group.add(rubber, smoke, rain)

  let owed = 0
  let mist = 0
  const eye = new THREE.Vector3()
  return {
    group,
    step(r: Readonly<Riding>, dt: number, lens: readonly number[]) {
      // ── What the rear tyre does ──
      const slide = Math.abs(r.slip)
      if (slide > 0.24 && (r.v > 1.2 || r.slip > 0)) {
        const dark = clamp((slide - 0.2) * 1.7, 0, 1) * (r.slip > 0 ? 0.8 : 1)
        if (!pen || Math.abs(r.s - pen.s) > 0.2) lay(r.s, r.side, 0.1, dark, r.yaw * 0.6)
      } else pen = null
      owed = slide > 0.3 && (r.v > 2 || r.slip > 0.3) ? Math.min(6, owed + dt * 120 * slide * (r.slip < 0 ? clamp(r.v / 16, 0.25, 1) : 0.85)) : 0
      while (owed >= 1) {
        owed--
        // Dragged along by a locked wheel, thrown back by one that spins.
        const carried = r.slip < 0 ? r.v * 0.82 : -2.5 - Math.random() * 3
        const big = 0.9 + Math.random() * 0.8
        puff({ at: [r.side + (Math.random() - 0.5) * 0.16, 0.08, r.s - 0.1 - Math.random() * 0.3], v: [(Math.random() - 0.5) * 1.5, 0.5 + Math.random() * 0.9, carried * (0.75 + Math.random() * 0.35)], life: 1.2 + Math.random() * 1.2, from: 0.2, to: big * (0.9 + slide * 0.7), thick: 0.42 + 0.34 * slide, spray: false })
      }
      // ── And both of them on a wet road ──
      mist = r.v > 11 && slide < 0.5 ? Math.min(4, mist + dt * (8 + r.v * 1.05)) : 0
      while (mist >= 1) {
        mist--
        const front = Math.random() < 0.3
        puff({ at: [r.side + (Math.random() - 0.5) * 0.14, 0.1, r.s + (front ? 1.2 : -0.25)], v: [(Math.random() - 0.5) * (1 + r.v * 0.02), 0.7 + Math.random() * (0.8 + r.v * 0.03), r.v * (0.3 + Math.random() * 0.3)], life: 0.3 + Math.random() * 0.35, from: 0.07, to: 0.3 + r.v * 0.009, thick: 0.03 + r.v * 0.0009, spray: true })
      }

      // ── Everything in the air ──
      let n = 0
      for (const p of all) {
        if (!p.on) continue
        p.age += dt
        const t = p.age / p.life
        if (t >= 1) {
          p.on = false
          continue
        }
        const drag = Math.exp(-(p.spray ? 3.2 : 1.7) * dt)
        p.v[0] *= drag
        p.v[2] *= drag
        p.v[1] += ((p.spray ? -1.4 : 0.35) - p.v[1] * 0.9) * dt
        p.turn += p.spin * dt
        for (let k = 0; k < 3; k++) p.at[k] += p.v[k] * dt
        const size = p.from + (p.to - p.from) * (1 - (1 - t) ** 2.8)
        const up = Math.max(p.at[1], size * 0.45)
        place(p.at[2], p.at[0], up, here)
        spot.setXYZW(n, here[0], up, here[2], size)
        way.setXYZ(n, p.at[0], up, p.at[2])
        feel.setXYZW(n, p.turn, p.thick * Math.min(1, t * 9) * (1 - t) ** 1.3, p.spray ? 0.25 : 0.34, 0)
        n++
      }
      g.instanceCount = n
      smoke.visible = n > 0
      spot.needsUpdate = way.needsUpdate = feel.needsUpdate = true

      // ── The drizzle ──
      if (drops) {
        const moved = dt > 0 ? [(lens[0] - eye.x) / dt, (lens[1] - eye.y) / dt, (lens[2] - eye.z) / dt] : [0, 0, 0]
        const jump = Math.hypot(...moved) > 90
        eye.set(lens[0], lens[1], lens[2])
        const wind = [0.9, -7.2, 0.4]
        fall.uFall.value.x = (fall.uFall.value.x + wind[0] * dt) % BOX[0]
        fall.uFall.value.y = (fall.uFall.value.y + wind[1] * dt) % BOX[1]
        fall.uFall.value.z = (fall.uFall.value.z + wind[2] * dt) % BOX[2]
        // As long as the lens is open: what it saw go by in a fortieth of a second.
        if (!jump) fall.uTrail.value.set(wind[0] - moved[0], wind[1] - moved[1], wind[2] - moved[2]).multiplyScalar(1 / 42)
      }
    },
    /** A clean road again. */
    clear() {
      all.forEach((p) => (p.on = false))
      laid = 0
      pen = null
      smoke.visible = rubber.visible = false
      joins.array.fill(0)
    },
  }
}
export type Airs = ReturnType<typeof buildAir>
