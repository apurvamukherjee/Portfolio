import { INK, SANS, seeded, SLAB, TYPE, type Drawing, type Pen } from '../pen'

/** What stands on the pavement, close to him. 0 0 is the foot of it. */

const IRON = '#43504a'
const IRON_LIT = '#6b7d75'
const stand = (x: number, h: number, w: number, draw: (p: Pen) => void, below = 8): Drawing => ({ x, y: -h, w, h: h + below, draw })

/** The three-armed lamps of Calcutta. */
export const lamp = stand(-190, 725, 380, (p) => {
  p.glow(0, -540, 180, '#ffc05a', 0.62)
  p.shape('M-9 -4L-5 -470H5L9 -4Z', IRON, 3.5)
  p.fill('M-6 -470H-2L-3 -4H-7Z', IRON_LIT)
  p.shape('M-20 0L-14 -90H14L20 0Z', IRON, 3.5)
  p.box(-18, -100, 36, 12, IRON_LIT, 3)
  p.box(-12, -300, 24, 9, IRON_LIT, 3)
  p.line('M0 -470V-520M0 -486C-40 -476 -66 -492 -66 -522M0 -486C40 -476 66 -492 66 -522', INK, 14)
  p.line('M0 -470V-520M0 -486C-40 -476 -66 -492 -66 -522M0 -486C40 -476 66 -492 66 -522', IRON_LIT, 6)
  for (const [x, y] of [[-66, -524], [66, -524], [0, -532]]) {
    p.shape(`M${x - 8} ${y}h16v8h-16Z`, IRON, 3)
    p.shape(`M${x - 21} ${y - 21}a21 21 0 1 0 42 0a21 21 0 1 0 -42 0Z`, '#ffd98c', 3.5)
    p.fill(`M${x - 13} ${y - 25}a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z`, '#fffbe6')
    p.shape(`M${x - 7} ${y - 42}h14l-7 -14Z`, IRON, 2.6)
  }
})

/** Holds the tram's wire up, and everybody's posters. */
export const wirePole = stand(-150, 620, 320, (p) => {
  p.shape('M-8 0L-6 -600H6L8 0Z', '#3a4450', 3.5)
  p.fill('M-6 -600H-2L-4 0H-8Z', '#66747f')
  p.line('M0 -560H150M0 -590L120 -560M0 -520C40 -524 60 -540 70 -560', INK, 9)
  p.line('M0 -560H150M0 -590L120 -560M0 -520C40 -524 60 -540 70 -560', '#66747f', 3.5)
  p.box(-9, -608, 18, 10, '#66747f', 3)
  p.at(-17, -230, () => {
    p.box(0, 0, 34, 46, '#e8d9b6', 2.4)
    p.words('WANTED', 17, 10, '#3a1a14', { size: 7.5, font: SLAB, weight: 800 })
    p.fill('M5 13h24v26h-24Z', '#7a1512')
    p.fill('M9 39C9 29 12 27 13 25C11 17 14 14 17 14C20 14 23 17 21 25C22 27 25 29 25 39Z', '#120c10')
    p.fill('M13 21l3.500 1l-3.500 1ZM21 21l-3.500 1l3.500 1Z', '#fff')
  }, 1.25, -3)
})

const legs = (p: Pen, x: number, colour: string, spread = 12, h = 92) => {
  p.line(`M${x - 6} ${-h}L${x - spread} -8M${x + 6} ${-h}L${x + spread} -8`, INK, 23)
  p.line(`M${x - 6} ${-h}L${x - spread} -8M${x + 6} ${-h}L${x + spread} -8`, colour, 16)
  p.fill(`M${x - spread - 9} -10h22v10h-22ZM${x + spread - 9} -10h24v10h-24Z`, INK)
}
const head = (p: Pen, x: number, y: number, skin = '#6a4030', hair = '#120e14') => {
  p.shape(`M${x - 16} ${y}a16 18 0 1 0 32 0a16 18 0 1 0 -32 0Z`, skin, 3)
  p.fill(`M${x - 17} ${y - 2}C${x - 18} ${y - 26} ${x + 18} ${y - 26} ${x + 17} ${y - 4}C${x + 6} ${y - 12} ${x - 8} ${y - 12} ${x - 17} ${y - 2}Z`, hair)
}
const body = (p: Pen, x: number, y: number, colour: string, h = 74, w = 25) =>
  p.shape(`M${x - w} ${y + h}L${x - w + 2} ${y + 14}C${x - w + 4} ${y} ${x + w - 4} ${y} ${x + w - 2} ${y + 14}L${x + w} ${y + h}Z`, colour, 3.2)

