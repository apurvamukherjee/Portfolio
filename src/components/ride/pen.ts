/**
 * Everything along the ride is drawn once, in ink, and then only moved. A `Drawing` is measured in the
 * ride's own units with 0 0 on the ground; `raster` turns it into the picture that is moved about.
 */

export const INK = '#0b0a0d'
export const SLAB = 'Rockwell, Rokkitt, "Roboto Slab", Georgia, serif'
export const TYPE = '"JetBrains Mono", ui-monospace, Menlo, monospace'
export const SANS = 'Poppins, "Helvetica Neue", Arial, sans-serif'
export const HAND = '"Comic Neue", "Bradley Hand", "Segoe Print", "Marker Felt", cursive'

type Paint = string | CanvasGradient | CanvasPattern

interface Words {
  size: number
  font?: string
  weight?: number
  align?: CanvasTextAlign
  /** Letter spacing, in units. */
  gap?: number
  ink?: number
}

export class Pen {
  readonly c: CanvasRenderingContext2D
  constructor(c: CanvasRenderingContext2D) {
    this.c = c
    c.lineJoin = 'round'
    c.lineCap = 'round'
  }

  fill(d: string, paint: Paint, alpha = 1) {
    const { c } = this
    c.globalAlpha = alpha
    c.fillStyle = paint
    c.fill(new Path2D(d), 'evenodd')
    c.globalAlpha = 1
  }

  line(d: string, paint: Paint, width: number, alpha = 1) {
    const { c } = this
    c.globalAlpha = alpha
    c.strokeStyle = paint
    c.lineWidth = width
    c.stroke(new Path2D(d))
    c.globalAlpha = 1
  }

  /** A flat shape with the ink line round it that everything on this site has. */
  shape(d: string, paint: Paint, width = 3.5) {
    this.line(d, INK, width * 2)
    this.fill(d, paint)
  }

  box(x: number, y: number, w: number, h: number, paint: Paint, width = 3.5) {
    this.shape(`M${x} ${y}h${w}v${h}h${-w}Z`, paint, width)
  }

  words(text: string, x: number, y: number, paint: Paint, { size, font = SANS, weight = 700, align = 'center', gap = 0, ink = 0 }: Words) {
    const { c } = this
    c.font = `${weight} ${size}px ${font}`
    c.textAlign = 'left'
    c.textBaseline = 'alphabetic'
    const widths = [...text].map((ch) => c.measureText(ch).width)
    const whole = gap ? widths.reduce((n, w) => n + w + gap, -gap) : c.measureText(text).width
    let at = align === 'center' ? x - whole / 2 : align === 'right' ? x - whole : x
    const put = (s: string) => {
      if (ink) {
        c.strokeStyle = INK
        c.lineWidth = ink * 2
        c.strokeText(s, at, y)
      }
      c.fillStyle = paint
      c.fillText(s, at, y)
    }
    if (!gap) return put(text)
    ;[...text].forEach((ch, i) => {
      put(ch)
      at += widths[i] + gap
    })
  }

  /** Light: added to what is under it, never covering it. */
  glow(x: number, y: number, r: number, colour: string, alpha = 1, squash = 1) {
    const { c } = this
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = alpha
    c.translate(x, y)
    c.scale(1, squash)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, colour)
    g.addColorStop(0.4, fade(colour, 0.36))
    g.addColorStop(1, fade(colour, 0))
    c.fillStyle = g
    c.fillRect(-r, -r, r * 2, r * 2)
    c.restore()
  }

  at(x: number, y: number, draw: () => void, scale: number | [number, number] = 1, turn = 0) {
    const { c } = this
    c.save()
    c.translate(x, y)
    if (turn) c.rotate((turn * Math.PI) / 180)
    if (Array.isArray(scale)) c.scale(...scale)
    else c.scale(scale, scale)
    draw()
    c.restore()
  }

  /** Top to bottom, from y0 to y1. */
  down(y0: number, y1: number, ...stops: [number, string][]) {
    const g = this.c.createLinearGradient(0, y0, 0, y1)
    stops.forEach(([at, colour]) => g.addColorStop(at, colour))
    return g
  }
}

/** A #rrggbb colour, see-through. */
export const fade = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1, 7), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`
}

export const mix = (a: string, b: string, t: number) => {
  const [x, y] = [a, b].map((h) => parseInt(h.slice(1), 16))
  const part = (shift: number) => Math.round(((x >> shift) & 255) * (1 - t) + ((y >> shift) & 255) * t)
  return `#${((part(16) << 16) | (part(8) << 8) | part(0)).toString(16).padStart(6, '0')}`
}

/** The same "random" on every visit. */
export function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export interface Drawing {
  /** The corner and size of the paper, in units, round a 0 0 that stands on the ground. */
  x: number
  y: number
  w: number
  h: number
  draw: (p: Pen) => void
}

export interface Sprite {
  img: HTMLCanvasElement
  x: number
  y: number
  w: number
  h: number
}

export function blank(w: number, h: number) {
  const img = document.createElement('canvas')
  img.width = Math.max(1, Math.ceil(w))
  img.height = Math.max(1, Math.ceil(h))
  return img
}

/** `perUnit` is how many pixels of the picture one unit gets. */
export function raster({ x, y, w, h, draw }: Drawing, perUnit: number): Sprite {
  const img = blank(w * perUnit, h * perUnit)
  const c = img.getContext('2d')!
  c.scale(img.width / w, img.height / h)
  c.translate(-x, -y)
  draw(new Pen(c))
  return { img, x, y, w, h }
}
