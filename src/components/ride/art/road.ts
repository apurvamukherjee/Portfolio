import { fade, INK, seeded, type Drawing } from '../pen'

/** How far down the road is drawn. A tall phone shows more of it than a laptop does. */
export const ROAD_DEEP = 460

/** The pavement, its painted kerb and the wet road. Tiles every 960. */
export const road: Drawing = {
  x: 0,
  y: -44,
  w: 960,
  h: ROAD_DEEP + 44,
  draw(p) {
    const rand = seeded(23)
    p.fill('M0 -44H960V-10H0Z', '#4b4658')
    p.fill('M0 -44H960V-36H0Z', '#2c2836')
    let slabs = ''
    for (let x = 0; x < 960; x += 80) slabs += `M${x} -36L${x - 14} -10M${x + 40} -24H${x + 90}`
    p.line(slabs, '#2f2b3a', 3)
    // The kerb, white and blue, the way the city paints everything
    for (let x = 0; x < 960; x += 96) {
      p.fill(`M${x} -12h48v16h-48Z`, '#aeb6c9')
      p.fill(`M${x + 48} -12h48v16h-48Z`, '#3f5f9a')
    }
    p.fill('M0 -12H960V-8H0Z', '#fff', 0.22)
    p.line('M0 -12H960', INK, 3)
    p.fill('M0 3H960V12H0Z', INK)
    p.fill(`M0 8H960V${ROAD_DEEP}H0Z`, p.down(8, ROAD_DEEP, [0, '#23212e'], [0.3, '#1b1a26'], [1, '#100f18']))
    // Patches, grit, and water standing in the low places
    let patch = ''
    let grit = ''
    for (let i = 0; i < 7; i++) patch += `M${(rand() * 860).toFixed(0)} ${(22 + rand() * 260).toFixed(0)}h${(60 + rand() * 110).toFixed(0)}l${(-10 + rand() * 20).toFixed(0)} ${(10 + rand() * 18).toFixed(0)}h${(-70 - rand() * 80).toFixed(0)}Z`
    for (let i = 0; i < 150; i++) grit += `M${(rand() * 950).toFixed(0)} ${(16 + rand() * 420).toFixed(0)}h${(2 + rand() * 6).toFixed(0)}`
    p.fill(patch, '#15141e', 0.8)
    p.line(grit, '#3b3949', 2.4)
    for (const [x, y, w] of [[70, 52, 150], [420, 128, 210], [720, 40, 120], [250, 210, 190], [690, 250, 200]]) {
      p.fill(`M${x} ${y}C${x + w * 0.1} ${y - 9} ${x + w * 0.5} ${y - 8} ${x + w * 0.6} ${y - 4}C${x + w} ${y - 9} ${x + w * 1.08} ${y + 7} ${x + w * 0.8} ${y + 9}C${x + w * 0.5} ${y + 15} ${x + w * 0.1} ${y + 12} ${x} ${y}Z`, '#3a3a56', 0.75)
      p.line(`M${x + 14} ${y - 1}h${w * 0.4}`, '#8f97c4', 2, 0.5)
    }
    // The line between the lanes
    for (let x = 40; x < 960; x += 240) p.fill(`M${x} 62h120l-8 7h-120Z`, '#d9d6cd', 0.5)
    p.fill(`M0 176H960V183H0Z`, '#d9c27a', 0.34)
  },
}

/** Tram rails, let into the far lane. Tiles every 960. */
export const rails: Drawing = {
  x: 0,
  y: 14,
  w: 960,
  h: 40,
  draw(p) {
    p.fill('M0 16H960V50H0Z', '#2b2834', 0.9)
    let sets = ''
    for (let x = 0; x < 960; x += 34) sets += `M${x} 17l-6 32`
    p.line(sets, '#1a1822', 3)
    for (const y of [22, 42]) {
      p.fill(`M0 ${y - 3}H960V${y + 3}H0Z`, INK)
      p.fill(`M0 ${y - 1.500}H960V${y + 1}H0Z`, '#b7bdd0')
    }
  },
}

