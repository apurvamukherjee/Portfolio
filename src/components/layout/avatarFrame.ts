// The two uneven edges of the avatar's frame, drawn in a 64 x 64 box (the badge).

const C = 32
export const INNER = 27.6
const STEPS = 144

type Wave = [amp: number, freq: number, phase: number]

/** A closed band: an uneven outer edge, and a clean circle inside so the photo's edge stays round. */
function band(base: number, waves: Wave[], lobes: Wave): string {
  const pts: [number, number][] = []
  for (let i = 0; i < STEPS; i++) {
    const t = (i / STEPS) * Math.PI * 2
    // Whole-number frequencies only, so the edge closes on itself with no seam.
    let r = base
    for (const [a, f, p] of waves) r += a * Math.sin(f * t + p)
    r += lobes[0] * Math.max(0, Math.sin(lobes[1] * t + lobes[2])) ** 3
    pts.push([C + Math.cos(t) * r, C + Math.sin(t) * r])
  }
  // Smooth the outer edge through its points (closed Catmull-Rom as cubic Béziers).
  const n = pts.length
  const f = (v: number) => v.toFixed(2)
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  // The inner circle, drawn the other way round, cuts the hole.
  d += `ZM${C + INNER} ${C}A${INNER} ${INNER} 0 1 0 ${C - INNER} ${C}A${INNER} ${INNER} 0 1 0 ${C + INNER} ${C}Z`
  return d
}

export const EDGE_A = band(31.6, [[0.9, 3, 0.4], [0.6, 5, 2.2], [0.35, 9, 1.1], [0.22, 14, 4.0]], [2.1, 4, 0.9])
export const EDGE_B = band(31.2, [[0.8, 2, 1.7], [0.55, 6, 0.3], [0.3, 11, 2.8], [0.2, 17, 0.6]], [1.7, 5, 3.4])


/** The outer edge alone, filled solid: blurred, it throws the frame's light outward. */
export const HALO_A = EDGE_A.slice(0, EDGE_A.indexOf('ZM') + 1)
