import { fade, INK, SANS, SLAB, TYPE, type Drawing, type Pen } from '../pen'

/**
 * Who else is out: the taxis, the tram, a late bus, an auto, a hand-pulled rickshaw. All of them face the
 * way he is going, and all of them are generic: no maker's badge on anything. 0 0 is the ground at the back.
 */

const TYRE = '#1f1e25'

/** Wheels are drawn apart, so they can turn. */
export const wheel: Drawing = {
  x: -40,
  y: -40,
  w: 80,
  h: 80,
  draw(p) {
    p.shape('M-34 0a34 34 0 1 0 68 0a34 34 0 1 0 -68 0Z', TYRE, 3.5)
    p.shape('M-19 0a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z', '#a9adb5', 2.6)
    p.line('M0 -14V14M-14 0H14M-10 -10L10 10M10 -10L-10 10', '#5d616b', 4)
    p.fill('M-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z', '#e6e9ee')
  },
}

export const cartWheel: Drawing = {
  x: -76,
  y: -76,
  w: 152,
  h: 152,
  draw(p) {
    p.line('M-68 0a68 68 0 1 0 136 0a68 68 0 1 0 -136 0', INK, 14)
    p.line('M-68 0a68 68 0 1 0 136 0a68 68 0 1 0 -136 0', '#8a5a34', 7)
    p.line('M0 -64V64M-64 0H64M-45 -45L45 45M45 -45L-45 45', INK, 8)
    p.line('M0 -64V64M-64 0H64M-45 -45L45 45M45 -45L-45 45', '#a56f42', 4)
    p.shape('M-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z', '#6a4228', 3)
  },
}

const lampLight = (p: Pen, x: number, y: number) => {
  p.glow(x + 6, y, 74, '#ffe6a0', 0.7)
  p.shape(`M${x - 6} ${y - 11}a11 11 0 1 0 12 0Z`, '#fff3c4', 3)
}
const tail = (p: Pen, x: number, y: number, h = 18) => {
  p.glow(x, y + h / 2, 46, '#ff3b2a', 0.75)
  p.box(x - 4, y, 9, h, '#ff5a44', 2.6)
}
const person = (p: Pen, x: number, y: number, s = 1, colour = '#241824') =>
  p.at(x, y, () => p.fill('M-20 0C-20 -30 -10 -38 0 -38C10 -38 20 -30 20 0ZM-12 -52a12 14 0 1 0 24 0a12 14 0 1 0 -24 0Z', colour), s)

/** The yellow taxi, round in every corner. */
export const taxi: Drawing = {
  x: -70,
  y: -214,
  w: 660,
  h: 224,
  draw(p) {
    p.fill('M20 -14H500V-2H20Z', '#000', 0.5)
    // Cabin
    p.shape('M118 -112C136 -168 158 -186 210 -188H318C356 -186 384 -156 410 -112Z', '#f2b51e', 4)
    p.shape('M136 -114C150 -156 168 -172 206 -174H250V-114Z', '#2b3245', 3)
    p.shape('M262 -174H314C344 -172 368 -148 388 -114H262Z', '#2b3245', 3)
    p.fill('M150 -118L186 -170H206L170 -118ZM286 -118L316 -172L330 -166L304 -118Z', '#7f93b5', 0.5)
    person(p, 316, -112, 0.92)
    person(p, 206, -112, 0.8, '#1b1522')
    // Body
    p.shape('M6 -60C4 -96 30 -112 84 -114H416C478 -112 512 -98 520 -66L522 -34C520 -26 514 -24 506 -24H20C10 -24 6 -30 6 -40Z', '#f2b51e', 4)
    p.fill('M6 -60C5 -70 7 -78 11 -84H516C519 -78 520 -72 520 -66L522 -34C520 -26 514 -24 506 -24H20C10 -24 6 -30 6 -40Z', '#c98a12')
    p.fill('M12 -72H518L521 -58H8Z', '#1f58a8')
    p.fill('M30 -106C60 -112 90 -110 120 -110H410C450 -108 480 -102 500 -94', '#ffe07a', 0.55)
    p.line('M256 -112V-28M136 -110C130 -70 134 -44 150 -28M392 -110C398 -78 396 -50 384 -28', INK, 3)
    p.line('M226 -92h16M360 -92h16', '#e8edf2', 5)
    p.words('NO REFUSAL', 256, -60, '#fff', { size: 14, weight: 800, gap: 2 })
    // Arches, bumpers, roof light
    p.fill('M58 -24a44 44 0 0 1 88 0ZM374 -24a44 44 0 0 1 88 0Z', INK)
    p.shape('M-4 -46H26V-32H-4ZM500 -46H532V-32H500Z', '#c4cad0', 3)
    p.shape('M228 -206H296V-188H228Z', '#fff3c4', 3)
    p.words('TAXI', 262, -192, '#8f1512', { size: 13, font: SANS, weight: 900, gap: 2 })
    p.glow(262, -198, 60, '#ffe6a0', 0.6)
    lampLight(p, 512, -74)
    tail(p, 6, -88)
  },
}