/** The bridge's own surface: a steel edge, plates, a joint every so often. Tiles every 960. */
export const deck: Drawing = {
  x: 0,
  y: -44,
  w: 960,
  h: ROAD_DEEP + 44,
  draw(p) {
    p.fill('M0 -44H960V6H0Z', '#4a4560')
    p.fill('M0 -44H960V-34H0Z', '#2c283a')
    let bolts = ''
    for (let x = 14; x < 960; x += 30) bolts += `M${x} -24h.1M${x} -6h.1`
    p.line(bolts, '#251f33', 6)
    p.line('M0 -34H960', '#ffcf9a', 2, 0.5)
    p.fill('M0 3H960V12H0Z', INK)
    p.fill(`M0 8H960V${ROAD_DEEP}H0Z`, p.down(8, ROAD_DEEP, [0, '#262638'], [0.3, '#1c1c2c'], [1, '#0e0e1a']))
    const rand = seeded(61)
    let grit = ''
    for (let i = 0; i < 130; i++) grit += `M${(rand() * 950).toFixed(0)} ${(16 + rand() * 420).toFixed(0)}h${(2 + rand() * 6).toFixed(0)}`
    p.line(grit, '#3d3d54', 2.4)
    for (const [x, y, w] of [[180, 46, 170], [560, 130, 230], [60, 220, 190], [740, 260, 160]]) {
      p.fill(`M${x} ${y}C${x + w * 0.1} ${y - 9} ${x + w * 0.5} ${y - 8} ${x + w * 0.6} ${y - 4}C${x + w} ${y - 9} ${x + w * 1.08} ${y + 7} ${x + w * 0.8} ${y + 9}C${x + w * 0.5} ${y + 15} ${x + w * 0.1} ${y + 12} ${x} ${y}Z`, '#41436a', 0.7)
      p.line(`M${x + 14} ${y - 1}h${w * 0.4}`, '#a3acdc', 2, 0.5)
    }
    p.line(`M478 8L440 ${ROAD_DEEP}M486 8L448 ${ROAD_DEEP}`, '#0c0b14', 4)
    for (let x = 40; x < 960; x += 240) p.fill(`M${x} 62h120l-8 7h-120Z`, '#d9d6cd', 0.5)
    p.fill('M0 176H960V183H0Z', '#d9c27a', 0.34)
  },
}

/** What a lamp leaves on a wet road: a long soft streak below it. */
export const streak = (colour: string): Drawing => ({
  x: -60,
  y: 0,
  w: 120,
  h: 260,
  draw(p) {
    for (const [w, a] of [[52, 0.1], [30, 0.14], [12, 0.24]]) p.fill(`M${-w} 0H${w}L${w * 0.6} 250H${-w * 0.6}Z`, p.down(0, 250, [0, fade(colour, a)], [0.5, fade(colour, a * 0.6)], [1, fade(colour, 0)]))
    const rand = seeded(4)
    for (let y = 14; y < 220; y += 13) p.fill(`M${-14 - rand() * 26} ${y}h${30 + rand() * 44}v4h${-30 - rand() * 30}Z`, colour, 0.24 * (1 - y / 230))
  },
})

export const beam: Drawing = {
  x: 0,
  y: -210,
  w: 900,
  h: 420,
  draw(p) {
    const g = p.c.createLinearGradient(0, 0, 900, 0)
    g.addColorStop(0, 'rgba(255,243,190,0.72)')
    g.addColorStop(0.35, 'rgba(255,232,160,0.26)')
    g.addColorStop(1, 'rgba(255,226,140,0)')
    p.fill('M0 -8L900 -128V200L0 14Z', g)
    p.fill('M0 -5L900 -60V120L0 10Z', g, 0.6)
  },
}

/** Breath of a warm engine in cold air. */
export const puff: Drawing = {
  x: -50,
  y: -50,
  w: 100,
  h: 100,
  draw(p) {
    const g = p.c.createRadialGradient(0, 0, 4, 0, 0, 50)
    g.addColorStop(0, 'rgba(200,192,214,0.5)')
    g.addColorStop(0.55, 'rgba(180,172,198,0.24)')
    g.addColorStop(1, 'rgba(170,160,190,0)')
    p.fill('M-50 -50H50V50H-50Z', g)
  },
}

/** Rain as one small sheet that is laid over and over. In pixels, not in units. */
export function rainSheet(size: number, drops: number, long: number, width: number, alpha: number, seed: number) {
  const img = document.createElement('canvas')
  img.width = img.height = size
  const c = img.getContext('2d')!
  const rand = seeded(seed)
  c.strokeStyle = '#cfdcff'
  c.lineCap = 'round'
  for (let i = 0; i < drops; i++) {
    const x = rand() * size
    const y = rand() * size
    const l = long * (0.6 + rand() * 0.8)
    c.globalAlpha = alpha * (0.5 + rand() * 0.8)
    c.lineWidth = width * (0.7 + rand() * 0.6)
    // Drawn twice where it runs over the edge, so the sheets join
    for (const dy of [0, -size]) {
      c.beginPath()
      c.moveTo(x, y + dy)
      c.lineTo(x, y + dy + l)
      c.stroke()
    }
  }
  return img
}