/** Tea, at any hour, and the three who are always there. */
export const teaStall = stand(-40, 330, 470, (p) => {
  p.glow(150, -170, 230, '#ffb24a', 0.62)
  p.line('M30 -8V-262M270 -8V-262', INK, 13)
  p.line('M30 -8V-262M270 -8V-262', '#7a5230', 7)
  p.shape('M4 -262L36 -306H266L298 -262Z', '#2f6a7a', 3.5)
  p.fill('M36 -306h38L52 -262H4ZM112 -306h38L150 -262H100ZM190 -306h38L248 -262H200Z', '#e8d9b0')
  p.line('M4 -262H298', INK, 4)
  p.box(70, -254, 160, 32, '#7a1512', 3)
  p.words('CHA · ₹10', 150, -231, '#ffe6b0', { size: 21, font: SANS, weight: 800, gap: 1 })
  p.line('M150 -222V-206', INK, 3)
  p.glow(150, -196, 60, '#fff0c0', 1)
  p.shape('M141 -198a9 11 0 1 0 18 0a9 11 0 1 0 -18 0Z', '#fff6d6', 2.6)
  // The one who makes it
  body(p, 196, -178, '#d9d2c0', 80)
  head(p, 196, -196, '#5a3626', '#3a3a40')
  p.line('M178 -156L146 -128', INK, 15)
  p.line('M178 -156L146 -128', '#5a3626', 9)
  p.box(20, -112, 260, 18, '#a56f42', 3.5)
  p.box(28, -94, 244, 88, '#7a4a2c', 3.5)
  p.words('CODE SYNTH TEA CO.', 150, -42, '#ffd38a', { size: 19, font: SLAB, weight: 800, gap: 1 })
  p.shape('M108 -112V-134C108 -150 152 -150 152 -134V-112ZM152 -132L170 -144', '#c4cad0', 3)
  p.line('M120 -156C114 -170 128 -178 120 -194M138 -156C132 -172 148 -180 138 -198', '#fff', 4, 0.6)
  p.line('M44 -112v-14h14v14M66 -112v-14h14v14M238 -112v-20h18v20', INK, 5)
  p.fill('M46 -124h10v12h-10ZM68 -124h10v12h-10Z', '#c9713a')
  // The two who drink it
  legs(p, 334, '#3a4658')
  body(p, 334, -166, '#6a3a5a')
  head(p, 332, -186)
  p.line('M318 -140L300 -120', INK, 14)
  p.line('M318 -140L300 -120', '#6a3a5a', 8)
  p.fill('M292 -128h12v13h-12Z', '#c9713a')
  legs(p, 392, '#6a5a48', 9)
  body(p, 392, -174, '#3f7a6a')
  head(p, 392, -194, '#7a4c38')
})

/** Late, and prepared for it. */
export const walker = stand(-70, 330, 190, (p) => {
  legs(p, 0, '#2c3446', 22)
  body(p, 0, -178, '#8a3a3a', 88)
  head(p, 2, -198)
  p.line('M12 -150L22 -190V-268', INK, 13)
  p.line('M12 -150L22 -190', '#8a3a3a', 7)
  p.shape('M-52 -246C-44 -304 90 -304 98 -246C86 -256 74 -256 62 -246C50 -258 36 -258 22 -246C8 -258 -6 -258 -18 -246C-30 -256 -42 -256 -52 -246Z', '#2a2733', 3.5)
  p.line('M22 -290C4 -280 -12 -266 -18 -248M22 -290C40 -280 56 -266 62 -248M22 -290V-302', '#5b566e', 3)
}, 8)

export const couple = stand(-60, 260, 190, (p) => {
  legs(p, 0, '#3a4658', 14)
  body(p, 0, -170, '#c9862a', 82)
  head(p, 0, -190)
  p.shape('M44 0L52 -92H92L100 0Z', '#8f2a5a', 3.2)
  body(p, 72, -156, '#c2457c', 72, 22)
  head(p, 72, -176, '#7a4c38')
  p.fill('M84 -188C100 -176 100 -140 92 -120C88 -140 86 -160 80 -172Z', '#120e14')
  p.line('M20 -146L52 -132', INK, 14)
  p.line('M20 -146L52 -132', '#c9862a', 8)
})