/** Three wheels, green and yellow, a horn bigger than the engine. */
export const auto: Drawing = {
  x: -60,
  y: -226,
  w: 420,
  h: 236,
  draw(p) {
    p.fill('M20 -12H270V-2H20Z', '#000', 0.5)
    p.shape('M20 -110C14 -190 30 -214 70 -216H190C226 -212 250 -170 262 -112Z', '#f0b92a', 4)
    p.shape('M36 -112C32 -176 44 -198 74 -200H112V-112Z', '#2b2032', 3)
    p.shape('M124 -200H186C212 -196 232 -160 242 -112H124Z', '#2b2032', 3)
    person(p, 78, -110, 0.92, '#4a3040')
    person(p, 186, -110, 0.92, '#3a2a48')
    p.shape('M8 -112H262L288 -70C292 -54 288 -40 276 -34H24C8 -34 2 -50 4 -70Z', '#1f8a56', 4)
    p.fill('M4 -70C3 -78 5 -90 7 -100H270L282 -80L6 -78Z', '#4fc083', 0.6)
    p.fill('M20 -66H200V-50H20Z', '#f0b92a')
    p.words('BEZEL', 162, -53, '#1d3a2a', { size: 13, font: SANS, weight: 900, gap: 2 })
    p.line('M116 -112V-36', INK, 3)
    p.fill('M28 -34a36 36 0 0 1 72 0ZM222 -34a34 34 0 0 1 68 0Z', INK)
    p.line('M240 -120L262 -138', INK, 6)
    p.glow(286, -84, 66, '#ffe6a0', 0.7)
    p.shape('M276 -94a10 10 0 1 0 16 4Z', '#fff3c4', 3)
    tail(p, 8, -100)
  },
}

/** Sixty seats, nine people, one of them asleep. */
export const bus: Drawing = {
  x: -70,
  y: -350,
  w: 900,
  h: 360,
  draw(p) {
    p.fill('M20 -14H740V-2H20Z', '#000', 0.5)
    p.shape('M4 -300C4 -326 14 -336 40 -336H716C742 -336 752 -322 754 -296L760 -40C760 -32 754 -28 746 -28H14C6 -28 4 -34 4 -42Z', '#2c6fb0', 4)
    p.fill('M4 -150H757L760 -40C760 -32 754 -28 746 -28H14C6 -28 4 -34 4 -42Z', '#1c4a7c')
    p.fill('M4 -166H757V-144H4Z', '#f4c542')
    p.fill('M20 -330H730C742 -328 748 -320 750 -308H8C10 -322 14 -328 20 -330Z', '#8fc0ec', 0.5)
    for (let i = 0; i < 7; i++) {
      p.box(28 + i * 86, -290, 72, 100, '#f4c777', 3.5)
      p.fill(`M${32 + i * 86} -286h64v40h-64Z`, '#fff0c4', 0.6)
      p.line(`M${28 + i * 86} -240h72`, INK, 2.6)
    }
    person(p, 66, -190, 1.1)
    person(p, 324, -190, 1.1)
    p.at(420, -190, () => person(p, 0, 0, 1.1), 1, 16)
    person(p, 578, -190, 1.1, '#2a1c30')
    p.shape('M640 -296H728C738 -296 742 -286 743 -276L746 -180H640Z', '#2b3245', 3.5)
    person(p, 690, -180, 1.15, '#1a1420')
    p.box(636, -326, 112, 26, '#15121b', 3)
    p.words('HOWRAH', 692, -307, '#ffb32a', { size: 19, font: TYPE, gap: 2 })
    p.words('SUPERDOCK LINE', 300, -86, '#f4c542', { size: 34, font: SLAB, weight: 800, gap: 3 })
    p.line('M602 -186V-34M20 -122H596', INK, 3)
    p.fill('M96 -28a50 50 0 0 1 100 0ZM580 -28a50 50 0 0 1 100 0Z', INK)
    p.shape('M744 -60H768V-42H744ZM-6 -60H12V-42H-6Z', '#c4cad0', 3)
    lampLight(p, 748, -96)
    tail(p, 4, -128, 26)
  },
}

