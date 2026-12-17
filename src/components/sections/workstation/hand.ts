/**
 * The gloved left hand that holds the MacBook, as one smooth surface.
 *
 * The hand is described as a distance field: the wrist, the palm's bones, the knuckles, three
 * bones in each finger and the thumb, each a soft capsule, blended into each other so the palm
 * runs into the fingers and the thumb the way skin under a glove does. Where the field touches the
 * MacBook it is cut flat, so the finger pads press on the lid instead of sinking into it. The
 * surface is meshed once, in a worker where the browser has them, so there is nothing to
 * download and the page doesn't stall while it's built.
 *
 * Everything here is in laptop space: x across the MacBook (the far end at -MB_W/2), y out of the
 * lid toward the viewer, z down from the hinge to the front edge.
 */

export type P = [number, number, number]
type Field = (x: number, y: number, z: number) => number

export interface HandPose {
  /** Where the forearm leaves the cuff. */
  wrist: P
  /** Direction along the forearm toward the hand. */
  armDir: P
  /** The MacBook's far end (x), its lid face (y), the back of its base (y) and its front edge (z). */
  endX: number
  lidFace: number
  backFace: number
  frontEdge: number
  hinge: number
  halfWidth: number
}

/** The hand as plain arrays, so it can be built in a worker and handed over without copying. */
export interface HandData {
  position: Float32Array
  normal: Float32Array
  uv: Float32Array
  index: Uint32Array
  /** The watch strap's path round the wrist, and the wrist's axis there. */
  strapLoop: Float32Array
  strapAxis: P
  /** Where the watch case sits and how it faces. */
  watch: { position: P; out: P; twelve: P }
}

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = (a: P) => Math.sqrt(dot(a, a))
const norm = (a: P): P => mul(a, 1 / len(a))
const cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const lerpP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Polynomial smooth minimum: blends two surfaces over a width of about k. */
function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
function smax(a: number, b: number, k: number) {
  return -smin(-a, -b, k)
}

/** A capsule whose radius changes from ra at a to rb at b (a rounded cone). */
function roundCone(a: P, b: P, ra: number, rb: number): Field {
  const ba = sub(b, a)
  const l2 = dot(ba, ba)
  const rr = ra - rb
  const a2 = l2 - rr * rr
  const il2 = 1 / l2
  return (x, y, z) => {
    const pa0 = x - a[0]
    const pa1 = y - a[1]
    const pa2 = z - a[2]
    const yy = pa0 * ba[0] + pa1 * ba[1] + pa2 * ba[2]
    const zz = yy - l2
    const q0 = pa0 * l2 - ba[0] * yy
    const q1 = pa1 * l2 - ba[1] * yy
    const q2 = pa2 * l2 - ba[2] * yy
    const x2 = q0 * q0 + q1 * q1 + q2 * q2
    const y2 = yy * yy * l2
    const z2 = zz * zz * l2
    const k = Math.sign(rr) * rr * rr * x2
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra
  }
}

/**
 * A capsule with an oval cross-section (wider along `side` than across it), the radii easing
 * from the a end to the b end. Used for the wrist and the flat of the palm.
 */
function ovalCapsule(a: P, b: P, side: P, wa: number, ta: number, wb: number, tb: number): Field {
  const ba = sub(b, a)
  const l2 = dot(ba, ba)
  const axis = norm(ba)
  let s = sub(side, mul(axis, dot(side, axis)))
  s = norm(s)
  const t = cross(axis, s)
  return (x, y, z) => {
    const q0 = x - a[0]
    const q1 = y - a[1]
    const q2 = z - a[2]
    let h = (q0 * ba[0] + q1 * ba[1] + q2 * ba[2]) / l2
    h = h < 0 ? 0 : h > 1 ? 1 : h
    const o0 = q0 - ba[0] * h
    const o1 = q1 - ba[1] * h
    const o2 = q2 - ba[2] * h
    const w = wa + (wb - wa) * h
    const th = ta + (tb - ta) * h
    const os = (o0 * s[0] + o1 * s[1] + o2 * s[2]) / w
    const ot = (o0 * t[0] + o1 * t[1] + o2 * t[2]) / th
    const ol = (o0 * axis[0] + o1 * axis[1] + o2 * axis[2]) / th
    return (Math.sqrt(os * os + ot * ot + ol * ol) - 1) * Math.min(w, th)
  }
}

function sphere(c: P, r: number): Field {
  return (x, y, z) => {
    const dx = x - c[0]
    const dy = y - c[1]
    const dz = z - c[2]
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - r
  }
}

