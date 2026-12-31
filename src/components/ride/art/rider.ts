import { fade, INK, SANS, type Drawing, type Pen } from '../pen'

/**
 * The man from the board, dressed for the road: a sharp black helmet with his two white eyes in the
 * visor, a black jacket the wind has got into, a bag, jeans and high-tops. Drawn in the bike's own
 * measure (see street/Bike.tsx), so his hands land on its bars and his foot on its peg.
 */

const LEATHER = '#1c1c25'
const SHADE = '#0f0f15'
const FOLD = '#3a3a4a'
const PLATE = '#2b2c38'
const JEANS = '#222b40'
const JEANS_LIT = '#37435f'
const LINING = '#2b2c37'
const SUEDE = '#e8742c'
const WARM = '#ffc46e'
const COLD = '#93a7cf'
const RED = '#ff3b2a'
const W = 7

interface Point {
  x: number
  y: number
}

/** Where he folds, and how far his back is up from the tank before he does. */
export const HIP = { x: 530, y: 212 }
const SPINE = -40
/** A point of his back: x from the hip to the neck, y out of his chest. */
const along = (x: number, y: number): Point => {
  const [s, k] = [Math.sin((SPINE * Math.PI) / 180), Math.cos((SPINE * Math.PI) / 180)]
  return { x: HIP.x + x * k - y * s, y: HIP.y + x * s + y * k }
}
export const SHOULDER = along(372, 2)
export const NECK = along(430, -44)
/** The middle of the helmet. */
const FACE = { x: NECK.x + 80, y: NECK.y - 98 }
/** The back of his jacket's hem, and the end of a strap: what the wind can take. */
export const HEM = along(-26, -52)
export const STRAP = along(118, -150)
export const GRIP = { x: 1116, y: 158 }
export const UPPER = 206
export const FORE = 222

/** A high-top for the court. Its sole stands on x y. */
const hightop = (p: Pen, x: number, y: number, turn: number) =>
  p.at(x, y, () => {
    // The tongue, and the sole it all stands on
    p.shape('M14 -150C30 -164 58 -160 66 -146L76 -86L36 -70Z', WARM, W)
    p.shape('M-84 -34C-94 -14 -92 -4 -80 0H150C168 -2 178 -14 172 -30L150 -44H-74Z', '#efeae0', W)
    p.fill('M-88 -14C-86 -4 -84 0 -78 0H150C164 0 174 -8 174 -18C120 -10 -30 -8 -88 -14Z', '#aaa59b')
    // The upper: grey hide, black round the toe and the heel
    p.shape('M-68 -142C-40 -152 8 -152 38 -140L58 -92C76 -72 106 -62 134 -56C158 -50 172 -42 170 -30C90 -24 -10 -24 -84 -32C-90 -66 -84 -108 -68 -142Z', '#c9cbd4', W)
    p.fill('M96 -65C122 -59 142 -56 154 -50C166 -44 172 -38 170 -30C140 -28 110 -27 82 -27C76 -42 82 -56 96 -65Z', '#23242e')
    p.fill('M-68 -142C-56 -146 -44 -148 -34 -149C-46 -112 -50 -68 -38 -28C-54 -29 -70 -30 -84 -32C-90 -66 -84 -108 -68 -142Z', '#23242e')
    p.fill('M-34 -149C-10 -151 16 -149 38 -140L46 -120C20 -128 -14 -128 -42 -122C-40 -132 -38 -140 -34 -149Z', SUEDE)
    // A stitched panel, a strap across the ankle
    p.fill('M-40 -78C-10 -86 30 -84 56 -74C66 -56 66 -40 60 -28L-38 -28C-46 -44 -46 -62 -40 -78Z', '#aeb2c0')
    p.line('M-30 -70C-6 -76 26 -74 48 -66C56 -54 56 -42 52 -36', '#71778c', 3)
    p.fill('M-16 -48a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z', WARM)
    p.shape('M-52 -112L46 -106L52 -84L-54 -88Z', '#23242e', 4)
    p.fill('M22 -106L38 -105L43 -87L26 -87Z', '#efeae0')
    p.line('M56 -78L82 -70M70 -58L96 -60', '#fff', 6)
    p.line('M-74 -50C-20 -44 40 -42 78 -44', '#8d909e', 3)
    p.line('M-66 -20H140', '#fff', 5, 0.9)
  }, 1, turn)

