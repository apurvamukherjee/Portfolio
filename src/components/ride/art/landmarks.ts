import { fade, INK, seeded, type Drawing, type Pen } from '../pen'

/** The parts of Kolkata everybody knows, from where he rides past them. My own drawings. */

const MARBLE = '#d8cfd6'
const MARBLE_LIT = '#fbf3e6'
const MARBLE_SHADE = '#8d8197'
const MARBLE_DARK = '#5d5269'

/** The Victoria Memorial, lit from below, behind its water. */
export const victoria: Drawing = {
  x: -640,
  y: -640,
  w: 1280,
  h: 800,
  draw(p) {
    p.glow(0, -200, 620, '#ffcf9a', 0.42, 0.62)
    const arch = (x: number, y: number, w: number, h: number) => `M${x - w / 2} ${y}V${y - h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y}Z`
    const dome = (x: number, y: number, r: number) => {
      p.box(x - r * 0.86, y - r * 0.5, r * 1.72, r * 0.5, MARBLE, 3)
      p.shape(`M${x - r} ${y - r * 0.5}C${x - r} ${y - r * 1.5} ${x - r * 0.4} ${y - r * 1.8} ${x} ${y - r * 1.95}C${x + r * 0.4} ${y - r * 1.8} ${x + r} ${y - r * 1.5} ${x + r} ${y - r * 0.5}Z`, MARBLE, 3.5)
      p.fill(`M${x + r * 0.2} ${y - r * 1.86}C${x + r * 0.55} ${y - r * 1.7} ${x + r} ${y - r * 1.4} ${x + r} ${y - r * 0.5}H${x + r * 0.45}C${x + r * 0.6} ${y - r * 1.1} ${x + r * 0.5} ${y - r * 1.5} ${x + r * 0.2} ${y - r * 1.86}Z`, MARBLE_SHADE, 0.7)
      p.fill(`M${x - r * 0.8} ${y - r * 0.6}C${x - r * 0.8} ${y - r * 1.3} ${x - r * 0.4} ${y - r * 1.6} ${x - r * 0.2} ${y - r * 1.72}C${x - r * 0.5} ${y - r * 1.3} ${x - r * 0.55} ${y - r} ${x - r * 0.55} ${y - r * 0.6}Z`, MARBLE_LIT, 0.85)
      p.line(`M${x} ${y - r * 1.95}v${-r * 0.42}`, INK, 8)
      p.line(`M${x} ${y - r * 1.95}v${-r * 0.42}`, MARBLE_LIT, 3.5)
    }
    // Wings
    p.box(-520, -196, 1040, 196, MARBLE, 4)
    p.fill('M-520 -196H520V-150H-520Z', MARBLE_SHADE, 0.6)
    p.fill('M-520 0H520V-60H-520Z', MARBLE_LIT, 0.7)
    let dark = ''
    for (let x = -466; x <= 466; x += 58) if (Math.abs(x) > 150 && Math.abs(Math.abs(x) - 466) > 20) dark += arch(x, -20, 30, 120)
    p.shape(dark, MARBLE_DARK, 2.6)
    p.box(-534, -208, 1068, 14, MARBLE_LIT, 3)
    // Corner towers
    for (const x of [-470, 470]) {
      p.box(x - 56, -262, 112, 262, MARBLE, 4)
      p.fill(`M${x + 10} -262h46V0h-46Z`, MARBLE_SHADE, 0.6)
      p.shape(arch(x, -26, 44, 150), MARBLE_DARK, 3)
      p.box(x - 64, -272, 128, 13, MARBLE_LIT, 3)
      dome(x, -272, 40)
    }
    // The middle
    p.box(-170, -290, 340, 290, MARBLE, 4)
    p.fill('M60 -290H170V0H60Z', MARBLE_SHADE, 0.55)
    p.box(-182, -302, 364, 15, MARBLE_LIT, 3)
    p.shape(arch(0, 0, 108, 214), MARBLE_DARK, 4)
    p.fill(arch(0, 0, 76, 176), '#ffc983', 0.85)
    p.glow(0, -70, 120, '#ffb765', 0.6)
    p.shape(arch(-120, -14, 34, 150) + arch(120, -14, 34, 150), MARBLE_DARK, 3)
    for (const x of [-146, 146]) dome(x, -302, 30)
    // The drum, its columns, the great dome and the angel on it
    dome(0, -330, 108)
    p.box(-108, -372, 216, 72, MARBLE, 4)
    let cols = ''
    for (let x = -92; x <= 92; x += 23) cols += `M${x - 6} -362h12v56h-12Z`
    p.fill(cols, MARBLE_DARK)
    p.box(-116, -384, 232, 13, MARBLE_LIT, 3)
    p.fill('M-5 -592L-22 -606L-6 -604L0 -622L6 -604L22 -606L5 -592L8 -566H-8Z', '#1c1722')
    // Steps, hedges, and all of it again in the lake
    p.box(-210, -14, 420, 16, MARBLE_LIT, 3)
    p.shape('M-640 6C-620 -34 -560 -40 -530 -14C-500 -34 -440 -30 -420 2ZM640 6C620 -34 560 -40 530 -14C500 -34 440 -30 420 2Z', '#1c3230', 3)
    p.fill('M-640 4H640V160H-640Z', '#1b2338')
    const { c } = p
    c.save()
    c.globalAlpha = 0.34
    c.translate(0, 10)
    c.fillStyle = MARBLE
    for (const [x, w, h] of [[-520, 1040, 60], [-170, 340, 92], [-108, 216, 118], [-60, 120, 140], [-526, 112, 78], [414, 112, 78]]) c.fillRect(x, 0, w, h)
    c.fillStyle = '#ffc983'
    c.fillRect(-36, 0, 72, 70)
    c.restore()
    let ripples = ''
    const rand = seeded(5)
    for (let i = 0; i < 60; i++) ripples += `M${(-600 + rand() * 1200).toFixed(0)} ${(14 + rand() * 136).toFixed(0)}h${(20 + rand() * 90).toFixed(0)}`
    p.line(ripples, '#1b2338', 5, 0.8)
    p.line('M-640 5H640', INK, 4)
  },
}

