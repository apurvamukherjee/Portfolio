import { memo } from 'react'
import { motion, type MotionValue } from 'framer-motion'

/*
 * The badge as an object from the building: the first photo of the case. His avatar, inked the way
 * the rooms are, too big for its own print, pinned up by the red string that runs through every
 * floor below. Everything is drawn in a 64 x 64 box, the badge itself.
 */

const INK = '#0e0b0e'
const STRING = '#c3161c'

/** The print: white border, the red of the WANTED poster, his name in pencil. */
export const Print = memo(function Print() {
  return (
    <svg viewBox="0 0 64 64" className="lg-layer" aria-hidden>
      <defs>
        <radialGradient id="lg-red" cx="0.5" cy="0.42" r="0.8">
          <stop offset="0" stopColor="#d83a26" />
          <stop offset="0.55" stopColor="#a31d15" />
          <stop offset="1" stopColor="#4d0d0a" />
        </radialGradient>
        <pattern id="lg-dots" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="1.500" cy="1.500" r="0.7" fill="#2b0605" />
        </pattern>
      </defs>
      <path d="M7.500 9.500L56.500 9L57 61.500L7 62Z" fill="#f8f2e4" stroke={INK} strokeWidth="1.800" strokeLinejoin="round" />
      <path d="M7.500 62L57 61.500L56.800 57.500L30 60Z" fill="#d9cdb2" />
      <path d="M11 13H53V51H11Z" fill="url(#lg-red)" stroke={INK} strokeWidth="1.200" />
      <path d="M11 13H53V51H11Z" fill="url(#lg-dots)" opacity="0.55" />
      <text x="32" y="59" textAnchor="middle" fontSize="9" fontWeight="700" fill="#2b2420" style={{ fontFamily: "'Comic Neue', cursive" }}>
        apurva
      </text>
    </svg>
  )
})