const seam = (p: Pen, d: string) => {
  p.line(d, '#151b2a', 7)
  p.line(d, '#55617f', 3)
}

export const legRiding: Drawing = {
  x: 420,
  y: 110,
  w: 520,
  h: 680,
  draw(p) {
    p.shape('M498 140C606 122 752 200 868 260C916 286 932 330 908 372C858 454 752 566 694 654L596 616C612 540 668 462 738 414C684 402 604 366 540 320C486 312 436 300 436 246C438 194 468 148 498 140Z', JEANS, W)
    // Light on top of the thigh, dark under it and down the back of the calf
    p.fill('M498 140C606 122 752 200 868 260C896 276 914 298 918 324C820 262 690 194 596 184C538 180 498 200 478 236C466 206 474 158 498 140Z', JEANS_LIT)
    p.fill('M738 414C684 402 604 366 540 320C486 312 436 300 436 246C470 290 560 296 640 338C700 368 760 384 812 382C740 430 662 536 640 632L596 616C612 540 668 462 738 414Z', '#161c2b')
    // A guard under the denim at the knee
    seam(p, 'M812 240C790 284 796 330 836 368')
    seam(p, 'M836 368C860 384 880 388 896 388')
    p.line('M846 282C862 300 868 318 866 340M868 288C884 304 890 322 886 342', '#4a5675', 7)
    p.line('M640 220C628 246 632 272 648 292M690 246C682 266 684 286 696 302', '#46526f', 7)
    p.line('M760 470C776 484 792 488 808 484M716 520C732 536 750 542 766 538', '#3c4763', 7)
    p.line('M508 148C612 134 750 210 862 270', COLD, 5, 0.55)
    hightop(p, 662, 762, 10)
  },
}

export const legStanding: Drawing = {
  x: 420,
  y: 110,
  w: 500,
  h: 920,
  draw(p) {
    p.shape('M498 140C596 124 716 250 812 404C836 446 836 492 818 532C792 640 764 760 750 884L642 878C640 760 656 640 684 540C630 480 580 410 540 326C486 312 436 300 436 246C438 194 468 148 498 140Z', JEANS, W)
    p.fill('M498 140C596 124 716 250 812 404C824 426 830 448 830 470C750 350 660 220 588 188C538 176 498 200 478 236C466 206 474 158 498 140Z', JEANS_LIT)
    p.fill('M684 540C630 480 580 410 540 326C486 312 436 300 436 246C470 300 560 310 610 380C660 450 700 500 748 530C716 640 696 770 694 882L642 878C640 760 656 640 684 540Z', '#161c2b')
    seam(p, 'M744 318C708 366 714 430 756 476')
    p.line('M782 396C794 420 796 444 788 468M804 404C814 424 816 446 810 466', '#4a5675', 7)
    p.line('M704 620C724 634 746 636 764 628M698 672C718 688 740 690 758 682', '#3c4763', 7)
    p.line('M508 148C600 138 710 258 804 408', COLD, 5, 0.55)
    hightop(p, 690, 1000, 0)
  },
}