/** A box with rounded edges, axis-aligned, given by its min and max corners. */
function roundBox(min: P, max: P, r: number): Field {
  const c: P = mul(add(min, max), 0.5)
  const h: P = sub(mul(sub(max, min), 0.5), [r, r, r])
  return (x, y, z) => {
    const q0 = Math.abs(x - c[0]) - h[0]
    const q1 = Math.abs(y - c[1]) - h[1]
    const q2 = Math.abs(z - c[2]) - h[2]
    const m0 = Math.max(q0, 0)
    const m1 = Math.max(q1, 0)
    const m2 = Math.max(q2, 0)
    const m = Math.sqrt(m0 * m0 + m1 * m1 + m2 * m2)
    return m + Math.min(Math.max(q0, q1, q2), 0) - r
  }
}

/** A finger as three bones from the knuckle, each a little slimmer than the last. */
function finger(joints: P[], radii: number[]): Field {
  const bones = [0, 1, 2].map((i) => roundCone(joints[i], joints[i + 1], radii[i], radii[i + 1]))
  return (x, y, z) => smin(smin(bones[0](x, y, z), bones[1](x, y, z), 0.0026), bones[2](x, y, z), 0.0022)
}

/** The distance to a sphere holding every point given, each with a margin `r` round it. */
function bounds(points: P[], r: number): Field {
  const c = mul(points.reduce((a, p) => add(a, p), [0, 0, 0] as P), 1 / points.length)
  return sphere(c, Math.max(...points.map((p) => len(sub(p, c)))) + r)
}

/** Places joints along a chain from `start`, each bone `lengths[i]` long in `dirs[i]`. */
function chain(start: P, dirs: P[], lengths: number[]) {
  const out: P[] = [start]
  dirs.forEach((d, i) => out.push(add(out[i], mul(norm(d), lengths[i]))))
  return out
}

/**
 * Lays out the hand for the pose and returns its field. The back of the hand lies on the lid
 * toward the far end, the knuckles a couple of centimetres short of it; the four fingers run to
 * the end, bend down round it and tuck in behind, so from the front only the first bones and the
 * bent middle bones show. The thumb lies on the lid above the fingers, pointing up toward the
 * hinge, with a clear gap to the index finger.
 */
function layout(pose: HandPose) {
  const L = pose.lidFace
  const B = pose.backFace
  const endX = pose.endX
  const w: P = [...pose.wrist]
  const arm: P = norm(pose.armDir)

  // The heel of the hand: just past the wrist, low over the lid.
  const heel: P = [w[0] - 0.026, L + 0.0175, w[2] - 0.007]

  // Knuckles (index nearest the hinge). Their row bows out at the middle finger and drops back
  // to the little finger, and each sits where its first bone just reaches the end.
  const fingerZ = [heel[2] - 0.044, heel[2] - 0.024, heel[2] - 0.005, heel[2] + 0.013]
  const firstBone = [0.041, 0.046, 0.043, 0.034]
  const midBone = [0.025, 0.029, 0.027, 0.021]
  const tipBone = [0.021, 0.023, 0.022, 0.019]
  const rad = [
    [0.0094, 0.0089, 0.0083, 0.0076],
    [0.0098, 0.0093, 0.0087, 0.0079],
    [0.0094, 0.0089, 0.0083, 0.0076],
    [0.0085, 0.008, 0.0075, 0.0069],
  ]
  const fingers: P[][] = []
  const knuckles: P[] = []
  for (let f = 0; f < 4; f++) {
    const r = rad[f]
    // The middle joint sits just past the end, the finger's own width clear of the corner.
    const pip: P = [endX - r[1] * 0.32, L + r[1] * 0.96, fingerZ[f]]
    const mcpX = pip[0] + Math.sqrt(firstBone[f] ** 2 - (0.0115 - r[1] * 0.96) ** 2)
    const mcp: P = [mcpX, L + 0.0118, fingerZ[f] + (f - 1.5) * 0.0016]
    // Middle bone down the end of the MacBook; the last bone curls in under its back.
    const dip: P = [endX - r[2] * 1.12, pip[1] - midBone[f] * 0.97, fingerZ[f] - (f - 1.5) * 0.0008]
    const tip = chain(dip, [[endX + 0.007 - dip[0], B - r[3] * 0.8 - dip[1], 0]], [tipBone[f]])[1]
    fingers.push([mcp, pip, dip, tip])
    knuckles.push(mcp)
  }

  // Thumb: from the base of the palm on the hinge side, its bones lying on the lid and pointing
  // up and out, toward the hinge and the far end.
  const cmc: P = [heel[0] + 0.004, L + 0.0155, heel[2] - 0.026]
  const thumb = chain(
    cmc,
    [
      [-0.68, -0.1, -0.72],
      [-0.86, -0.06, -0.5],
      [-0.95, -0.03, -0.3],
    ],
    [0.036, 0.028, 0.024],
  )

  const knuckleMid = mul(add(add(knuckles[0], knuckles[1]), add(knuckles[2], knuckles[3])), 0.25)
  const handDir = norm(sub(knuckleMid, heel))
  const handSide: P = norm(cross([0, 1, 0], handDir)) // toward the little finger

  return { L, B, w, arm, heel, fingers, knuckles, thumb, rad, knuckleMid, handDir, handSide }
}

