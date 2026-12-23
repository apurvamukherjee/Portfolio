/** Numbers kept for each ink cell. */
export const INK_STRIDE = 4

/**
 * Wet dye in shallow water, on a small grid: a cut-down fluid solver, so colour poured in one place
 * is carried on as one connected current instead of fading where it was dropped.
 *
 * Inks sit on a loop, and an ink cell stores its place on it as a point on a circle, so where two
 * inks meet they run through the ones between them by the short way round and marble, rather than
 * mixing to grey. That point is scaled by how wet the cell is, so a dry cell has no say in the
 * colour of a wet neighbour.
 */
export class Dye {
  /** The water. */
  readonly cols: number
  readonly rows: number
  /** The ink: wetness (0 to 1), then x and y of its place on the loop times the wetness, then nothing. */
  inkCols: number
  inkRows: number
  ink: Float32Array
  /** Ink cells to a water cell, each way. The ink needs a finer grid than the currents that carry it. */
  private fine = 2
  private u: Float32Array
  private v: Float32Array
  private p: Float32Array
  private div: Float32Array
  private curl: Float32Array
  private spare: [Float32Array, Float32Array]
  private spareInk: Float32Array

  constructor(cols: number, rows: number) {
    this.cols = cols
    this.rows = rows
    this.inkCols = (cols - 1) * this.fine + 1
    this.inkRows = (rows - 1) * this.fine + 1
    const make = () => new Float32Array(cols * rows)
    this.u = make()
    this.v = make()
    this.p = make()
    this.div = make()
    this.curl = make()
    this.spare = [make(), make()]
    this.ink = new Float32Array(this.inkCols * this.inkRows * INK_STRIDE)
    this.spareInk = new Float32Array(this.ink.length)
  }

  /** Keeps only the ink cells that sit on a water cell, for a machine that can't carry them all. */
  coarsen() {
    if (this.fine === 1) return
    const { cols, rows, fine, inkCols, ink } = this
    this.ink = new Float32Array(cols * rows * INK_STRIDE)
    this.spareInk = new Float32Array(this.ink.length)
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = (j * inkCols + i) * fine * INK_STRIDE
        this.ink.set(ink.subarray(k, k + INK_STRIDE), (j * cols + i) * INK_STRIDE)
      }
    }
    this.fine = 1
    this.inkCols = cols
    this.inkRows = rows
  }

  /** Pushes the water at (x, y) by (dx, dy) cells a second and drops `amount` (0 to 1) of an ink there.
      `place` is a place on the loop, 0 to 1. */
  pour(x: number, y: number, dx: number, dy: number, radius: number, amount: number, place: number) {
    const { cols, rows, fine, inkCols, inkRows, u, v, ink } = this
    const reach = radius * 2.4
    for (let j = Math.max(1, Math.floor(y - reach)); j <= Math.min(rows - 2, y + reach); j++) {
      for (let i = Math.max(1, Math.floor(x - reach)); i <= Math.min(cols - 2, x + reach); i++) {
        const g = Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (radius * radius))
        u[j * cols + i] += dx * g
        v[j * cols + i] += dy * g
      }
    }
    if (!amount) return
    const ix = Math.cos(place * 2 * Math.PI)
    const iy = Math.sin(place * 2 * Math.PI)
    const fx = x * fine
    const fy = y * fine
    const far = reach * fine
    const spread = (radius * fine) ** 2
    for (let j = Math.max(0, Math.floor(fy - far)); j <= Math.min(inkRows - 1, fy + far); j++) {
      for (let i = Math.max(0, Math.floor(fx - far)); i <= Math.min(inkCols - 1, fx + far); i++) {
        const add = Math.min(1, amount * Math.exp(-((i - fx) ** 2 + (j - fy) ** 2) / spread) * 1.6)
        const k = (j * inkCols + i) * INK_STRIDE
        ink[k] += (1 - ink[k]) * add
        ink[k + 1] += (ix - ink[k + 1]) * add
        ink[k + 2] += (iy - ink[k + 2]) * add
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
    return this.carry(dt, dry * dt)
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

  /** Moves the ink along the flow, which it reads between the water's cells, and dries it by `loss`. */
  private carry(dt: number, loss: number): boolean {
    const { cols, rows, fine, inkCols, inkRows, u, v, ink: from, spareInk: to } = this
    const maxX = inkCols - 1.001
    const maxY = inkRows - 1.001
    const row = inkCols * INK_STRIDE
    const reach = dt * fine
    let any = false
    let k = 0
    for (let j = 0; j < inkRows; j++) {
      const c = Math.min(rows - 2, (j / fine) | 0) * cols
      const down = j / fine - c / cols
      let u0 = 0
      let v0 = 0
      let u1 = (u[c] + (u[c + cols] - u[c]) * down) * reach
      let v1 = (v[c] + (v[c + cols] - v[c]) * down) * reach
      for (let i = 0; i < inkCols; i++, k += INK_STRIDE) {
        const part = i % fine
        if (part === 0) {
          const next = c + Math.min(cols - 1, i / fine + 1)
          u0 = u1
          v0 = v1
          u1 = (u[next] + (u[next + cols] - u[next]) * down) * reach
          v1 = (v[next] + (v[next + cols] - v[next]) * down) * reach
        }
        let x = i - u0 - ((u1 - u0) * part) / fine
        let y = j - v0 - ((v1 - v0) * part) / fine
        x = x < 0 ? 0 : x > maxX ? maxX : x
        y = y < 0 ? 0 : y > maxY ? maxY : y
        const xi = x | 0
        const yi = y | 0
        const fx = x - xi
        const fy = y - yi
        const q = yi * row + xi * INK_STRIDE
        const r = q + row
        const tl = (1 - fx) * (1 - fy)
        const tr = fx * (1 - fy)
        const bl = (1 - fx) * fy
        const br = fx * fy
        const wet = from[q] * tl + from[q + 4] * tr + from[r] * bl + from[r + 4] * br
        if (wet <= loss) {
          to[k] = to[k + 1] = to[k + 2] = 0
          continue
        }
        any = true
        const left = (wet - loss) / wet
        to[k] = wet - loss
        to[k + 1] = (from[q + 1] * tl + from[q + 5] * tr + from[r + 1] * bl + from[r + 5] * br) * left
        to[k + 2] = (from[q + 2] * tl + from[q + 6] * tr + from[r + 2] * bl + from[r + 6] * br) * left
      }
    }
    this.spareInk = from
    this.ink = to
    return any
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