/** The bag, his back in the jacket, and the straps that hold one to the other. Turns about the hip. */
export const back: Drawing = {
  x: 380,
  y: -420,
  w: 640,
  h: 760,
  draw(p) {
    p.at(HIP.x, HIP.y, () => {
      // A neck, warm in its tube, up to the helmet
      p.shape('M392 -70L470 -150L560 -70L440 30Z', '#14141b', W)
      p.line('M440 -86C466 -78 486 -60 496 -34M462 -108C490 -98 512 -78 524 -50', FOLD, 6)

      // The bag: a hard shell, a pocket, a rain flap and a lamp
      p.shape('M70 -96C66 -146 84 -206 124 -226C186 -252 290 -254 344 -232C376 -216 388 -168 378 -104Z', '#23252f', W)
      p.fill('M124 -226C186 -252 290 -254 344 -232C364 -222 376 -198 380 -168C300 -196 190 -196 92 -186C98 -204 110 -219 124 -226Z', '#3c4050')
      p.shape('M118 -106C116 -134 124 -168 144 -178C186 -194 262 -194 300 -180C318 -170 324 -142 320 -110Z', '#181a22', 4)
      p.line('M132 -160C180 -178 266 -178 308 -160', '#5a5f72', 5)
      p.line('M304 -170L312 -150', WARM, 7)
      p.fill('M102 -196L120 -220L128 -216L110 -190ZM128 -200L146 -227L155 -224L137 -197Z', WARM)
      p.line('M206 -236C258 -240 310 -236 340 -222', COLD, 6, 0.8)
      p.at(222, -126, () => p.words('APURVA', 0, 0, '#8f94a8', { size: 34, weight: 800, font: SANS, gap: 8 }), 1, 0)
      p.shape('M76 -128L92 -134L94 -104L78 -100Z', RED, 4)
      p.glow(82, -118, 60, RED, 0.7)
      p.line('M360 -226C384 -246 402 -226 392 -196', INK, 18)
      p.line('M360 -226C384 -246 402 -226 392 -196', '#4a4e60', 7)

      // His back
      p.shape('M-46 -56C-42 -84 -10 -96 44 -100C130 -112 250 -126 330 -118C386 -110 432 -88 452 -54C464 -30 460 0 442 24C410 68 360 108 300 114C210 120 110 104 40 90C8 84 -22 76 -42 62C-52 28 -52 -20 -46 -56Z', LEATHER, W)
      p.fill('M452 -54C464 -30 460 0 442 24C410 68 360 108 300 114C210 120 110 104 40 90C8 84 -22 76 -42 62C-46 48 -48 34 -49 18C80 52 230 60 320 36C390 14 432 -20 452 -54Z', SHADE)
      p.fill('M-46 -56C-42 -84 -10 -96 44 -100C130 -112 250 -126 330 -118C366 -112 398 -102 422 -86C330 -98 150 -84 40 -72C4 -68 -28 -62 -46 -56Z', FOLD)
      // Open down the front, with a zip along the edge
      p.fill('M300 114C210 120 110 104 40 90L46 74C120 90 220 100 300 92C360 82 400 50 430 18L442 24C410 68 360 108 300 114Z', LINING)
      p.line('M46 74C120 90 220 100 300 92C360 82 400 50 430 18', INK, 5)
      p.line('M54 82C124 98 220 106 296 100C352 92 390 64 418 36', '#70768c', 3, 0.8)
      // The knitted hem
      p.shape('M-50 -52C-30 -76 0 -88 24 -92C32 -34 32 30 22 86C-6 82 -30 74 -46 60C-56 24 -56 -18 -50 -52Z', SHADE, W)
      p.line('M-34 -56C-38 -20 -38 20 -32 58M-14 -68C-18 -24 -18 26 -12 68M6 -76C2 -26 2 28 8 74', '#30303e', 6)
      p.line('M60 -58C96 -40 104 0 88 40M120 -66C150 -40 158 4 140 50M196 -72C216 -46 220 -10 206 26', FOLD, 7)
      // Collar
      p.shape('M398 -92C420 -120 452 -118 472 -96C494 -70 496 -26 474 16C456 34 434 28 424 8C446 -26 440 -64 398 -92Z', PLATE, W)
      p.line('M426 -102C452 -100 472 -76 474 -44', COLD, 5, 0.8)
      // Straps
      p.line('M330 -118C376 -100 404 -58 396 -6C388 44 330 70 258 66C190 62 130 20 104 -88', INK, 30)
      p.line('M330 -118C376 -100 404 -58 396 -6C388 44 330 70 258 66C190 62 130 20 104 -88', '#3a3d4b', 16)
      p.line('M338 -110C376 -90 398 -54 390 -8', '#6a6f84', 4)
    }, 1, SPINE)
  },
}