/** The column on the Esplanade: Egyptian at the foot, Syrian in the middle, Turkish on top. */
export const minar: Drawing = {
  x: -90,
  y: -660,
  w: 180,
  h: 670,
  draw(p) {
    p.glow(0, -560, 80, '#ff5a44', 0.6)
    p.shape('M-24 -90L-17 -470H17L24 -90Z', '#a89aa8', 4)
    p.fill('M4 -470H17L24 -90H6Z', '#6f6279')
    p.line('M-18 -110L-12 -460M-6 -110L-4 -460', '#d6cad2', 3, 0.7)
    p.box(-30, -484, 60, 14, '#cbbfc8', 3)
    p.box(-14, -540, 28, 56, '#a89aa8', 3.5)
    p.box(-24, -552, 48, 12, '#cbbfc8', 3)
    p.shape('M-16 -552C-18 -584 -8 -592 0 -604C8 -592 18 -584 16 -552Z', '#cbbfc8', 3.5)
    p.line('M0 -604V-622', INK, 6)
    p.shape('M-42 0L-34 -96H34L42 0Z', '#8b7d8f', 4)
    p.box(-46, -104, 92, 14, '#cbbfc8', 3)
    p.fill('M-12 0V-50a12 12 0 0 1 24 0V0Z', '#2a2030')
  },
}

/** A country boat with a lantern, going home. */
export const boat: Drawing = {
  x: -130,
  y: -110,
  w: 260,
  h: 150,
  draw(p) {
    p.shape('M-112 -22C-90 4 90 4 116 -34C86 -20 -70 -16 -112 -22Z', '#3a2a28', 3)
    p.shape('M-50 -20C-46 -56 30 -56 36 -20Z', '#7a5a3a', 3)
    p.line('M-34 -44C-32 -34 -32 -28 -32 -20M-8 -48V-20M18 -44C20 -34 20 -28 20 -20', INK, 2.4)
    p.fill('M66 -30l4 -34c1 -8 14 -8 15 0l3 32ZM70 -78a7 8 0 1 0 15 0a7 8 0 1 0 -15 0Z', '#1a1220')
    p.line('M88 -62L112 14', INK, 4)
    p.glow(-62, -34, 50, '#ffb765', 1)
    p.fill('M-66 -40h9v12h-9Z', '#ffe0a0')
    p.line('M-62 4v26M-58 8v14', '#ffb765', 4, 0.5)
    p.line('M-120 2H120', fade('#aeb8d8', 0.4), 2.5)
  },
}