/** She has the whole pavement, and knows it. */
export const dog = stand(-60, 100, 150, (p) => {
  p.line('M-36 -46C-54 -56 -54 -76 -44 -84', INK, 13)
  p.line('M-36 -46C-54 -56 -54 -76 -44 -84', '#b98a5a', 7)
  p.line('M-28 -28V-4M-12 -26V-4M26 -26V-4M40 -30V-4', INK, 14)
  p.line('M-28 -28V-4M-12 -26V-4M26 -26V-4M40 -30V-4', '#b98a5a', 7)
  p.shape('M-40 -46C-36 -62 30 -62 44 -54C52 -46 48 -26 40 -24H-32C-44 -26 -44 -40 -40 -46Z', '#b98a5a', 3.5)
  p.shape('M34 -52C34 -76 60 -82 68 -72C72 -64 84 -62 82 -54C78 -46 62 -46 52 -44C42 -42 34 -44 34 -52Z', '#b98a5a', 3.5)
  p.fill('M42 -72C36 -84 40 -92 48 -88C54 -84 56 -76 52 -70Z', '#7a5230')
  p.fill('M60 -66a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM78 -58a3.500 3 0 1 0 7 0a3.500 3 0 1 0 -7 0Z', INK)
})

export const letterBox = stand(-40, 170, 80, (p) => {
  p.shape('M-26 0V-126C-26 -156 26 -156 26 -126V0Z', '#b3201b', 3.5)
  p.fill('M-26 0V-126C-26 -146 -8 -150 -2 -150C-14 -140 -14 -60 -12 0Z', '#e0483a')
  p.box(-32, -134, 64, 10, '#8f1512', 3)
  p.box(-15, -110, 30, 7, INK, 1)
  p.box(-14, -92, 28, 30, '#f3e8cf', 2.4)
  p.box(-32, -12, 64, 12, '#2a2733', 3)
})

/** Cold, on wheels, out in the rain. */
export const frostCart = stand(-30, 290, 260, (p) => {
  p.line('M170 -110V-250', INK, 9)
  p.line('M170 -110V-250', '#c4cad0', 4)
  p.shape('M80 -236C90 -292 250 -292 260 -236Z'.replace(/260/g, '222').replace(/250/g, '214'), '#5fc4dc', 3.5)
  p.fill('M118 -276C108 -262 104 -248 104 -236H132C132 -252 136 -268 144 -280ZM176 -280C186 -268 190 -252 190 -236H206C204 -254 198 -268 186 -276Z', '#eafaff')
  p.box(10, -132, 190, 92, '#e8f6fb', 3.5)
  p.fill('M10 -62h190v22h-190Z', '#5fc4dc')
  p.words('FROST', 105, -82, '#1b7f9c', { size: 38, font: SANS, weight: 900, gap: 3 })
  p.glow(105, -100, 130, '#a5ecff', 0.4)
  p.shape('M18 -132V-146H64V-132ZM74 -132V-146H120V-132Z', '#9fc4d0', 3)
  for (const x of [48, 162]) {
    p.shape(`M${x - 24} -24a24 24 0 1 0 48 0a24 24 0 1 0 -48 0Z`, '#1f1e25', 3.5)
    p.shape(`M${x - 11} -24a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z`, '#c4cad0', 2.6)
  }
  p.line('M200 -118H226', INK, 9)
})

/** Balloons to shoot at, on the Maidan, any evening for a hundred years. */
export const balloonStall = stand(-20, 300, 330, (p) => {
  p.glow(150, -150, 200, '#ffd38a', 0.4)
  p.box(10, -250, 280, 176, '#2b3a5a', 4)
  p.box(0, -286, 300, 40, '#c9382a', 3.5)
  p.words('AIMFORGE', 150, -256, '#fff0cf', { size: 30, font: SANS, weight: 900, gap: 4 })
  const rand = seeded(8)
  const inks = ['#ff5a44', '#ffc23a', '#56c08a', '#6fb1e0', '#ff7ab0']
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 9; x++) {
      if (rand() < 0.14) continue
      const [cx, cy] = [32 + x * 29.500, -226 + y * 38]
      p.shape(`M${cx - 11} ${cy}a11 13 0 1 0 22 0a11 13 0 1 0 -22 0Z`, inks[Math.floor(rand() * 5)], 2)
      p.fill(`M${cx - 6} ${cy - 5}a3 4 0 1 0 6 0a3 4 0 1 0 -6 0Z`, '#fff', 0.7)
    }
  p.line('M22 -74V-4M278 -74V-4', INK, 12)
  p.line('M22 -74V-4M278 -74V-4', '#7a5230', 6)
})

