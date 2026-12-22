/**
 * Wet dye in shallow water, on a small grid: a cut-down fluid solver, so colour poured in one place
 * is carried on as one connected current instead of fading where it was dropped.
 *
 * Every cell holds how wet it is and which ink is there. Inks sit on a loop, and a cell stores its
 * place on it as a point on a circle, so where two inks meet they run through the ones between them
 * by the short way round and marble, rather than mixing to grey.
 */
export class Dye {
  readonly cols: number
  readonly rows: number
  wet: Float32Array
  inkX: Float32Array
  inkY: Float32Array
  private u: Float32Array
  private v: Float32Array
  private p: Float32Array
  private div: Float32Array
  private curl: Float32Array
  private spare: [Float32Array, Float32Array]

  constructor(cols: number, rows: number) {
    this.cols = cols
    this.rows = rows
    const make = () => new Float32Array(cols * rows)
    this.wet = make()
    this.inkX = make()
    this.inkY = make()
    this.u = make()
    this.v = make()
    this.p = make()
    this.div = make()
    this.curl = make()
    this.spare = [make(), make()]
  }

  /** Pushes the water at (x, y) by (dx, dy) cells a second and drops `amount` (0 to 1) of an ink there.
      `ink` is a place on the loop, 0 to 1. */
  pour(x: number, y: number, dx: number, dy: number, radius: number, amount: number, ink: number) {
    const { cols, rows, wet, inkX, inkY, u, v } = this
    const ix = Math.cos(ink * 2 * Math.PI)
    const iy = Math.sin(ink * 2 * Math.PI)
    const reach = radius * 2.4
    const x0 = Math.max(1, Math.floor(x - reach))
    const x1 = Math.min(cols - 2, Math.ceil(x + reach))
    const y0 = Math.max(1, Math.floor(y - reach))
    const y1 = Math.min(rows - 2, Math.ceil(y + reach))
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const d = ((i - x) ** 2 + (j - y) ** 2) / (radius * radius)
        const g = Math.exp(-d)
        const k = j * cols + i
        u[k] += dx * g
        v[k] += dy * g
        if (!amount) continue
        const add = Math.min(1, amount * g * 1.6)
        // A dry cell takes the new ink whole; a wet one is pushed toward it.
        const take = wet[k] < 0.02 ? 1 : add
        wet[k] += (1 - wet[k]) * add
        inkX[k] += (ix - inkX[k]) * take
        inkY[k] += (iy - inkY[k]) * take
      }
    }
  }

  /** Pushes water outward from a point, like something dropped into it. */
  burst(x: number, y: number, radius: number, power: number) {
    const { cols, rows, u, v } = this
    const reach = radius * 2.4
    for (let j = Math.max(1, Math.floor(y - reach)); j <= Math.min(rows - 2, y + reach); j++) {
      for (let i = Math.max(1, Math.floor(x - reach)); i <= Math.min(cols - 2, x + reach); i++) {
        const dx = i - x
        const dy = j - y
        const r = Math.hypot(dx, dy) / radius
        const g = r * Math.exp(-r * r) * power
        const len = Math.hypot(dx, dy) || 1
        u[j * cols + i] += (dx / len) * g
        v[j * cols + i] += (dy / len) * g
      }
    }
  }

  /** Moves everything on by `dt` seconds. `dry` is how much wetness goes in a second: a fixed amount,
      not a share, so a pool shrinks in from its edges and keeps its full colour until then. Returns whether anything is still wet. */
  step(dt: number, dry: number): boolean {
    this.swirl(dt)
    this.flow(dt)
    this.settle()
    this.carry(dt)
    const { wet } = this
    const loss = dry * dt
    let any = false
    for (let k = 0; k < wet.length; k++) {
      if (wet[k] > loss) {
        wet[k] -= loss
        any = true
      } else wet[k] = 0
    }
    return any
  }

  /** Gives back the small curls that a grid this coarse smears away. */
  private swirl(dt: number) {
    const { cols, rows, u, v, curl } = this
    for (let j = 1; j < rows - 1; j++) {
      for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i
        curl[k] = (v[k + 1] - v[k - 1] - u[k + cols] + u[k - cols]) * 0.5
      }
    }
    const force = 14 * dt
    for (let j = 2; j < rows - 2; j++) {
      for (let i = 2; i < cols - 2; i++) {
        const k = j * cols + i
        const gx = Math.abs(curl[k + 1]) - Math.abs(curl[k - 1])
        const gy = Math.abs(curl[k + cols]) - Math.abs(curl[k - cols])
        const s = (force * curl[k]) / (Math.sqrt(gx * gx + gy * gy) + 1e-3)
        u[k] += gy * s
        v[k] -= gx * s
      }
    }
  }

  private flow(dt: number) {
    const [a, b] = this.spare
    const drag = Math.exp(-0.9 * dt)
    this.trace(this.u, a, dt, drag)
    this.trace(this.v, b, dt, drag)
    this.spare = [this.u, this.v]
    this.u = a
    this.v = b
  }

  /** Makes the flow neither gather nor thin out anywhere, which is what turns pushes into eddies. */
  private settle() {
    const { cols, rows, u, v, p, div } = this
    for (let j = 1; j < rows - 1; j++) {
      for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i
        div[k] = (u[k + 1] - u[k - 1] + v[k + cols] - v[k - cols]) * 0.5
        p[k] *= 0.8
      }
    }
    // Five over-relaxed passes settle further than ten plain ones.
    for (let pass = 0; pass < 5; pass++) {
      for (let j = 1; j < rows - 1; j++) {
        for (let i = 1; i < cols - 1; i++) {
          const k = j * cols + i
          p[k] += ((p[k - 1] + p[k + 1] + p[k - cols] + p[k + cols] - div[k]) * 0.25 - p[k]) * 1.6
        }
      }
      for (let i = 0; i < cols; i++) {
        p[i] = p[i + cols]
        p[(rows - 1) * cols + i] = p[(rows - 2) * cols + i]
      }
      for (let j = 0; j < rows; j++) {
        p[j * cols] = p[j * cols + 1]
        p[j * cols + cols - 1] = p[j * cols + cols - 2]
      }
    }
    for (let j = 1; j < rows - 1; j++) {
      for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i
        u[k] -= (p[k + 1] - p[k - 1]) * 0.5
        v[k] -= (p[k + cols] - p[k - cols]) * 0.5
      }
    }
  }

  private carry(dt: number) {
    const [a, b] = this.spare
    this.trace(this.wet, a, dt, 1)
    this.trace(this.inkX, b, dt, 1)
    const c = this.wet
    this.trace(this.inkY, c, dt, 1)
    this.spare = [this.inkX, this.inkY]
    this.wet = a
    this.inkX = b
    this.inkY = c
  }

  /** Moves a field along the flow by looking back to where each cell's water came from. */
  private trace(from: Float32Array, to: Float32Array, dt: number, keep: number) {
    const { cols, rows, u, v } = this
    const maxX = cols - 1.001
    const maxY = rows - 1.001
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i
        let x = i - u[k] * dt
        let y = j - v[k] * dt
        x = x < 0 ? 0 : x > maxX ? maxX : x
        y = y < 0 ? 0 : y > maxY ? maxY : y
        const xi = x | 0
        const yi = y | 0
        const fx = x - xi
        const fy = y - yi
        const q = yi * cols + xi
        const top = from[q] + (from[q + 1] - from[q]) * fx
        const low = from[q + cols] + (from[q + cols + 1] - from[q + cols]) * fx
        to[k] = (top + (low - top) * fy) * keep
      }
    }
  }
}