const VISOR = 'M-42 -50C4 -94 80 -106 120 -84C142 -52 156 -14 160 18C120 44 66 42 30 22L-20 -14Z'

/** The helmet, from the middle of it. */
const helmet = (p: Pen) => {
  // The fin the wind leaves by
  p.shape('M-30 -134C-96 -146 -166 -136 -232 -100L-190 -88L-206 -66L-164 -60L-172 -40L-110 -24Z', PLATE, W)
  p.fill('M-172 -40L-164 -60L-206 -66L-190 -88L-232 -100C-176 -116 -116 -120 -62 -112L-110 -24Z', SHADE)
  p.line('M-220 -102C-160 -132 -96 -140 -36 -130', COLD, 5, 0.75)
  // The shell
  p.shape('M-82 112C-126 84 -152 36 -150 -16C-146 -82 -98 -130 -30 -141C42 -151 104 -126 134 -76C148 -48 158 -16 160 18L176 50C180 66 178 80 172 92C166 102 154 106 140 109L88 125C30 138 -42 134 -82 112Z', '#191921', W)
  p.fill('M-82 112C-126 84 -152 36 -150 -16C-149 -28 -147 -40 -143 -51C-132 28 -66 80 34 90C88 98 136 94 176 80C172 98 158 105 140 109L88 125C30 138 -42 134 -82 112Z', SHADE)
  p.fill('M-124 -88C-98 -118 -66 -135 -30 -141C36 -150 92 -130 122 -92C78 -118 26 -126 -26 -120C-66 -114 -98 -104 -124 -88Z', '#3d3e4e')
  // Black on black: creases in the shell, all pointing where he is going
  p.fill('M24 58C-34 34 -96 14 -149 0C-147 20 -142 38 -133 54C-104 60 -72 66 -40 74Z', '#2a2b36')
  p.line('M20 54C-36 32 -96 13 -147 0', '#7d849c', 4, 0.85)
  p.line('M-36 78C-70 68 -102 61 -131 56', '#050507', 5)
  p.fill('M-50 -52C-80 -62 -112 -66 -141 -58C-134 -82 -120 -102 -100 -117C-76 -106 -56 -84 -38 -58Z', '#2f303c')
  p.line('M-40 -60C-58 -86 -78 -107 -100 -117', '#8b92aa', 4, 0.8)
  p.line('M-52 -52C-82 -62 -112 -66 -140 -58', '#050507', 5)
  // The chin, and the holes it breathes by
  p.shape('M30 22C66 42 120 44 160 18L176 50C180 66 178 80 172 92C166 102 154 106 140 109L88 125C68 130 46 133 24 133L2 84Z', PLATE, 5)
  p.fill('M160 24L173 51C176 62 175 72 172 80L142 74L126 52Z', '#474a5c')
  p.fill('M84 66L138 58L148 78L98 90ZM98 98L144 88L126 104L104 110Z', '#050507')
  p.line('M92 74L138 66M98 82L144 74', '#6a7087', 3)
  p.at(42, 116, () => p.words('APURVA', 0, 0, '#e6e8f0', { size: 20, weight: 800, font: SANS, gap: 2 }), 1, -7)
  // The visor
  p.shape(VISOR, p.down(-96, 42, [0, '#262a38'], [0.45, '#08080c'], [1, '#14151d']), W)
  p.c.save()
  p.c.clip(new Path2D(VISOR))
  p.fill('M-46 -52C20 -106 100 -112 134 -80L130 -62C90 -88 30 -82 -28 -36Z', '#5b6480', 0.75)
  p.fill('M20 30C62 48 116 44 164 18L158 0C112 28 56 28 4 2Z', '#3a4054', 0.8)
  // Two white eyes
  p.glow(110, -26, 76, '#ffffff', 0.55)
  p.fill('M60 -50L112 -20C104 4 70 -2 60 -50ZM148 -46L122 -20C126 -4 144 -10 148 -46Z', '#fff')
  p.c.restore()
  p.line('M-26 -52C18 -86 84 -96 116 -78', '#b4bdd6', 5, 0.9)
  // Its hinge
  p.shape('M-62 -34L-26 -58L6 -30L-6 0L-44 4Z', PLATE, 5)
  p.line('M-38 -26L-16 -30M-29 -40L-25 -16', '#8a90a6', 5)
  // The brow vent, and the light of the lamps behind him
  p.shape('M34 -134L86 -122L70 -108L26 -116Z', '#050507', 4)
  p.line('M-142 -28C-132 -92 -86 -126 -30 -133', COLD, 6, 0.7)
}