function handField(pose: HandPose) {
  const h = layout(pose)
  const { L, w, arm, heel, fingers, knuckles, thumb, rad, knuckleMid, handSide } = h
  // Forearm inside the cuff, then the wrist bending down to the heel of the hand.
  const cuffIn: P = sub(w, mul(arm, 0.03))
  const forearm = ovalCapsule(cuffIn, w, handSide, 0.0285, 0.0215, 0.0272, 0.0198)
  const wrist = ovalCapsule(w, heel, handSide, 0.0272, 0.0198, 0.03, 0.0158)
  // The palm: a flat oval from the heel to the knuckles, and the four long bones inside it,
  // fanning from the wrist to the knuckles, so the back of the hand shows their ridges.
  const palm = ovalCapsule(heel, lerpP(heel, knuckleMid, 0.92), handSide, 0.031, 0.0145, 0.039, 0.0118)
  const bones = knuckles.map((k, i) => {
    const base = add(heel, add(mul(handSide, (i - 1.5) * 0.008), [0, 0.001, 0]))
    return roundCone(base, k, 0.0105, 0.0096 - i * 0.0004)
  })
  const knuckleBumps = knuckles.map((k, i) => sphere(add(k, [0, 0.0012, 0]), 0.0101 - i * 0.0005))
  const fingerFields = fingers.map((j, i) => finger(j, rad[i]))
  // Thumb: the fleshy ball at its root, then its three bones.
  const ball = ovalCapsule(lerpP(heel, thumb[0], 0.4), lerpP(thumb[0], thumb[1], 0.72), [0, 0, 1], 0.017, 0.0128, 0.0125, 0.0108)
  const thumbBones = [
    roundCone(thumb[0], thumb[1], 0.0125, 0.0112),
    roundCone(thumb[1], thumb[2], 0.0112, 0.0102),
    roundCone(thumb[2], thumb[3], 0.0102, 0.0088),
  ]
  // The MacBook, to press against.
  const laptop = roundBox([-pose.halfWidth, h.B, pose.hinge], [pose.halfWidth, L, pose.frontEdge], 0.0028)

  // Spheres round each finger and the thumb: a part further from a point than the surface found so
  // far, plus its blend width, can't change the result there, so it isn't worked out.
  const fingerBounds = fingers.map((j, i) => bounds(j, rad[i][0]))
  const thumbBound = bounds([lerpP(heel, thumb[0], 0.4), ...thumb], 0.017)
  const field: Field = (x, y, z) => {
    let palmD = smin(forearm(x, y, z), wrist(x, y, z), 0.012)
    palmD = smin(palmD, palm(x, y, z), 0.014)
    for (const b of bones) palmD = smin(palmD, b(x, y, z), 0.008)
    for (const k of knuckleBumps) palmD = smin(palmD, k(x, y, z), 0.004)
    let fingersD = Infinity
    for (let i = 0; i < 4; i++) {
      const b = fingerBounds[i](x, y, z)
      if (b > fingersD + 0.0024 || b > palmD + 0.0102) continue
      const f = fingerFields[i](x, y, z)
      fingersD = fingersD === Infinity ? f : smin(fingersD, f, 0.0024)
    }
    let d = fingersD === Infinity ? palmD : smin(palmD, fingersD, 0.0075)
    if (thumbBound(x, y, z) < d + 0.009) {
      let t = smin(smin(thumbBones[0](x, y, z), thumbBones[1](x, y, z), 0.003), thumbBones[2](x, y, z), 0.0025)
      t = smin(t, ball(x, y, z), 0.01)
      d = smin(d, t, 0.009)
    }
    // Pressed flat where it meets the MacBook, never through it.
    return smax(d, -laptop(x, y, z) + 0.0004, 0.0024)
  }
  return { field, layout: h }
}

