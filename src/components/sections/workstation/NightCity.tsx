/**
 * The backdrop behind the figure: a gothic city at night, as one static SVG. A cold moon in a
 * hazy sky, two rows of towers with spires, buttresses and water tanks, a scatter of lit windows,
 * a red glow from the street below and fog rolling over the rooftops. It never animates on its
 * own; on mouse devices the layers drift a few pixels with the pointer (CSS variables set by the
 * hero), which costs a style update and nothing more. Decorative: aria-hidden.
 */

const W = 1600
const H = 900

/** A small seeded random, so the skyline is the same on every visit and in every build. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

interface Tower {
  path: string
  windows: { x: number; y: number; w: number; h: number; warm: boolean; o: number }[]
}

/** One row of towers along the bottom, each with its own roofline and a few lit windows. */
function skyline(seed: number, base: number, minH: number, maxH: number, minW: number, maxW: number, lit: number): Tower[] {
  const r = rng(seed)
  const towers: Tower[] = []
  let x = -40
  while (x < W + 40) {
    const w = minW + r() * (maxW - minW)
    const h = minH + r() * (maxH - minH)
    const top = base - h
    const kind = r()
    let roof: string
    let extra = ''
    if (kind < 0.28) {
      // A spire: stepped shoulders and a needle.
      const mid = x + w / 2
      roof = `L${x} ${top + 18} L${x + w * 0.2} ${top + 18} L${x + w * 0.2} ${top} L${mid - 6} ${top} L${mid} ${top - h * 0.35} L${mid + 6} ${top} L${x + w * 0.8} ${top} L${x + w * 0.8} ${top + 18} L${x + w} ${top + 18}`
    } else if (kind < 0.5) {
      // Twin pinnacles, like a cathedral front.
      roof = `L${x} ${top} L${x + w * 0.12} ${top - 40} L${x + w * 0.24} ${top} L${x + w * 0.76} ${top} L${x + w * 0.88} ${top - 40} L${x + w} ${top}`
    } else if (kind < 0.68) {
      // A pitched roof with a water tank on a stand.
      const tx = x + w * (0.25 + r() * 0.4)
      roof = `L${x} ${top + 14} L${x + w / 2} ${top - 10} L${x + w} ${top + 14}`
      extra = ` M${tx} ${top + 4} L${tx} ${top - 26} L${tx + 18} ${top - 26} L${tx + 18} ${top + 4} Z`
    } else if (kind < 0.84) {
      // Flat with an antenna mast.
      const ax = x + w * (0.3 + r() * 0.4)
      roof = `L${x} ${top} L${ax - 1.5} ${top} L${ax - 1.5} ${top - 60} L${ax + 1.5} ${top - 60} L${ax + 1.5} ${top} L${x + w} ${top}`
    } else {
      // Stepped setbacks.
      roof = `L${x} ${top + 30} L${x + w * 0.15} ${top + 30} L${x + w * 0.15} ${top + 12} L${x + w * 0.3} ${top + 12} L${x + w * 0.3} ${top} L${x + w * 0.7} ${top} L${x + w * 0.7} ${top + 12} L${x + w * 0.85} ${top + 12} L${x + w * 0.85} ${top + 30} L${x + w} ${top + 30}`
    }
    const path = `M${x} ${H} ${roof} L${x + w} ${H} Z${extra}`
    const windows: Tower['windows'] = []
    const cols = Math.max(2, Math.floor(w / 14))
    const rows = Math.floor((base - top - 30) / 18)
    for (let c = 0; c < cols; c++) {
      for (let row = 0; row < rows; row++) {
        if (r() > lit) continue
        windows.push({
          x: x + 6 + c * ((w - 12) / cols),
          y: top + 30 + row * 18,
          w: 4,
          h: 7,
          warm: r() > 0.3,
          o: 0.35 + r() * 0.55,
        })
      }
    }
    towers.push({ path, windows })
    x += w + r() * 6
  }
  return towers
}

// Built once, at import: about 250 small rectangles in all.
const FAR = skyline(7, H - 120, 120, 330, 50, 110, 0.05)
const NEAR = skyline(23, H - 40, 90, 260, 70, 150, 0.07)

export function NightCity() {
  return (
    <div aria-hidden className="nc">
      <svg className="nc-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <radialGradient id="nc-moon" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#dfe6ff" stopOpacity="0.55" />
            <stop offset="0.12" stopColor="#c9d3f2" stopOpacity="0.3" />
            <stop offset="0.45" stopColor="#7d88a6" stopOpacity="0.08" />
            <stop offset="1" stopColor="#7d88a6" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="nc-street" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="nc-fog" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="nc-fog0" />
            <stop offset="0.55" className="nc-fog1" />
            <stop offset="1" className="nc-fog2" />
          </linearGradient>
        </defs>

        <g className="nc-sky">
          <circle cx={W * 0.2} cy={H * 0.18} r={260} fill="url(#nc-moon)" />
          <circle cx={W * 0.2} cy={H * 0.18} r={26} className="nc-moon-disc" />
        </g>

        <g className="nc-far">
          {FAR.map((t, i) => (
            <path key={i} d={t.path} className="nc-tower-far" />
          ))}
          {FAR.flatMap((t, i) =>
            t.windows.map((w, j) => (
              <rect key={`${i}-${j}`} x={w.x} y={w.y} width={w.w * 0.8} height={w.h * 0.8} className={w.warm ? 'nc-win-warm' : 'nc-win-cold'} opacity={w.o * 0.6} />
            )),
          )}
        </g>

        <rect x="0" y={H * 0.55} width={W} height={H * 0.45} fill="url(#nc-street)" />

        <g className="nc-near">
          {NEAR.map((t, i) => (
            <path key={i} d={t.path} className="nc-tower-near" />
          ))}
          {NEAR.flatMap((t, i) =>
            t.windows.map((w, j) => (
              <rect key={`${i}-${j}`} x={w.x} y={w.y} width={w.w} height={w.h} className={w.warm ? 'nc-win-warm' : 'nc-win-cold'} opacity={w.o} />
            )),
          )}
        </g>

        <rect x="0" y={H * 0.45} width={W} height={H * 0.55} fill="url(#nc-fog)" />
      </svg>
    </div>
  )
}
