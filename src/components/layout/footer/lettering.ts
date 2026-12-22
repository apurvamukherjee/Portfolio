/**
 * The footer's APURVA, drawn from numbers instead of a font: every letter is an outline computed
 * for the width and height it is given. That is what lets the name fill any screen edge to edge,
 * and lets a letter grow taller under the cursor while its strokes keep their weight.
 */

export interface Letter {
  char: string
  x: number
  w: number
}

export interface Lettering {
  letters: Letter[]
  /** Width of an upright stroke; the other strokes are measured from it. */
  stem: number
}

type Draw = (x: number, w: number, top: number, base: number, stem: number) => string

const n = (v: number) => Math.round(v * 100) / 100
const M = (x: number, y: number) => `M${n(x)} ${n(y)}`
const L = (x: number, y: number) => `L${n(x)} ${n(y)}`
const C = (r: number, x: number, y: number, sweep = 1) => `A${n(r)} ${n(r)} 0 0 ${sweep} ${n(x)} ${n(y)}`

/** Flat top of the A and flat foot of the V, in stems. */
const APEX = 1.16
/** How thick a diagonal is, measured along the line of writing, in stems. */
const DIAGONAL = 1.1

/** Where the two inner edges of an A (or V) meet, as a share of its height from the open end. */
function meeting(w: number, stem: number) {
  return (w / 2 - DIAGONAL * stem) / ((w - APEX * stem) / 2)
}

const A: Draw = (x, w, top, base, stem) => {
  const h = base - top
  const a = APEX * stem
  const th = DIAGONAL * stem
  const run = (w - a) / 2
  const bar = Math.min(stem * 0.62, h * 0.17)
  const barTop = top + h * 0.665
  const edge = (y: number) => (run * (base - y)) / h + th
  const tip = base - h * meeting(w, stem)
  const under = barTop + bar
  return [
    M(x + run, top), L(x + run + a, top), L(x + w, base), L(x + w - th, base),
    L(x + w - edge(under), under), L(x + edge(under), under), L(x + th, base), L(x, base), 'Z',
    tip < barTop ? M(x + w / 2, tip) + L(x + w - edge(barTop), barTop) + L(x + edge(barTop), barTop) + 'Z' : '',
  ].join('')
}

const V: Draw = (x, w, top, base, stem) => {
  const h = base - top
  const a = APEX * stem
  const th = DIAGONAL * stem
  const run = (w - a) / 2
  const tip = top + h * meeting(w, stem)
  return [M(x, top), L(x + th, top), L(x + w / 2, tip), L(x + w - th, top), L(x + w, top), L(x + run + a, base), L(x + run, base), 'Z'].join('')
}

/** The closed bowl's counter, shared by P and R. */
function counter(x: number, w: number, top: number, bowl: number, stem: number, bar: number) {
  const y0 = top + bar
  const y1 = top + bowl - bar
  const right = x + w - stem
  const r = Math.max(0, Math.min((y1 - y0) / 2, (w - 2 * stem) * 0.9))
  return M(x + stem, y0) + L(right - r, y0) + C(r, right, y0 + r) + L(right, y1 - r) + C(r, right - r, y1) + L(x + stem, y1) + 'Z'
}

const P: Draw = (x, w, top, base, stem) => {
  const h = base - top
  const bowl = h * 0.66
  const bar = Math.min(stem * 0.74, h * 0.2)
  const r = Math.min(bowl / 2, w * 0.56)
  return [
    M(x, top), L(x + w - r, top), C(r, x + w, top + r), L(x + w, top + bowl - r), C(r, x + w - r, top + bowl),
    L(x + stem, top + bowl), L(x + stem, base), L(x, base), 'Z',
    counter(x, w, top, bowl, stem, bar),
  ].join('')
}

const R: Draw = (x, w, top, base, stem) => {
  const h = base - top
  const bowl = h * 0.6
  const bar = Math.min(stem * 0.7, h * 0.18)
  const r = Math.min(bowl / 2, w * 0.5)
  const right = x + w * 0.97
  // The bowl's curve stops partway round and the leg leaves from there.
  const turn = 0.95
  const cx = right - r
  const cy = top + bowl - r
  const leg = DIAGONAL * stem * 1.04
  return [
    M(x, top), L(cx, top), C(r, right, top + r), L(right, cy), C(r, cx + r * Math.cos(turn), cy + r * Math.sin(turn)),
    L(x + w, base), L(x + w - leg, base), L(x + w * 0.5, top + bowl), L(x + stem, top + bowl), L(x + stem, base), L(x, base), 'Z',
    counter(x, w * 0.97, top, bowl, stem, bar),
  ].join('')
}

const U: Draw = (x, w, top, base, stem) => {
  const h = base - top
  const R0 = Math.min(w / 2, h * 0.46)
  const r = Math.max(1, Math.min((w - 2 * stem) / 2, R0))
  const floor = base - Math.min(stem * 0.92, h * 0.3)
  return [
    M(x, top), L(x + stem, top), L(x + stem, floor - r), C(r, x + stem + r, floor, 0), L(x + w - stem - r, floor), C(r, x + w - stem, floor - r, 0),
    L(x + w - stem, top), L(x + w, top), L(x + w, base - R0), C(R0, x + w - R0, base), L(x + R0, base), C(R0, x, base - R0), 'Z',
  ].join('')
}

const DRAW: Record<string, Draw> = { A, P, U, R, V }
/** Widths of the letters relative to each other. */
const SHARE: Record<string, number> = { A: 1.16, P: 0.98, U: 1.02, R: 1.06, V: 1.16 }
/** Space between letters, in the same units, but never under MIN_GAP pixels or they run together on a phone. */
const GAP = 0.036
const MIN_GAP = 3.4

/** Spreads the word over `width`, letter by letter, with the V and the last A tucked together. */
export function layOut(word: string, width: number, height: number): Lettering {
  const chars = word.split('')
  // Tall narrow letters (phones) need a lighter stroke, or their counters close up.
  const weight = Math.min(0.375, 0.31 + 0.09 * (width / chars.length / height))
  const tuck = (a: string, b: string) => ((a === 'V' && b === 'A') || (a === 'A' && b === 'V') ? (SHARE.A - APEX * weight) / 2 : 0)
  const gap = Math.max(GAP, (MIN_GAP * chars.length) / width)
  let units = 0
  const starts = chars.map((ch, i) => {
    if (i > 0) units += gap - tuck(chars[i - 1], ch)
    const at = units
    units += SHARE[ch]
    return at
  })
  const unit = width / units
  return {
    stem: weight * unit,
    letters: chars.map((char, i) => ({ char, x: starts[i] * unit, w: SHARE[char] * unit })),
  }
}

/** One letter's outline as SVG path data (fill rule: evenodd), standing on `base`. */
export function outline(letter: Letter, top: number, base: number, stem: number): string {
  return DRAW[letter.char](letter.x, letter.w, top, base, stem)
}
