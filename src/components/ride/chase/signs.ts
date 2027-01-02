import * as THREE from 'three'
import { SANS, SLAB, TYPE } from '../pen'
import { flat, FLAT } from './houses'
import { world } from './shade'
import { headingAt, place } from './way'

/** Everything he made, in neon. They are drawn once on one big sheet and hung along the road. */

interface Look {
  text: string
  under?: string
  ink: string
  back: string
  font: string
  /** Letters over each other, for signs that stick out. */
  tall?: boolean
  /** Only the letters, with the sky behind. */
  open?: boolean
}
export const SIGNS = {
  redora: { text: 'REDORA', under: 'BOOKS', ink: '#ffcf87', back: '#12352b', font: SLAB },
  redoraTall: { text: 'BOOKS', ink: '#ffb54d', back: '#16241d', font: SLAB, tall: true },
  novelty: { text: 'NOVELTY', ink: '#ff5f9a', back: '#1c1030', font: SANS, tall: true },
  lastDistrict: { text: 'LAST DISTRICT', under: 'NOW SHOWING', ink: '#b8281e', back: '#fff0cf', font: SLAB },
  kettle: { text: 'KETTLE', under: 'TEA ROOM', ink: '#ffc24d', back: '#3a1a10', font: SLAB },
  kettleTall: { text: 'KETTLE', ink: '#ff8a3c', back: '#2a120c', font: SLAB, tall: true },
  zenith: { text: 'ZENITH', ink: '#63ffb4', back: '#07181a', font: SANS, open: true },
  zenithTall: { text: 'GYM 24H', ink: '#4dffd0', back: '#07181a', font: SANS, tall: true },
  monopolis: { text: 'MONOPOLIS', under: 'BANK', ink: '#e9d9a4', back: '#1d1a33', font: SLAB },
  keystrike: { text: 'KEYSTRIKE', ink: '#ff6ad0', back: '#200a24', font: SANS },
  keystrikeTall: { text: 'PIANO BAR', ink: '#ff4fb8', back: '#200a24', font: SANS, tall: true },
  fitcart: { text: 'FITCART', under: 'MARKET', ink: '#fff3d0', back: '#8a2a1a', font: SLAB },
  parley: { text: 'PARLEY', ink: '#fff6e6', back: '#a51d18', font: SANS },
  hotel: { text: 'HOTEL 25', ink: '#ff6a55', back: '#160a0e', font: SLAB, open: true },
  hotelTall: { text: 'HOTEL', ink: '#ff5648', back: '#1a0c10', font: SLAB, tall: true },
  spency: { text: 'SPENCY', under: 'MONEY CHANGERS', ink: '#eafff3', back: '#17704f', font: SANS },
  visor: { text: 'VISOR', under: 'the notch gets a job', ink: '#f2f5ff', back: '#101a3a', font: SANS },
  lifeos: { text: 'LIFEOS', under: 'nine trackers in one', ink: '#1d2a24', back: '#efe4cc', font: SANS },
  voidline: { text: 'VOIDLINE', ink: '#7cc4ff', back: '#0a1020', font: TYPE, tall: true },
  learnmo: { text: 'LEARNMO', ink: '#dff2ff', back: '#14506a', font: SANS },
  kiwami: { text: 'KIWAMI', ink: '#ffd9c2', back: '#5a1414', font: TYPE },
  frost: { text: 'FROST', ink: '#9fe8ff', back: '#0c2030', font: SANS, tall: true },
} satisfies Record<string, Look>
export type SignName = keyof typeof SIGNS

/** Lit from behind, not neon. */
const PAPER = ['#fff0cf', '#efe4cc']
const SHEET = 2048
interface Cut { x: number; y: number; w: number; h: number }