export const head: Drawing = {
  x: NECK.x - 170,
  y: NECK.y - 270,
  w: 460,
  h: 330,
  draw: (p) => p.at(FACE.x, FACE.y, () => helmet(p)),
}

/** A street lamp going by in his visor: `at` runs from 0, ahead of him, to 1, gone. */
export function gleam(c: CanvasRenderingContext2D, at: number) {
  c.save()
  c.translate(FACE.x, FACE.y)
  c.clip(new Path2D(VISOR))
  c.translate(190 - at * 260, 0)
  c.fillStyle = '#ffe2ad'
  c.globalAlpha = 0.34 * Math.sin(at * Math.PI)
  c.fill(new Path2D('M-26 50L16 -110H50L8 50ZM22 50L64 -110H76L34 50Z'))
  c.restore()
}

/* Arms: each lies along x from its joint, so that it can be turned to reach the bars. */
export const upperArm: Drawing = {
  x: -90,
  y: -104,
  w: UPPER + 170,
  h: 200,
  draw(p) {
    p.shape(`M-62 -30C-56 -78 14 -92 76 -72L${UPPER} -52C${UPPER + 42} -44 ${UPPER + 44} 42 ${UPPER} 50L82 64C10 78 -54 48 -64 6Z`, LEATHER, W)
    p.fill(`M-64 6C-54 48 10 78 82 64L${UPPER} 50C${UPPER + 22} 44 ${UPPER + 32} 24 ${UPPER + 32} 2C150 28 20 34 -64 6Z`, SHADE)
    // A plate over the shoulder
    p.shape('M-50 -34C-40 -72 20 -82 70 -64L88 -22C46 -34 -6 -30 -44 -8Z', PLATE, 5)
    p.fill('M-38 -44C-20 -68 30 -72 66 -58L70 -48C30 -60 -10 -56 -36 -34Z', '#4b4e61')
    p.line('M-40 -10C-4 -28 44 -32 86 -20', '#6b7188', 5)
    p.line(`M116 -58C132 -30 134 10 122 52M160 -50C172 -26 174 8 164 40`, FOLD, 7)
    p.line(`M80 -62L${UPPER} -44`, COLD, 5, 0.5)
  },
}

export const foreArm: Drawing = {
  x: -76,
  y: -80,
  w: FORE + 156,
  h: 160,
  draw(p) {
    p.shape(`M-44 -34C-30 -62 40 -60 96 -48L${FORE - 56} -38L${FORE - 56} 36L90 50C30 62 -30 52 -46 24Z`, LEATHER, W)
    p.fill(`M-46 24C-30 52 30 62 90 50L${FORE - 56} 36V8C100 24 20 26 -48 6Z`, SHADE)
    p.shape('M-40 -30C-26 -52 14 -52 44 -44L40 -4C10 -14 -20 -10 -44 6Z', PLATE, 5)
    p.line('M-38 2C-14 -12 14 -14 40 -6', '#6b7188', 4)
    p.line('M74 -40C88 -18 90 12 80 40M112 -40C122 -18 124 8 116 34', FOLD, 7)
    p.line(`M50 -46L${FORE - 62} -32`, COLD, 5, 0.5)
    // The glove: a cuff, plates over the knuckles, one finger on the lever
    p.shape(`M${FORE - 74} -46L${FORE - 34} -44L${FORE - 34} 40L${FORE - 74} 44Z`, '#3a3d4c', W)
    p.line(`M${FORE - 60} -36V34`, '#6b7188', 6)
    p.line(`M${FORE + 14} -16C${FORE + 40} -30 ${FORE + 56} -24 ${FORE + 66} -6`, INK, 30)
    p.line(`M${FORE + 14} -16C${FORE + 40} -30 ${FORE + 56} -24 ${FORE + 66} -6`, '#2c2e3a', 17)
    p.shape(`M${FORE - 38} -40C${FORE - 8} -54 ${FORE + 30} -48 ${FORE + 42} -24C${FORE + 52} 4 ${FORE + 42} 40 ${FORE + 12} 46C${FORE - 12} 50 ${FORE - 34} 42 ${FORE - 40} 28Z`, '#262834', W)
    p.shape(`M${FORE - 14} -40C${FORE + 10} -46 ${FORE + 28} -40 ${FORE + 34} -24L${FORE + 14} -10L${FORE - 16} -16Z`, '#4b4e61', 4)
    p.line(`M${FORE - 6} 6C${FORE + 12} 4 ${FORE + 24} 10 ${FORE + 28} 20M${FORE - 12} 24C${FORE + 4} 24 ${FORE + 14} 28 ${FORE + 18} 36`, '#5d606e', 6)
  },
}