/** His avatar, redrawn in ink. The eyes are their own layer, so they can follow the cursor. */
export const Head = memo(function Head({ eyeX, eyeY }: { eyeX?: MotionValue<number>; eyeY?: MotionValue<number> }) {
  return (
    <svg viewBox="0 0 64 64" className="lg-layer" aria-hidden>
      <g transform="translate(9.500 -4.200) scale(0.0482)" stroke={INK} strokeWidth="26" strokeLinejoin="round" strokeLinecap="round">
        {/* Neck and collar */}
        <path d="M352 1060V1170H550V1050Z" fill="#d98f58" />
        <path d="M60 1240Q120 1160 320 1140Q440 1230 590 1140Q770 1160 840 1240Z" fill="#6d5146" />
        {/* Crown, behind the hair */}
        <path
          d="M172 430L148 282L214 296Q246 230 252 138Q296 200 346 204Q420 170 481 66Q548 176 626 206Q690 176 722 142Q724 236 766 302L852 292Q832 360 822 412L862 428L836 520Z"
          fill="#4b4a52"
        />
        <path d="M481 100Q520 180 600 222L560 262L470 262Z M722 190Q730 270 780 330L800 380L700 300Z" fill="#75747f" stroke="none" />
        <g fill="#5d5c66">
          <circle cx="146" cy="398" r="20" />
          <circle cx="146" cy="252" r="26" />
          <circle cx="250" cy="108" r="29" />
          <circle cx="481" cy="38" r="32" />
          <circle cx="722" cy="112" r="29" />
          <circle cx="857" cy="268" r="28" />
          <circle cx="872" cy="412" r="24" />
        </g>
        {/* Hair */}
        <path d="M196 690Q136 610 142 480Q160 360 290 300Q470 240 660 320Q800 400 828 560Q832 700 742 760L690 560L460 430L260 470Z" fill="#1d1a22" />
        {/* Face and ear */}
        <path
          d="M700 700Q752 740 768 800Q764 900 712 942Q690 950 682 946Q650 1030 546 1076Q440 1130 352 1084Q240 1010 206 860Q190 720 214 600Q226 500 262 468Q330 430 462 440Q600 430 676 474Q704 560 716 680Z"
          fill="#f2b27a"
        />
        <path d="M640 480Q690 560 690 700Q690 900 560 1040Q650 1010 682 940L712 938Q760 890 764 800Q740 744 716 740Q704 560 676 474Z" fill="#d98f58" stroke="none" />
        <path d="M712 800Q738 820 716 880" fill="none" strokeWidth="16" />
        {/* Band of the crown, across the hair */}
        <path d="M168 440Q270 290 470 270Q660 282 776 430Q820 500 830 600Q770 480 660 412Q560 366 460 362Q290 366 168 440Z" fill="#34333b" />
        <path d="M468 206L526 236V308L470 340L412 310V236Z" fill="#e0291f" strokeWidth="22" />
        <path d="M468 222L510 244L470 262L428 244Z" fill="#ff8a78" stroke="none" />
        <g fill="#e0291f" strokeWidth="14">
          <circle cx="620" cy="330" r="22" />
          <circle cx="738" cy="412" r="21" />
          <circle cx="330" cy="318" r="18" />
        </g>
        {/* Brows */}
        <path d="M224 632Q250 582 310 578Q370 580 394 612Q340 604 292 610Q250 614 224 632ZM484 610Q520 586 572 584Q642 592 672 646Q622 616 572 614Q520 612 484 610Z" fill={INK} strokeWidth="16" />
        {/* Eyes, blinking now and then */}
        <g className="lg-eyes">
          <path d="M226 698Q258 654 312 656Q358 664 382 724Q344 744 300 740Q256 732 226 698ZM498 714Q530 666 582 662Q644 670 668 720Q640 744 584 744Q526 740 498 714Z" fill="#fff" strokeWidth="18" />
          <motion.g style={{ x: eyeX, y: eyeY }} stroke="none">
            <circle cx="314" cy="702" r="38" fill="#33201b" />
            <circle cx="584" cy="705" r="38" fill="#33201b" />
            <circle cx="302" cy="688" r="13" fill="#fff" />
            <circle cx="572" cy="691" r="13" fill="#fff" />
          </motion.g>
          <path d="M226 698Q258 654 312 656Q358 664 382 724M498 714Q530 666 582 662Q644 670 668 720" fill="none" strokeWidth="24" />
        </g>
        {/* Nose and the smile */}
        <path d="M366 834Q392 862 424 852Q456 862 480 832" fill="none" strokeWidth="18" />
        <path d="M314 904Q430 930 550 906Q520 984 430 984Q344 976 314 904Z" fill="#fff" strokeWidth="20" />
        <path d="M346 948Q430 976 516 950Q490 984 430 984Q374 980 346 948Z" fill="#b0473c" stroke="none" />
        <path d="M314 904Q430 930 550 906Q520 984 430 984Q344 976 314 904Z" fill="none" strokeWidth="20" />
      </g>
    </svg>
  )
})

/** What holds it up: the string from above, and the pin. */
export const Pin = memo(function Pin() {
  return (
    <svg viewBox="0 0 64 64" className="lg-layer lg-pin" aria-hidden>
      <path d="M10 -60C16 -40 5 -16 9 9" fill="none" stroke="#5e0a0d" strokeWidth="2.600" transform="translate(1 1)" opacity="0.5" />
      <path d="M10 -60C16 -40 5 -16 9 9C10 17 3 18 4 12C5 7 13 6 15 11" fill="none" stroke={STRING} strokeWidth="1.900" strokeLinecap="round" />
      <path d="M12 14L15 18" stroke={INK} strokeWidth="1.600" strokeLinecap="round" />
      <circle cx="10" cy="11" r="5.200" fill="#e0291f" stroke={INK} strokeWidth="1.500" />
      <circle cx="8.300" cy="9.200" r="1.500" fill="#ffc9c0" />
    </svg>
  )
})

/** The red marker ring somebody draws round the one that matters. */
export const Marker = memo(function Marker() {
  return (
    <svg viewBox="0 0 64 64" className="lg-layer lg-marker" aria-hidden>
      <path d="M50 2C26 -6 -2 6 -3 34C-3 62 28 74 50 66C70 58 74 26 60 9C54 2 42 -3 30 -1" pathLength="1" fill="none" stroke={STRING} strokeWidth="2.200" strokeLinecap="round" />
    </svg>
  )
})