/**
 * Meshes the zero surface of a field inside a box with surface nets: one vertex per cell the
 * surface passes through, pulled onto the surface, joined into quads. Far from the surface the
 * field is taken from a coarse grid, which keeps the build quick.
 */
function surfaceNet(field: Field, min: P, max: P, cell: number) {
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1
  const ny = Math.ceil((max[1] - min[1]) / cell) + 1
  const nz = Math.ceil((max[2] - min[2]) / cell) + 1
  const C = 4
  const cnx = Math.ceil((nx - 1) / C) + 1
  const cny = Math.ceil((ny - 1) / C) + 1
  const cnz = Math.ceil((nz - 1) / C) + 1
  const coarse = new Float32Array(cnx * cny * cnz)
  for (let k = 0; k < cnz; k++)
    for (let j = 0; j < cny; j++)
      for (let i = 0; i < cnx; i++)
        coarse[i + cnx * (j + cny * k)] = field(min[0] + i * C * cell, min[1] + j * C * cell, min[2] + k * C * cell)
  const near = C * cell * 1.6
  const values = new Float32Array(nx * ny * nz)
  for (let k = 0; k < nz; k++) {
    const ck = Math.min(Math.floor(k / C), cnz - 2)
    const fk = k / C - ck
    for (let j = 0; j < ny; j++) {
      const cj = Math.min(Math.floor(j / C), cny - 2)
      const fj = j / C - cj
      for (let i = 0; i < nx; i++) {
        const ci = Math.min(Math.floor(i / C), cnx - 2)
        const fi = i / C - ci
        const o = ci + cnx * (cj + cny * ck)
        const oy = cnx
        const oz = cnx * cny
        const est =
          (coarse[o] * (1 - fi) + coarse[o + 1] * fi) * (1 - fj) * (1 - fk) +
          (coarse[o + oy] * (1 - fi) + coarse[o + oy + 1] * fi) * fj * (1 - fk) +
          (coarse[o + oz] * (1 - fi) + coarse[o + oz + 1] * fi) * (1 - fj) * fk +
          (coarse[o + oy + oz] * (1 - fi) + coarse[o + oy + oz + 1] * fi) * fj * fk
        values[i + nx * (j + ny * k)] = Math.abs(est) > near ? est : field(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell)
      }
    }
  }

  const at = (i: number, j: number, k: number) => values[i + nx * (j + ny * k)]
  const vertIndex = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1)
  const pos: number[] = []
  const corners = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
    [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ]
  const edges = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ]
  const g = new Float32Array(8)
  const far = cell * 1.8
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        // A cell with a corner this far from the surface can't hold any of it.
        if (Math.abs(at(i, j, k)) > far) continue
        let mask = 0
        for (let c = 0; c < 8; c++) {
          g[c] = at(i + corners[c][0], j + corners[c][1], k + corners[c][2])
          if (g[c] < 0) mask |= 1 << c
        }
        if (mask === 0 || mask === 255) continue
        let sx = 0
        let sy = 0
        let sz = 0
        let n = 0
        for (const [a, b] of edges) {
          if (g[a] < 0 === g[b] < 0) continue
          const t = g[a] / (g[a] - g[b])
          sx += corners[a][0] + (corners[b][0] - corners[a][0]) * t
          sy += corners[a][1] + (corners[b][1] - corners[a][1]) * t
          sz += corners[a][2] + (corners[b][2] - corners[a][2]) * t
          n++
        }
        vertIndex[i + (nx - 1) * (j + (ny - 1) * k)] = pos.length / 3
        pos.push(min[0] + (i + sx / n) * cell, min[1] + (j + sy / n) * cell, min[2] + (k + sz / n) * cell)
      }

  const index: number[] = []
  const cellAt = (i: number, j: number, k: number) => vertIndex[i + (nx - 1) * (j + (ny - 1) * k)]
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) index.push(a, c, b, a, d, c)
    else index.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const here = at(i, j, k)
        if (Math.abs(here) > far) continue
        const inside = here < 0
        // Edge along x from (i,j,k): shared by the four cells around it in y and z.
        if (i < nx - 1 && inside !== at(i + 1, j, k) < 0)
          quad(cellAt(i, j - 1, k - 1), cellAt(i, j, k - 1), cellAt(i, j, k), cellAt(i, j - 1, k), !inside)
        if (j < ny - 1 && inside !== at(i, j + 1, k) < 0)
          quad(cellAt(i - 1, j, k - 1), cellAt(i - 1, j, k), cellAt(i, j, k), cellAt(i, j, k - 1), !inside)
        if (k < nz - 1 && inside !== at(i, j, k + 1) < 0)
          quad(cellAt(i - 1, j - 1, k), cellAt(i, j - 1, k), cellAt(i, j, k), cellAt(i - 1, j, k), !inside)
      }

  // Pull every vertex onto the surface and give it the field's own normal, so it shades smooth.
  // Four samples round a point give both the field there (their mean) and its slope.
  const e = cell * 0.3
  const normals = new Float32Array(pos.length)
  const probe = (x: number, y: number, z: number): [number, P] => {
    const a = field(x + e, y - e, z - e)
    const b = field(x - e, y - e, z + e)
    const c = field(x - e, y + e, z - e)
    const d = field(x + e, y + e, z + e)
    return [(a + b + c + d) / 4, [a - b - c + d, -a - b + c + d, -a + b - c + d]]
  }
  for (let v = 0; v < pos.length; v += 3) {
    let p: P = [pos[v], pos[v + 1], pos[v + 2]]
    const [d, g] = probe(p[0], p[1], p[2])
    const gr = mul(g, 1 / (4 * e))
    const g2 = dot(gr, gr)
    if (g2 > 1e-8) p = sub(p, mul(gr, Math.max(-cell, Math.min(cell, d / g2))))
    pos[v] = p[0]
    pos[v + 1] = p[1]
    pos[v + 2] = p[2]
    const n = norm(probe(p[0], p[1], p[2])[1])
    normals[v] = n[0]
    normals[v + 1] = n[1]
    normals[v + 2] = n[2]
  }

  // Planar uvs across the lid, for the knit's bump.
  const uv = new Float32Array((pos.length / 3) * 2)
  for (let v = 0; v < pos.length / 3; v++) {
    uv[v * 2] = pos[v * 3] * 14
    uv[v * 2 + 1] = pos[v * 3 + 2] * 14
  }
  return { position: new Float32Array(pos), normal: normals, uv, index: new Uint32Array(index) }
}