/** The Maidan's trees are older than the city's street names. */
export const tree = stand(-330, 760, 660, (p) => {
  p.shape('M-34 0C-22 -60 -30 -150 -20 -250C-40 -320 -120 -360 -170 -420L-150 -432C-100 -390 -40 -370 -8 -330C-6 -400 -16 -460 -30 -520L-6 -526C10 -470 16 -400 18 -340C60 -390 110 -400 160 -450L176 -436C130 -380 60 -350 34 -280C26 -180 28 -80 44 0Z', '#241d28', 4)
  p.fill('M-20 -10C-10 -80 -18 -170 -8 -250C-6 -180 0 -90 -4 -10Z', '#4a3a44')
  const leaf = (x: number, y: number, r: number, paint: string, line: boolean) => {
    const d = `M${x - r} ${y}C${x - r * 1.1} ${y - r * 0.5} ${x - r * 0.7} ${y - r * 0.7} ${x - r * 0.5} ${y - r * 0.6}C${x - r * 0.4} ${y - r * 1.05} ${x + r * 0.4} ${y - r * 1.05} ${x + r * 0.45} ${y - r * 0.62}C${x + r * 0.85} ${y - r * 0.72} ${x + r * 1.12} ${y - r * 0.2} ${x + r} ${y + r * 0.1}C${x + r * 0.9} ${y + r * 0.5} ${x - r * 0.8} ${y + r * 0.5} ${x - r} ${y}Z`
    if (line) p.shape(d, paint, 4)
    else p.fill(d, paint)
  }
  for (const [x, y, r] of [[-170, -440, 130], [160, -460, 130], [-40, -560, 150], [70, -620, 110], [-110, -590, 100]]) leaf(x, y, r, '#1c3230', true)
  for (const [x, y, r] of [[-190, -470, 84], [150, -500, 84], [-60, -610, 96], [60, -660, 70]]) leaf(x, y, r, '#2c4e44', false)
  p.line('M-240 -470C-220 -510 -190 -520 -160 -510M100 -520C130 -550 170 -545 200 -520M-110 -650C-80 -690 -30 -690 0 -670', '#6b9a76', 6, 0.7)
})

/** Iron, waist high, all the way round the green. Tiles every 400. */
export const fence: Drawing = {
  x: 0,
  y: -120,
  w: 400,
  h: 124,
  draw(p) {
    let bars = ''
    let tips = ''
    for (let x = 10; x < 400; x += 20) {
      bars += `M${x} -4V-92`
      tips += `M${x - 5} -92L${x} -108L${x + 5} -92Z`
    }
    p.line(bars, INK, 8)
    p.line(bars, '#4a5a58', 3.4)
    p.line('M0 -20H400M0 -78H400', INK, 10)
    p.line('M0 -20H400M0 -78H400', '#5f726e', 4.4)
    p.fill(tips, '#c9a24a')
  },
}

/** The wall along the river: balusters, white and blue like every kerb here. Tiles every 480. */
export const parapet: Drawing = {
  x: 0,
  y: -110,
  w: 480,
  h: 114,
  draw(p) {
    let posts = ''
    for (let x = 70; x < 470; x += 34) posts += `M${x - 9} -12C${x - 4} -30 ${x - 12} -46 ${x - 6} -76H${x + 6}C${x + 12} -46 ${x + 4} -30 ${x + 9} -12Z`
    p.shape(posts, '#8f97ab', 3)
    p.box(0, -16, 480, 18, '#6b7288', 3.5)
    p.box(0, -90, 480, 18, '#aab2c6', 3.5)
    p.fill('M0 -90H480V-84H0Z', '#e4e9f4', 0.7)
    p.shape('M8 2V-104H50V2Z', '#aab2c6', 3.5)
    p.fill('M8 -52H50V2H8Z', '#4a6fb0')
    p.box(2, -110, 54, 10, '#c3cadb', 3.5)
  },
}