/** The last ferry to the station. */
export const ferry: Drawing = {
  x: -300,
  y: -200,
  w: 600,
  h: 260,
  draw(p) {
    p.shape('M-270 -44H278C268 -14 244 0 220 2H-230C-254 0 -266 -18 -270 -44Z', '#2a3450', 3.5)
    p.fill('M-268 -34H274L270 -24H-264Z', '#c9382a')
    p.box(-220, -96, 420, 54, '#e8e0cf', 3.5)
    p.box(-190, -140, 320, 42, '#cfc6b6', 3.5)
    p.box(80, -176, 80, 78, '#e8e0cf', 3.5)
    let w = ''
    for (let x = -208; x < 180; x += 38) w += `M${x} -88h26v24h-26Z`
    for (let x = -178; x < 70; x += 36) w += `M${x} -132h24v20h-24Z`
    p.fill(w + 'M92 -166h54v28h-54Z', '#ffcf7a')
    p.line('M-240 -96H220M-206 -140H146', INK, 4)
    p.glow(-20, -90, 300, '#ffb765', 0.16, 0.5)
    p.glow(170, -186, 34, '#56e08a', 1)
    p.words('REPLICA', -20, -26, '#f0e6cf', { size: 20, weight: 900, gap: 4 })
    for (let i = 0; i < 16; i++) p.line(`M${-210 + i * 26} 8v${14 + ((i * 17) % 30)}`, '#ffb765', 4, 0.35)
    p.line('M-300 6H300', fade('#aeb8d8', 0.4), 2.5)
  },
}

/* ── Howrah Bridge ──────────────────────────────────────────────────────────────────────────── */

/**
 * Its outline, in shares of its height, against how far across it you are (0 to 1): arms that climb to
 * each tower, and a level span hung between them.
 */
export const TOWERS = [0.23, 0.77]
export function chords(t: number) {
  const [a, b] = TOWERS
  if (t <= a || t >= b) {
    const k = t <= a ? t / a : (1 - t) / (1 - b)
    return { top: 0.24 + 0.76 * k ** 1.35, low: 0.07 * Math.sin(Math.PI * k) }
  }
  const k = Math.abs((t - 0.5) / ((b - a) / 2))
  const arm = Math.max(0, (k - 0.36) / 0.64)
  return { top: 0.46 - 0.05 * (k / 0.36) ** 2 * (k < 0.36 ? 1 : 0) - (k < 0.36 ? 0 : 0.05) + 0.59 * arm ** 1.3, low: 0.27 * (1 - arm ** 1.5) }
}