/**
 * A piece of cloth in the wind, drawn afresh every frame: it hangs when he stands, and streams and
 * snaps behind him when he rides. `wind` is 0 to 1.
 */
function cloth(c: CanvasRenderingContext2D, from: Point, long: number, wide: [number, number], time: number, wind: number, flow: number, paint: string, edge?: string) {
  const STEPS = 7
  // From straight down to straight back, and a little up
  const reach = long * (0.5 + 0.5 * Math.min(1, wind * 2.5))
  const heading = Math.PI / 2 + Math.min(1, wind * 1.7) * (Math.PI / 2 + flow)
  const [s, k] = [Math.sin(heading), Math.cos(heading)]
  const top: Point[] = []
  const under: Point[] = []
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS
    const wave = Math.sin(t * 5.4 - time * (5 + wind * 19)) * t * (5 + wind * 34) + Math.sin(t * 9 - time * (7 + wind * 27)) * t * wind * 11
    const half = (wide[0] + (wide[1] - wide[0]) * t) / 2
    // The far corner of the hem trails the near one.
    for (const [side, far, line] of [[half, reach, top], [-half, reach * 0.84, under]] as const) {
      const [ax, ay] = [t * far, wave + side]
      line.push({ x: from.x + ax * k - ay * s, y: from.y + ax * s + ay * k })
    }
  }
  const run = (points: Point[]) => {
    for (let i = 1; i < points.length - 1; i++) c.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + points[i + 1].x) / 2, (points[i].y + points[i + 1].y) / 2)
    const last = points[points.length - 1]
    c.lineTo(last.x, last.y)
  }
  c.beginPath()
  c.moveTo(top[0].x, top[0].y)
  run(top)
  const back = under.reverse()
  const tip = top[STEPS]
  c.quadraticCurveTo((tip.x + back[0].x) / 2 + k * reach * 0.09, (tip.y + back[0].y) / 2 + s * reach * 0.09, back[0].x, back[0].y)
  run(back)
  c.closePath()
  c.lineWidth = W * 2
  c.strokeStyle = INK
  c.stroke()
  c.fillStyle = paint
  c.fill()
  if (!edge) return
  c.beginPath()
  c.moveTo(top[0].x, top[0].y)
  run(top)
  c.lineWidth = 6
  c.strokeStyle = edge
  c.stroke()
}

/** What flies behind him: the jacket's tails with their lining, and the loose ends of the bag. */
export function tails(c: CanvasRenderingContext2D, hem: Point, strap: Point, time: number, wind: number) {
  c.lineJoin = 'round'
  c.lineCap = 'round'
  cloth(c, strap, 120, [15, 13], time + 3, wind, 0.1, '#3a3d4b')
  cloth(c, { x: hem.x + 14, y: hem.y + 36 }, 226, [70, 116], time + 0.3, wind, 0.02, LINING)
  cloth(c, hem, 268, [78, 136], time, wind, 0.18, LEATHER, fade(COLD, 0.6))
}