/** Marigolds by the kilo, under one bulb. */
export const flowerStall = stand(-20, 280, 390, (p) => {
  p.glow(170, -170, 220, '#ffb24a', 0.65)
  p.line('M10 -4V-230M340 -4V-230', INK, 12)
  p.line('M10 -4V-230M340 -4V-230', '#7a5230', 6)
  p.shape('M-8 -226L20 -262H330L358 -226Z', '#6a4a7a', 3.5)
  for (let i = 0; i < 12; i++) {
    const x = 28 + i * 27
    const long = 78 + ((i * 37) % 46)
    p.line(`M${x} -222v${long}`, INK, 17)
    p.line(`M${x} -222v${long}`, ['#ffab24', '#e8641a', '#ffd34a', '#f3efe2'][i % 4], 12)
    p.line(`M${x} -218v${long - 8}`, ['#ffd98a', '#ffab5a', '#fff0b0', '#ffffff'][i % 4], 4, 0.8)
  }
  p.glow(176, -206, 50, '#fff0c0', 1)
  for (const [x, c, d] of [[50, '#e8861a', '#ffc23a'], [140, '#d9431f', '#ff8a3a'], [232, '#f2b51e', '#ffe07a'], [308, '#c2305a', '#ff7aa0']] as const) {
    p.shape(`M${x - 44} -4L${x - 36} -36H${x + 36}L${x + 44} -4Z`, '#8a5a34', 3)
    p.shape(`M${x - 40} -36a40 32 0 0 1 80 0Z`, c, 3)
    for (let i = 0; i < 7; i++) p.fill(`M${x - 28 + (i % 4) * 16} ${-44 - Math.floor(i / 4) * 12}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z`, d)
  }
  body(p, 366 - 12, -120, '#a33a5a', 74, 24)
  head(p, 354, -140, '#6a4030')
  p.shape('M322 -4L330 -48H378L386 -4Z', '#a33a5a', 3.2)
})

/** Bigger than the shop it advertises. */
const hoarding = (name: string, line: string, paint: string, ink: string, art: (p: Pen) => void) =>
  stand(-20, 600, 520, (p) => {
    p.line('M70 0V-300M410 0V-300M70 -40L410 -270M410 -40L70 -270', INK, 11)
    p.line('M70 0V-300M410 0V-300', '#5b6672', 5)
    p.line('M70 -40L410 -270M410 -40L70 -270', '#3a434d', 4)
    p.box(0, -560, 480, 264, '#14121a', 5)
    p.box(12, -548, 456, 240, paint, 3)
    const { c } = p
    c.save()
    c.beginPath()
    c.rect(12, -548, 456, 240)
    c.clip()
    art(p)
    c.restore()
    p.words(name, 34, -352, ink, { size: 58, font: SANS, weight: 900, align: 'left', gap: 2 })
    p.words(line, 36, -326, ink, { size: 18, font: TYPE, weight: 600, align: 'left' })
    for (const x of [80, 240, 400]) {
      p.line(`M${x} -560V-584H${x + 26}`, INK, 6)
      p.glow(x + 26, -574, 70, '#fff0c0', 0.8)
      p.fill(`M${x + 16} -588h22v9h-22Z`, '#fff6d6')
    }
  })

export const visorBoard = hoarding('VISOR', 'the notch gets a job', '#10131f', '#f2f5ff', (p) => {
  p.fill('M12 -548h456v240h-456Z', p.down(-548, -308, [0, '#3a2a6a'], [0.6, '#1a1838'], [1, '#0c0e1a']))
  p.fill('M150 -548h180v26c0 14 -8 22 -22 22h-136c-14 0 -22 -8 -22 -22Z', '#000')
  p.line('M282 -526v8M292 -532v20M302 -528v12M312 -524v4', '#ff4a5a', 5)
  p.shape('M168 -536h22v22h-22Z', '#ffb13d', 2)
  p.fill('M330 -470a60 60 0 1 0 120 0a60 60 0 1 0 -120 0Z', '#ff8a5a', 0.25)
})

export const lifeBoard = hoarding('LIFEOS', 'nine trackers in one', '#e8ddc6', '#1d2a24', (p) => {
  p.fill('M300 -560a150 150 0 1 0 300 0a150 150 0 1 0 -300 0Z', '#e0573a')
  p.fill('M12 -430L120 -510L200 -440L300 -520L468 -420V-404H12Z', '#3f7a6a', 0.9)
  p.fill('M12 -404H468V-396H12Z', '#1d2a24')
})