/** Asia's oldest, and in no hurry. Two cars, one conductor. */
export const tram: Drawing = {
  x: -60,
  y: -520,
  w: 1190,
  h: 530,
  draw(p) {
    p.fill('M20 -14H1010V-2H20Z', '#000', 0.5)
    // Up to the wire
    p.line('M700 -338L650 -430L716 -505M716 -338L770 -430L716 -505', INK, 9)
    p.line('M700 -338L650 -430L716 -505M716 -338L770 -430L716 -505', '#7d8590', 4)
    p.line('M672 -508H760', '#aeb6c0', 7)
    p.glow(716, -510, 46, '#bfe6ff', 0.9)
    const car = (x: number, w: number, n: number, cab: boolean) => {
      p.shape(`M${x} -290C${x} -318 ${x + 14} -330 ${x + 40} -332H${x + w - 40}C${x + w - 14} -330 ${x + w} -318 ${x + w} -290V-46H${x}Z`, '#f0e6cf', 4)
      p.fill(`M${x} -166H${x + w}V-46H${x}Z`, '#8f2a2a')
      p.fill(`M${x} -176H${x + w}V-160H${x}Z`, '#e8c25a')
      p.fill(`M${x} -72H${x + w}V-46H${x}Z`, '#5a1a1e')
      p.shape(`M${x + 24} -332H${x + w - 24}L${x + w - 44} -350H${x + 44}Z`, '#6a6f7a', 3)
      const each = (w - 60) / n
      for (let i = 0; i < n; i++) {
        p.box(x + 34 + i * each, -300, each - 14, 108, '#f8c565', 3.5)
        p.fill(`M${x + 38 + i * each} -296h${each - 22}v44h${22 - each}Z`, '#fff2ca', 0.65)
        p.line(`M${x + 34 + i * each} -252h${each - 14}`, INK, 2.6)
      }
      if (cab) p.line(`M${x + w - 34} -314V-50`, INK, 3)
    }
    car(0, 440, 5, false)
    car(462, 500, 6, true)
    p.line('M436 -74H466', INK, 12)
    for (const [x, s] of [[70, 1.15], [156, 1.05], [330, 1.15], [540, 1.1], [772, 1.15], [850, 1.05]]) person(p, x, -192, s, x === 850 ? '#4a2a30' : '#2a1c2c')
    p.words('KOMODO', 220, -104, '#f0d9a0', { size: 38, font: SLAB, weight: 800, gap: 5 })
    p.words('No. 25  ESPLANADE', 706, -106, '#f0d9a0', { size: 32, font: SLAB, weight: 800, gap: 2 })
    p.box(820, -328, 122, 26, '#15121b', 3)
    p.words('ESPLANADE', 881, -310, '#ffb32a', { size: 16, font: TYPE, gap: 1 })
    for (const x of [90, 330, 560, 846]) {
      p.shape(`M${x - 46} -46H${x + 46}L${x + 34} -22H${x - 34}Z`, '#2a2833', 3)
      p.shape(`M${x - 40} -20a20 20 0 1 0 40 0a20 20 0 1 0 -40 0ZM${x + 2} -20a20 20 0 1 0 40 0a20 20 0 1 0 -40 0Z`, '#4b4854', 3.5)
    }
    p.glow(966, -118, 90, '#ffe6a0', 0.8)
    p.shape('M954 -118a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z', '#fff3c4', 3)
    tail(p, 2, -140, 22)
  },
}

