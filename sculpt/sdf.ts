/** Solid shapes as distances: below zero is inside. Metres; x to the right, y up, z the way he rides. */
export type Sdf = (x: number, y: number, z: number) => number
export type V3 = [number, number, number]

const { abs, max, min, hypot, sqrt, sin, cos } = Math
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
/** A smooth line through points, [at, value] in order, that never swings past them. */
export const curve = (...pts: [number, number][]) => {
  const n = pts.length
  const d = pts.slice(1).map(([x, y], i) => (y - pts[i][1]) / (x - pts[i][0]))
  const m = pts.map((_, i) => {
    if (i === 0) return d[0]
    if (i === n - 1) return d[n - 2]
    if (d[i - 1] * d[i] <= 0) return 0
    const h0 = pts[i][0] - pts[i - 1][0], h1 = pts[i + 1][0] - pts[i][0]
    const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0
    return (w0 + w1) / (w0 / d[i - 1] + w1 / d[i])
  })
  return (v: number) => {
    if (v <= pts[0][0]) return pts[0][1]
    if (v >= pts[n - 1][0]) return pts[n - 1][1]
    let i = 1
    while (v > pts[i][0]) i++
    const [a, p] = pts[i - 1], [b, q] = pts[i]
    const h = b - a, t = (v - a) / h, t2 = t * t, t3 = t2 * t
    return p * (2 * t3 - 3 * t2 + 1) + m[i - 1] * h * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + m[i] * h * (t3 - t2)
  }
}

export const ball = (c: V3, r: number): Sdf => (x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r
export const egg = (c: V3, r: V3): Sdf => (x, y, z) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]
  const k0 = hypot(a, b, d), k1 = hypot(a / r[0], b / r[1], d / r[2])
  return k1 < 1e-6 ? -min(...r) : (k0 * (k0 - 1)) / k1
}
/** A limb: thick at one end, thin at the other. */
export const limb = (a: V3, b: V3, ra: number, rb: number): Sdf => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]]
    const t = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / dd, 0, 1)
    return hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - mix(ra, rb, t)
  }
}
export const box = (c: V3, h: V3, r = 0): Sdf => (x, y, z) => {
  const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r
  return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r
}
/** Round bar along any line, with flat ends. */
export const rod = (a: V3, b: V3, r: number, soft = 0.002): Sdf => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const l = hypot(...d)
  const n = d.map((v) => v / l) as V3
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]]
    const t = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]
    const u = hypot(p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t) - r + soft
    const v = abs(t - l / 2) - l / 2 + soft
    return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - soft
  }
}
export const ring = (c: V3, r: number, tube: number, axis: 0 | 1 | 2 = 0, squash = 1): Sdf => (x, y, z) => {
  const p = [x - c[0], y - c[1], z - c[2]]
  const u = p[axis]
  const [v, w] = axis === 0 ? [p[1], p[2]] : axis === 1 ? [p[0], p[2]] : [p[0], p[1]]
  return hypot(hypot(v, w) - r, u * squash) - tube
}
/** Outline in the side view: points are [z, y]. */
export const outline = (pts: [number, number][]) => {
  const n = pts.length
  let [u0, v0, u1, v1] = [9, 9, -9, -9]
  for (const [u, v] of pts) { u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v) }
  return (u: number, v: number) => {
    const bu = max(u0 - u, u - u1, 0), bv = max(v0 - v, v - v1, 0)
    if (bu + bv > 0.12) return hypot(bu, bv) + 0.01
    let d = 1e9, s = 1
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j]
      const ex = bx - ax, ey = by - ay, wx = u - ax, wy = v - ay
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
      const dx = wx - ex * t, dy = wy - ey * t
      d = min(d, dx * dx + dy * dy)
      const c1 = v >= ay, c2 = v < by, c3 = ex * wy > ey * wx
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s
    }
    return s * sqrt(d)
  }
}
/** Two walls meeting in a round edge. */
export const meet = (a: number, b: number, r: number) => {
  const u = a + r, v = b + r
  return min(max(u, v), 0) + hypot(max(u, 0), max(v, 0)) - r
}
/** A panel: an outline from the side, as wide as `half` says at every point of it. */
export const panel = (pts: [number, number][], half: (z: number, y: number) => number, r: number, inner?: (z: number, y: number) => number): Sdf => {
  const side = outline(pts)
  return (x, y, z) => {
    const s = side(z, y)
    if (s > 0.1) return s
    const d = meet(s, abs(x) - half(z, y), r)
    return inner ? max(d, inner(z, y) - abs(x)) : d
  }
}
export const join = (k: number, ...parts: Sdf[]): Sdf => (x, y, z) => {
  let d = parts[0](x, y, z)
  for (let i = 1; i < parts.length; i++) {
    const e = parts[i](x, y, z)
    const h = max(k - abs(d - e), 0) / (k || 1)
    d = min(d, e) - (h * h * k) / 4
  }
  return d
}
export const cut = (k: number, a: Sdf, ...holes: Sdf[]): Sdf => (x, y, z) => {
  let d = a(x, y, z)
  for (const b of holes) {
    const e = -b(x, y, z)
    const h = max(k - abs(d - e), 0) / (k || 1)
    d = max(d, e) + (h * h * k) / 4
  }
  return d
}
export const both = (a: Sdf, b: Sdf): Sdf => (x, y, z) => max(a(x, y, z), b(x, y, z))
/** The same on either side. */
export const mirrored = (f: Sdf): Sdf => (x, y, z) => f(abs(x), y, z)
/** Turned about a point: `about` is the axis, in degrees. */
export const turned = (f: Sdf, c: V3, about: 0 | 1 | 2, deg: number): Sdf => {
  const s = sin((-deg * Math.PI) / 180), k = cos((-deg * Math.PI) / 180)
  return (x, y, z) => {
    const p: V3 = [x - c[0], y - c[1], z - c[2]]
    const [i, j] = about === 0 ? [1, 2] : about === 1 ? [2, 0] : [0, 1]
    const a = p[i], b = p[j]
    p[i] = a * k - b * s
    p[j] = a * s + b * k
    return f(p[0] + c[0], p[1] + c[1], p[2] + c[2])
  }
}