function drawSheet(scale: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SHEET * scale
  const c = canvas.getContext('2d')!
  c.scale(scale, scale)
  c.fillStyle = '#000'
  c.fillRect(0, 0, SHEET, SHEET)
  const cuts = {} as Record<SignName, Cut>
  let x = 0, y = 0, deep = 0
  const names = (Object.keys(SIGNS) as SignName[]).sort((a, b) => Number('tall' in SIGNS[b]) - Number('tall' in SIGNS[a]))
  for (const name of names) {
    const look: Look = SIGNS[name]
    const [w, h] = look.tall ? [150, 40 + look.text.length * 104] : [500, 160]
    if (x + w > SHEET) [x, y, deep] = [0, y + deep + 8, 0]
    cuts[name] = { x, y, w, h }
    deep = Math.max(deep, h)
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    const neon = !PAPER.includes(look.back)
    if (!look.open) {
      c.fillStyle = look.back
      c.fillRect(0, 0, w, h)
      c.strokeStyle = look.ink
      c.globalAlpha = 0.75
      c.lineWidth = 5
      if (neon) { c.shadowColor = look.ink; c.shadowBlur = 14 * scale }
      c.strokeRect(9, 9, w - 18, h - 18)
      c.globalAlpha = 1
    }
    const words = (text: string, at: [number, number], size: number, wide: number, weight = 800) => {
      c.font = `${weight} ${size}px ${look.font}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const long = c.measureText(text).width
      c.save()
      c.translate(...at)
      c.scale(Math.min(1, wide / long), 1)
      c.fillStyle = look.ink
      if (neon) { c.shadowColor = look.ink; c.shadowBlur = 26 * scale; c.fillText(text, 0, 0); c.shadowBlur = 9 * scale }
      c.fillText(text, 0, 0)
      if (neon) {
        // the tube itself, nearly white
        c.shadowBlur = 0
        c.globalAlpha = 0.55
        c.strokeStyle = '#fff'
        c.lineWidth = 2
        c.strokeText(text, 0, 0)
      }
      c.restore()
    }
    if (look.tall) [...look.text].forEach((l, i) => words(l, [w / 2, 74 + i * 104], 98, 110))
    else {
      words(look.text, [w / 2, look.under ? 66 : 84], look.under ? 88 : 112, w - 60)
      if (look.under) words(look.under, [w / 2, 128], 32, w - 90, 600)
    }
    c.restore()
    x += w + 8
  }
  return { canvas, cuts }
}

export interface Hung {
  sign: SignName
  s: number
  side: number
  /** The middle of it. */
  up: number
  /** How high it is; its width follows. */
  high: number
  /** Flat on the wall, or sticking out towards him. */
  out?: boolean
  flicker?: boolean
}

export function hangSigns(hung: Hung[], scale: number) {
  const { canvas, cuts } = drawSheet(scale)
  const sheet = new THREE.CanvasTexture(canvas)
  sheet.colorSpace = THREE.SRGBColorSpace
  sheet.anisotropy = 8
  const pos: number[] = [], way: number[] = [], uv: number[] = [], look: number[] = [], idx: number[] = []
  for (const { sign, s, side, up, high, out, flicker } of hung) {
    const cut = cuts[sign]
    const wide = (high * cut.w) / cut.h
    const faces: [number, number, number][][] = []
    const toRoad = side < 6 ? 1 : -1
    if (out) {
      const [a, b] = [side, side + toRoad * wide]
      const [l, r] = [Math.min(a, b), Math.max(a, b)]
      faces.push([[l, up - high / 2, s], [r, up - high / 2, s], [r, up + high / 2, s], [l, up + high / 2, s]])
      faces.push([[r, up - high / 2, s + 0.22], [l, up - high / 2, s + 0.22], [l, up + high / 2, s + 0.22], [r, up + high / 2, s + 0.22]])
    } else {
      // On the left wall the words run with the road, on the right against it.
      const d = (wide / 2) * toRoad
      faces.push([[side, up - high / 2, s - d], [side, up - high / 2, s + d], [side, up + high / 2, s + d], [side, up + high / 2, s - d]])
    }
    for (const f of faces) {
      const base = pos.length / 3
      f.forEach((p, i) => {
        pos.push(...(place(p[2], p[0], p[1], [0, 0, 0]) as number[]))
        way.push(...p)
        uv.push((cut.x + (i === 1 || i === 2 ? cut.w : 0)) / SHEET, 1 - (cut.y + (i < 2 ? cut.h : 0)) / SHEET)
        look.push('open' in SIGNS[sign] ? 1 : 0, flicker ? s : 0, PAPER.includes(SIGNS[sign].back) ? 0.18 : 1)
      })
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('look', new THREE.Float32BufferAttribute(look, 3))
  g.setIndex(idx)
  const material = new THREE.ShaderMaterial({
    uniforms: { ...world, ...flat, uSheet: { value: sheet } },
    vertexShader: `${FLAT} attribute vec3 way; attribute vec3 look; varying vec2 vUv; varying vec3 vLook; varying vec3 vAt; void main(){ vUv=uv; vLook=look; vAt=position; gl_Position=stand(position,way); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSheet; uniform float uTime,uFog,uFlat; uniform vec3 uHaze; varying vec2 vUv; varying vec3 vAt,vLook;
      void main(){ vec3 c=texture2D(uSheet,vUv).rgb; float l=max(c.r,max(c.g,c.b)); if(vLook.x>.5&&l<.03) discard;
        float on=vLook.y==0.?1.:mix(.25,1.,step(.12,fract(sin(floor(uTime*11.)+vLook.y)*437.5)+step(.35,fract(uTime*.13+vLook.y*.37))));
        c*=(.5+3.4*l*l*vLook.z)*on; float far=length(vAt-cameraPosition);
        if(uFlat==0.) c=mix(c,uHaze,1.-exp(-pow(far*uFog*.72,1.25)));
        gl_FragColor=vec4(c,1.); }`,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  const mesh = new THREE.Mesh(g, material)
  mesh.matrixAutoUpdate = false
  mesh.frustumCulled = false
  void headingAt
  return { mesh, sheet, wideOf: (sign: SignName, high: number) => (high * cuts[sign].w) / cuts[sign].h }
}