/** Two legs drive. */
export const rickshaw: Drawing = {
  x: -20,
  y: -266,
  w: 430,
  h: 276,
  draw(p) {
    // Hood, seat, somebody under it
    p.shape('M44 -96L30 -196C40 -238 96 -262 150 -240L158 -216L96 -190L104 -110Z', '#23202c', 4)
    p.line('M36 -160C70 -190 110 -210 154 -224M34 -186C62 -214 104 -236 148 -238', '#4d4860', 3)
    person(p, 112, -98, 1.25, '#5a2f45')
    p.shape('M36 -100H168L160 -72H48Z', '#a32a20', 4)
    p.fill('M40 -98H164L162 -90H42Z', '#e0604a')
    p.line('M150 -78L330 -112', INK, 12)
    p.line('M150 -78L330 -112', '#8a5a34', 6)
    // The man in front
    p.shape('M300 -110C300 -150 312 -170 330 -172C350 -170 356 -150 352 -112L350 -84H304Z', '#d9d2c0', 3.5)
    p.shape('M318 -196a15 16 0 1 0 30 0a15 16 0 1 0 -30 0Z', '#5a3626', 3)
    p.shape('M314 -204C318 -220 348 -220 352 -204L346 -198H318Z', '#c9382a', 2.6)
    p.shape('M306 -86H350L356 -58L330 -54L304 -60Z', '#46607a', 3)
    p.line('M316 -58L290 -4M342 -58L372 -8', INK, 15)
    p.line('M316 -58L290 -4M342 -58L372 -8', '#5a3626', 8)
    p.line('M348 -146L322 -110', INK, 14)
    p.line('M348 -146L322 -110', '#5a3626', 8)
    p.shape('M44 -76h14v18h-14Z', '#ffd38a', 2.6)
    p.glow(52, -66, 46, '#ffb765', 0.8)
  },
}

/** Marigolds for the morning market, on a van with pedals. */
export const flowerVan: Drawing = {
  x: -10,
  y: -250,
  w: 440,
  h: 260,
  draw(p) {
    p.box(10, -76, 210, 14, '#8a5a34', 3.5)
    const heap = (x: number, y: number, r: number, a: string, b: string) => {
      p.shape(`M${x - r} ${y}a${r} ${r * 0.8} 0 0 1 ${r * 2} 0Z`, a, 3)
      for (let i = 0; i < 9; i++) p.fill(`M${x - r * 0.7 + (i % 5) * r * 0.32} ${y - 8 - Math.floor(i / 5) * r * 0.34}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z`, b)
    }
    heap(60, -76, 50, '#e8861a', '#ffc23a')
    heap(168, -76, 48, '#f2b51e', '#ffe07a')
    heap(114, -100, 46, '#d9431f', '#ff8a3a')
    p.line('M20 -80C40 -50 60 -60 80 -78M100 -78C124 -46 150 -54 176 -78', INK, 12)
    p.line('M20 -80C40 -50 60 -60 80 -78M100 -78C124 -46 150 -54 176 -78', '#ffae2a', 7)
    // Frame, rider
    p.line('M214 -68L290 -84L352 -40M290 -84L276 -130M352 -40L334 -140L356 -146', INK, 11)
    p.line('M214 -68L290 -84L352 -40M290 -84L276 -130M352 -40L334 -140L356 -146', '#4f7a8a', 5)
    p.shape('M254 -136C258 -190 276 -204 300 -202C318 -196 322 -176 316 -160L300 -130Z', '#cfd6dd', 3.5)
    p.shape('M294 -220a15 16 0 1 0 30 0a15 16 0 1 0 -30 0Z', '#5a3626', 3)
    p.line('M306 -184L348 -148', INK, 14)
    p.line('M306 -184L348 -148', '#5a3626', 8)
    p.line('M272 -132L312 -92L292 -40', INK, 18)
    p.line('M272 -132L312 -92L292 -40', '#3c4a5e', 11)
    p.fill('M250 -138H300V-128H250Z', INK)
  },
}

/** What a passing car is, this close to your face: a shadow with its lamps on. */
export const blurTaxi: Drawing = {
  x: -260,
  y: -260,
  w: 1280,
  h: 300,
  draw(p) {
    const { c } = p
    c.filter = 'blur(3px)'
    p.fill('M190 -140C220 -210 250 -232 330 -236H470C540 -232 580 -196 620 -140C700 -136 744 -118 752 -80L754 -20H20L10 -70C10 -116 60 -138 190 -140Z', '#0d0a12')
    p.fill('M214 -146C240 -196 262 -214 330 -218H396V-146ZM410 -218H466C520 -214 556 -186 586 -146H410Z', '#3a3550', 0.7)
    p.line('M192 -142C222 -210 252 -232 330 -236H470', '#f2b51e', 5, 0.7)
    c.filter = 'none'
    p.glow(6, -86, 250, '#ffe6a0', 0.95)
    p.glow(6, -86, 60, '#ffffff', 0.9)
    p.fill('M-250 -96L10 -100V-72L-250 -40Z', fade('#ffe6a0', 0.24))
    p.glow(756, -84, 90, '#ff3b2a', 0.7)
  },
}