/** The whole of it, seen from the bank: two towers and no pier in the water. */
export const howrah: Drawing = {
  x: -60,
  y: -530,
  w: 1720,
  h: 700,
  draw(p) {
    const L = 1600
    const H = 380
    const deck = -58
    const n = 26
    const at = (i: number) => {
      const { top, low } = chords(i / n)
      return { x: (i / n) * L, top: deck - 8 - top * H, low: deck - 8 - low * H }
    }
    const pts = Array.from({ length: n + 1 }, (_, i) => at(i))
    const join = (key: 'top' | 'low') => pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q[key].toFixed(1)}`).join('')
    const web = pts
      .slice(0, -1)
      .map((q, i) => {
        const r = pts[i + 1]
        const mid = (r.top + r.low) / 2
        return `M${q.x} ${q.top}V${q.low}M${q.x} ${q.top}L${r.x} ${mid}L${q.x} ${q.low}`
      })
      .join('')
    const hangers = pts.map((q) => `M${q.x} ${q.low}V${deck}`).join('')
    p.glow(L / 2, -160, 900, '#b98cff', 0.16, 0.42)
    // The far truss a little behind, then the near one
    p.at(14, -6, () => {
      p.line(web, '#2f2640', 5)
      p.line(join('top') + join('low'), '#2f2640', 9)
    })
    p.line(web, INK, 8.5)
    p.line(web, '#75698f', 4)
    p.line(hangers, '#5f5478', 3.4)
    p.line(join('top') + join('low'), INK, 17)
    p.line(join('top') + join('low'), '#8579a3', 9.5)
    p.line(join('top'), '#ffd0a0', 3, 0.9)
    for (const t of TOWERS) {
      const x = t * L
      const head = deck - H - 24
      p.line(`M${x - 24} ${deck - 6}L${x + 20} ${deck - 90}L${x - 18} ${deck - 170}L${x + 14} ${deck - 250}L${x - 12} ${deck - 330}M${x + 24} ${deck - 6}L${x - 20} ${deck - 90}L${x + 18} ${deck - 170}L${x - 14} ${deck - 250}L${x + 12} ${deck - 330}`, INK, 8)
      p.line(`M${x - 24} ${deck - 6}L${x + 20} ${deck - 90}L${x - 18} ${deck - 170}L${x + 14} ${deck - 250}L${x - 12} ${deck - 330}M${x + 24} ${deck - 6}L${x - 20} ${deck - 90}L${x + 18} ${deck - 170}L${x - 14} ${deck - 250}L${x + 12} ${deck - 330}`, '#75698f', 4)
      p.shape(`M${x - 32} ${deck}L${x - 15} ${head}h9L${x - 21} ${deck}ZM${x + 32} ${deck}L${x + 15} ${head}h-9L${x + 21} ${deck}Z`, '#8579a3', 4)
      p.box(x - 18, head - 8, 36, 10, '#a196c0', 3)
      p.line(`M${x - 27} ${deck - 4}L${x - 12} ${head + 6}`, '#ffd0a0', 2.6)
      p.glow(x, head - 16, 40, '#ff3b2a', 1)
      p.fill(`M${x - 4} ${head - 18}h8v10h-8Z`, '#ff8a7a')
      // What it stands on
      p.shape(`M${x - 50} 8L${x - 38} ${deck + 6}H${x + 38}L${x + 50} 8Z`, '#4a4260', 4)
    }
    p.box(-60, deck - 8, L + 120, 14, '#8579a3', 4)
    p.fill(`M-60 ${deck - 8}h${L + 120}v4h${-L - 120}Z`, '#ffd0a0', 0.8)
    // Its lamps, and what runs across it at any hour
    for (let i = 0; i <= 40; i++) {
      const x = i * 40
      p.glow(x, deck - 20, 20, '#ffc05a', 0.9)
      p.fill(`M${x - 2.500} ${deck - 23}h5v5h-5Z`, '#fff0c0')
      p.line(`M${x} 14v${40 + ((i * 29) % 60)}`, '#ffb765', 5, 0.3)
      p.line(`M${x + 6} 22v${20 + ((i * 17) % 40)}`, '#ffd98a', 2.5, 0.35)
    }
    p.fill(`M210 ${deck - 24}h46v16h-46ZM760 ${deck - 22}h26v14h-26ZM1130 ${deck - 26}h50v18h-50Z`, '#241c30')
    p.fill(`M214 ${deck - 20}h38v5h-38ZM1134 ${deck - 22}h42v6h-42Z`, '#ffcf7a')
    for (const t of TOWERS) p.line(`M${t * L} 14V120`, '#ff5a44', 6, 0.4)
  },
}

/* The same bridge from the road: one beam of it, laid along x. Everything up there is put together from these. */

/** A main chord: solid, riveted. 400 long. */
export const chord: Drawing = {
  x: 0,
  y: -30,
  w: 400,
  h: 60,
  draw(p) {
    p.fill('M0 -27H400V27H0Z', INK)
    p.fill('M0 -21H400V21H0Z', '#6a6186')
    p.fill('M0 -21H400V-12H0Z', '#a196c0')
    p.fill('M0 10H400V21H0Z', '#453d5c')
    let rivets = ''
    for (let x = 12; x < 400; x += 22) rivets += `M${x} -4h.1M${x} 6h.1`
    p.line(rivets, '#2f2942', 6)
    p.line('M0 -20H400', '#ffcf9a', 2.4, 0.7)
  },
}

/** A web member: two angles laced together. 400 long. */
export const lattice: Drawing = {
  x: 0,
  y: -22,
  w: 400,
  h: 44,
  draw(p) {
    let lace = 'M0 -12'
    for (let i = 1; i <= 16; i++) lace += `L${i * 25} ${i % 2 ? 12 : -12}`
    p.line(lace, INK, 9)
    p.line(lace, '#5a5176', 4)
    for (const y of [-14, 14]) {
      p.fill(`M0 ${y - 7}H400V${y + 7}H0Z`, INK)
      p.fill(`M0 ${y - 4}H400V${y + 4}H0Z`, y < 0 ? '#8d82ad' : '#574e72')
    }
  },
}

/** A hanger, holding the road up. 400 long. */
export const hanger: Drawing = {
  x: 0,
  y: -12,
  w: 400,
  h: 24,
  draw(p) {
    p.fill('M0 -10H400V10H0Z', INK)
    p.fill('M0 -6H400V6H0Z', '#6a6186')
    p.fill('M0 -6H400V-2H0Z', '#a196c0')
  },
}

/** Close to the eye, against the light: the near side of the bridge as it goes past. */
export const shadow: Drawing = {
  x: 0,
  y: -20,
  w: 400,
  h: 40,
  draw(p) {
    p.fill('M0 -12H400V12H0Z', '#0c0912')
    p.fill('M0 -12H400V-8H0Z', '#4a3a55')
  },
}

export const gusset = (p: Pen, x: number, y: number, r: number) => p.shape(`M${x - r} ${y - r * 0.5}L${x - r * 0.5} ${y - r}H${x + r * 0.5}L${x + r} ${y - r * 0.5}V${y + r * 0.5}L${x + r * 0.5} ${y + r}H${x - r * 0.5}L${x - r} ${y + r * 0.5}Z`, '#7a6f98', 4)

/** The bridge's own railing. Tiles every 300. */
export const bridgeRail: Drawing = {
  x: 0,
  y: -120,
  w: 300,
  h: 124,
  draw(p) {
    p.line('M8 -96L74 -10M74 -96L8 -10M82 -96L148 -10M148 -96L82 -10M156 -96L222 -10M222 -96L156 -10M230 -96L296 -10M296 -96L230 -10', INK, 9)
    p.line('M8 -96L74 -10M74 -96L8 -10M82 -96L148 -10M148 -96L82 -10M156 -96L222 -10M222 -96L156 -10M230 -96L296 -10M296 -96L230 -10', '#5a5176', 3.6)
    p.box(0, -104, 300, 12, '#8579a3', 3.5)
    p.box(0, -14, 300, 14, '#5a5176', 3.5)
    p.fill('M0 -104H300V-100H0Z', '#ffcf9a', 0.8)
    for (const x of [0, 78, 152, 226]) p.box(x - 5, -112, 10, 112, '#6a6186', 3)
  },
}

/** A brick clock tower across the river, where everybody on this bridge is late for something. */
export const station: Drawing = {
  x: -520,
  y: -420,
  w: 1040,
  h: 440,
  draw(p) {
    const BRICK = '#7a3f3a'
    p.box(-480, -170, 960, 180, BRICK, 4)
    for (const x of [-400, -160, 160, 400]) {
      p.box(x - 46, -300, 92, 310, BRICK, 4)
      p.shape(`M${x - 54} -300L${x} -350L${x + 54} -300Z`, '#a86a58', 3.5)
      p.shape(`M${x - 18} -200V-236a18 18 0 0 1 36 0V-200Z`, '#f4b45e', 3)
    }
    p.box(-486, -182, 972, 14, '#a86a58', 3)
    let w = ''
    for (let x = -470; x < 470; x += 40) w += `M${x} -40v-74a13 13 0 0 1 26 0v74Z`
    p.fill(w, '#f4b45e', 0.85)
    p.box(-44, -400, 88, 230, BRICK, 4)
    p.shape('M-28 -340a28 28 0 1 0 56 0a28 28 0 1 0 -56 0Z', '#fff0cf', 4)
    p.line('M0 -340V-358M0 -340H12', INK, 5)
    p.glow(0, -340, 80, '#ffd38a', 0.6)
    p.shape('M-52 -400L0 -418L52 -400Z', '#a86a58', 3)
  },
}