/** Steps out from a point inside the field along a direction until it reaches the surface. */
function toSurface(field: Field, from: P, dir: P) {
  let lo = 0
  let hi = 0.06
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2
    if (field(from[0] + dir[0] * mid, from[1] + dir[1] * mid, from[2] + dir[2] * mid) < 0) lo = mid
    else hi = mid
  }
  return add(from, mul(dir, lo))
}

export function buildHandData(pose: HandPose, lite: boolean): HandData {
  const { field, layout: h } = handField(pose)
  // A box round the hand, from just inside the cuff to past the fingertips behind the MacBook.
  const pts: P[] = [sub(h.w, mul(h.arm, 0.04)), h.w, h.heel, ...h.fingers.flat(), ...h.thumb]
  const min: P = [Infinity, Infinity, Infinity]
  const max: P = [-Infinity, -Infinity, -Infinity]
  for (const p of pts)
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], p[a] - 0.034)
      max[a] = Math.max(max[a], p[a] + 0.034)
    }
  const mesh = surfaceNet(field, min, max, lite ? 0.0032 : 0.0022)

  // Watch strap: a ring round the wrist a little past the cuff, traced on the surface itself and
  // stood off it by the strap's thickness, so it sits flush all the way round.
  const centre = lerpP(h.w, h.heel, 0.5)
  const axis = norm(sub(h.heel, h.w))
  const s1 = norm(sub(h.handSide, mul(axis, dot(h.handSide, axis))))
  const s2 = cross(axis, s1)
  const steps = 40
  const strapLoop = new Float32Array((steps + 1) * 3)
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const dir = add(mul(s1, Math.cos(a)), mul(s2, Math.sin(a)))
    strapLoop.set(add(toSurface(field, centre, dir), mul(dir, 0.0014)), i * 3)
  }

  // The case sits on the back of the wrist, facing out of the lid toward the viewer, square to
  // the strap.
  const outDir = norm(sub([0, 1, 0], mul(axis, dot([0, 1, 0], axis))))
  const top = toSurface(field, centre, outDir)
  const side = norm(cross(axis, outDir))
  const twelve = side[2] < 0 ? side : mul(side, -1)
  return {
    ...mesh,
    strapLoop,
    strapAxis: axis,
    watch: { position: add(top, mul(outDir, 0.0029)), out: outDir, twelve },
  }
}
