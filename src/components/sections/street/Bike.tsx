import { memo } from 'react'
import { FRONT_RIM, HONDA, NEVER_GIVE_UP, REAR_RIM } from './bikeWriting'
import { FRONT, REAR } from './hubs'

const INK = '#0b0a0d'
// Gloss black, from the paint in shadow to a lamp caught in it.
const GLOSS = '#15151c'
const SHEEN = '#3b4254'
const GLINT = '#8f9dba'
const SPARK = '#e8eefb'
// The panels that never shone.
const MATTE = '#43454e'
const MATTE_LIT = '#676a75'
const METAL = '#c4cad0'
const METAL_DARK = '#878f98'
const WHITE = '#f7f4ec'
const RED = '#e0291f'

const rad = (deg: number) => (deg * Math.PI) / 180
const at = (x: number, y: number, r: number, deg: number) => `${(x + Math.cos(rad(deg)) * r).toFixed(1)} ${(y + Math.sin(rad(deg)) * r).toFixed(1)}`
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`

/* ── The block capitals on the stickers, 14 wide and 16 tall. ── */

const BLOCK: Record<string, string> = {
  A: 'M0 16V4L4 0H14V16H9V11H5V16ZM5 4.500V7.200H9V4.500Z',
  B: 'M0 0H11L14 3V6.500L12.500 8L14 9.500V13L11 16H0ZM5 4V6.200H9V4ZM5 9.800V12H9V9.800Z',
  C: 'M0 4L4 0H14V4.500H5V11.500H14V16H0Z',
  D: 'M0 0H10L14 4V12L10 16H0ZM5 4.500V11.500H9V4.500Z',
  E: 'M0 0H14V4H5V6H12V10H5V12H14V16H0Z',
  K: 'M0 0H5V6L9 0H14.500L10 7.500L14.500 16H9L5 9.500V16H0Z',
  R: 'M0 0H14V9.500H10L14.500 16H9L5 10.500V16H0ZM5 4V6.500H9V4Z',
  S: 'M14 0H0V9.500H9V12H0V16H14V6.500H5V4H14Z',
  T: 'M0 0H14V4.500H9.500V16H4.500V4.500H0Z',
  2: 'M0 0H14V9.500H5V12H14V16H0V6.500H9V4H0Z',
  5: 'M14 0H0V9.500H9V12H0V16H14V6.500H5V4H14Z',
  0: 'M0 0H14V16H0ZM5 4V12H9V4Z',
}

const Word = ({ text, fill }: { text: string; fill: string }) => (
  <g fill={fill} fillRule="evenodd">
    {[...text].map((c, i) => c !== ' ' && <path key={i} d={BLOCK[c]} transform={`translate(${i * 16} 0)`} />)}
  </g>
)

/* ── Wheels ── */

type WheelProps = { x: number; y: number; r: number; disc: number; spokes: number; signs: string[]; from: number; step: number; turning?: boolean }

/** `turning` leaves out the light on the tyre, which stays where it is while the wheel goes round (see WheelLight). */
const Wheel = ({ x, y, r, disc, spokes, signs, from, step, turning }: WheelProps) => {
  const rim = r * 0.735
  const well = r * 0.605
  const band = (rim + well) / 2 + 1
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={ring(x, y, r) + ring(x, y, rim)} fillRule="evenodd" fill="#27262d" stroke={INK} strokeWidth="9" />
      <path d={ring(x, y, r * 0.9)} fill="none" stroke="#3a3943" strokeWidth="4" />
      {/* Tread, cut into the shoulder of the tyre */}
      <path
        d={Array.from({ length: 30 }, (_, i) => `M${at(x, y, r - 5, i * 12)}Q${at(x, y, r * 0.95, i * 12 + 1)} ${at(x, y, r * 0.915, i * 12 + 6)}`).join('')}
        stroke="#0f0e12"
        strokeWidth="6"
        fill="none"
      />
      {!turning && <WheelLight x={x} y={y} r={r} />}
      {/* Spokes, five of them, and the rim they hold */}
      <path
        d={Array.from({ length: 5 }, (_, i) => {
          const a = spokes + i * 72
          return `M${at(x, y, 26, a - 26)}L${at(x, y, well + 6, a - 7)}L${at(x, y, well + 6, a + 7)}L${at(x, y, 26, a + 26)}Z`
        }).join('')}
        fill="#1f1f27"
        stroke={INK}
        strokeWidth="7"
      />
      <path d={Array.from({ length: 5 }, (_, i) => `M${at(x, y, 44, spokes + i * 72 - 9)}L${at(x, y, well - 6, spokes + i * 72 - 3)}`).join('')} stroke="#565a6b" strokeWidth="5" />
      <path d={ring(x, y, rim) + ring(x, y, well)} fillRule="evenodd" fill="#17171d" stroke={INK} strokeWidth="6" />
      <path d={ring(x, y, rim - 5)} fill="none" stroke={GLINT} strokeWidth="3" opacity="0.75" />
      <path d={`M${at(x, y, well + 5, 20)}A${well + 5} ${well + 5} 0 0 1 ${at(x, y, well + 5, 160)}`} fill="none" stroke="#4b4f60" strokeWidth="4" />
      {/* The writing on the rim, one sign after the other, clockwise */}
      <g fill={WHITE}>
        {signs.map((d, i) => {
          const a = from + i * step
          return <path key={a} d={d} transform={`translate(${at(x, y, band, a)}) rotate(${a}) scale(0.62)`} />
        })}
      </g>
      {/* The drilled disc */}
      <path d={ring(x, y, disc) + ring(x, y, disc * 0.76)} fillRule="evenodd" fill="#b9b3a8" stroke={INK} strokeWidth="5" />
      <path
        d={Array.from({ length: 24 }, (_, i) => ring(+at(x, y, disc * (i % 2 ? 0.92 : 0.84), i * 15).split(' ')[0], +at(x, y, disc * (i % 2 ? 0.92 : 0.84), i * 15).split(' ')[1], 2.600)).join('')}
        fill="#3a3633"
      />
    </g>
  )
}

const WheelLight = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <path d={`M${at(x, y, r - 12, 200)}A${r - 12} ${r - 12} 0 0 1 ${at(x, y, r - 12, 292)}`} stroke="#6d6b7b" strokeWidth="6" fill="none" strokeLinecap="round" />
)

const Bolt = ({ x, y, r = 9 }: { x: number; y: number; r?: number }) => (
  <>
    <circle cx={x} cy={y} r={r} fill={METAL} stroke={INK} strokeWidth="3.500" />
    <circle cx={x} cy={y} r={r * 0.36} fill="#33343b" />
  </>
)

/* ── The bike, back to front ── */

const Tail = () => (
  <g stroke={INK} strokeWidth="8" strokeLinejoin="round">
    {/* Indicator, plate hanger and the plate's edge */}
    <path d="M50 300L80 297L82 318L52 321ZM54 325L104 318L112 330L56 336Z" fill="#26262d" strokeWidth="6" />
    <path d="M80 297L125 286L160 308L106 354L76 354Z" fill={MATTE} />
    <path d="M62 357Q48 362 43 382L30 446L42 442L8 520Q8 532 17 527L120 392L176 320L150 322L106 353Z" fill={GLOSS} />
    <path d="M41 384L28 446" stroke={WHITE} strokeWidth="6" strokeLinecap="round" />
    <path d="M58 380L46 428M92 372L34 490" stroke={SHEEN} strokeWidth="7" strokeLinecap="round" />
    {/* Tail light */}
    <path d="M146 190L176 264L216 258L206 240L180 212Z" fill="#7d1410" />
    <path d="M168 236L206 240L214 256L178 262Z" className="bk-stop" stroke="none" />
    {/* Under the tail */}
    <path d="M125 287L172 270L214 258L320 322L420 392L590 520L560 512L500 452L400 399L300 345L255 318L157 318Z" fill={MATTE} />
    <path d="M214 262L252 279L316 321L250 293L202 284Z" fill="#dfe5ee" stroke="none" />
  </g>
)

const Seat = () => (
  <g strokeLinejoin="round">
    <g stroke={INK} strokeWidth="8">
      <path d="M163 171L236 190L230 200L168 182Z" fill="url(#bk-carbon)" />
      <path d="M222 202Q228 190 246 192L360 204L394 212L440 217Q454 224 460 240Q474 262 469 272L460 287Q450 290 438 282L355 262L274 238Q250 230 222 202Z" fill="#33353d" />
      <path d="M430 286L460 288L470 270Q480 262 493 268Q540 298 562 308Q620 318 690 317L740 350Q750 361 742 367L600 395L550 399Q535 396 524 384L480 332L450 302Z" fill="#33353d" />
    </g>
    <path d="M246 200L356 212Q344 232 338 246L280 230Z" fill="#4c4f5a" />
    <path d="M398 222L436 225Q448 240 454 262L424 262Q408 244 398 222Z" fill="#545865" />
    <path d="M496 284Q560 326 690 328L716 346L596 370Q540 340 496 284Z" fill="#4c4f5a" />
    <path d="M500 282Q560 318 688 324" stroke="#8b91a2" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M362 206Q340 230 334 254M372 208Q352 230 345 256M384 211Q360 232 353 259" stroke="#17171c" strokeWidth="4" fill="none" />
  </g>
)

const TailPaint = () => (
  <g strokeLinejoin="round">
    <path
      d="M124 175Q132 171 142 178L166 180L232 212L274 238L355 262L430 284Q462 296 480 332L545 400L600 470L650 540L592 522L503 455L440 400L400 360L318 320L262 276L216 246L180 210L146 190Z"
      fill={GLOSS}
      stroke={INK}
      strokeWidth="8"
    />
    <path d="M286 250L356 270L424 290Q452 302 470 334L540 408L592 480Q540 440 500 386L452 330Q440 310 416 302L340 282Z" fill={SHEEN} />
    <path d="M300 256L424 292Q450 303 468 332L520 390" stroke={SPARK} strokeWidth="6" fill="none" strokeLinecap="round" />
    <path d="M330 322L402 356L446 402L500 446" stroke="#2c303e" strokeWidth="10" fill="none" strokeLinecap="round" />
    {/* Carbon grab rail */}
    <path d="M124 175Q130 170 140 177L236 212L262 232L274 246L290 278L272 262L256 248L150 194Q130 190 124 175Z" fill="url(#bk-carbon)" stroke={INK} strokeWidth="6" />
    {/* Two red signs on the tail, seen almost edge on */}
    <path d="M164 180Q176 181 196 189M170 186L188 193M174 180L178 190M186 183L186 193" stroke={RED} strokeWidth="3.500" strokeLinecap="round" fill="none" />
    {/* VIPER, with its long tooth */}
    <g transform="translate(312 262) rotate(20) skewX(-8) scale(0.86)" fill={WHITE} fillRule="evenodd">
      <path d="M0 -3L8 0L14 24L19 3H28L15 45ZM31 3H39V28H31ZM43 3H61L65 7V15L61 19H51V28H43ZM51 8V14H57V8ZM69 3H90V8H77V13H88V18H77V23H90V28H69ZM94 3H113L117 7V14L113 18L124 38L112 28L106 19H102V28H94ZM102 8V13H109V8Z" />
    </g>
  </g>
)

const Engine = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {/* What you see between the panels is mostly shadow */}
    <path d="M452 560L640 520L900 480L1000 380L1090 300L1140 330L1062 640L1090 780L900 770L700 806L560 760L470 700Z" fill="#101015" />
    {/* Swingarm and chain guard */}
    <g stroke={INK} strokeWidth="6">
      <path d="M412 652L480 628Q548 622 564 640L566 668L640 660V716L500 736Z" fill="#26272f" />
      <path d="M430 676L566 664L640 676" stroke="#6d7284" strokeWidth="5" fill="none" />
      <path d="M414 650L480 632Q540 626 560 640" stroke="#7c8296" strokeWidth="4" fill="none" />
    </g>
    {/* Cylinder, head and hoses */}
    <g stroke={INK} strokeWidth="6">
      <path d="M900 540L962 516L1016 636L1022 726L962 748L904 700Z" fill="#33343c" />
      <path d="M912 548L952 532L966 562L926 578ZM926 592L974 574L986 602L938 620Z" fill="#484a54" />
      <path d="M918 604Q960 602 976 640L978 660" stroke="#15151a" strokeWidth="13" fill="none" />
      <path d="M918 604Q960 602 976 640L978 660" stroke="#5d606c" strokeWidth="4" fill="none" />
      <path d="M1002 636L1016 660L1000 700L980 690Z" fill="#6b6e79" />
      <path d="M954 690L986 700L994 726L968 728Z" fill={METAL_DARK} />
      <path d="M868 556L884 552L916 606L904 610L862 586Z" fill={METAL_DARK} />
      <circle cx="880" cy="576" r="6" fill="#101015" strokeWidth="3" />
    </g>
    <path d="M794 590L946 520" stroke="#d6dbe2" strokeWidth="4" />
    {/* Clutch cover */}
    <g stroke={INK} strokeWidth="6">
      <path d="M786 616L812 596L832 602L836 622L872 600L898 606L918 640L920 690L900 726L860 744L806 734L786 700Z" fill="#3c3d45" />
      <circle cx="853" cy="672" r="64" fill="#4c4e57" />
      <path d="M826 600Q850 586 872 600L866 634L838 634Z" fill={METAL} />
      <circle cx="853" cy="674" r="41" fill="#5e616b" />
    </g>
    <path d="M812 648A46 46 0 0 1 860 626" stroke="#b7bcc7" strokeWidth="6" fill="none" />
    <path d={HONDA} transform="translate(819 667) scale(0.108)" fill="#2a2b31" />
    {/* Frame: the plate, and the tube with the sticker along it */}
    <g stroke={INK} strokeWidth="6.500">
      <path d="M602 520L640 530L706 568L742 562L800 574L782 600L768 664L742 742L758 778L716 778L678 700L652 610Z" fill="#383a42" />
      <path d="M656 628L642 594L852 488L902 486L884 512L784 574Z" fill="#8d939c" />
      <path d="M606 522L640 530L704 570" stroke="#8a8f9b" strokeWidth="5" fill="none" />
    </g>
    <path d="M652 596L856 494L890 492" stroke="#dde2e8" strokeWidth="6" fill="none" />
    <path d="M669 607L792 542L804 562L684 628Z" fill="#1a1a1f" />
    <g transform="translate(676 606) rotate(-28) skewX(-6) scale(0.74 1.020)">
      <Word text="TRACK" fill={RED} />
      <g transform="translate(84 0)">
        <Word text="BREED" fill={WHITE} />
      </g>
    </g>
    <circle cx="744" cy="686" r="21" fill="#1c1c22" stroke={INK} strokeWidth="5" />
    <circle cx="744" cy="686" r="12" fill="#34353d" stroke="#6c6f7b" strokeWidth="3" />
    <path d="M764 686Q766 676 778 676Q794 684 794 700Q790 716 776 716Q762 712 762 700Z" fill="#a9b6c6" stroke={INK} strokeWidth="5" />
  </g>
)

/** Everything bright below the seat: the rear-set pegs, the brake reservoir, and the little bell. */
const Pegs = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {/* Rear hugger */}
    <path d="M386 438Q392 436 400 442L500 492L566 540L560 620L470 640L440 560L406 510Q386 480 386 438Z" fill={GLOSS} stroke={INK} strokeWidth="7" />
    <path d="M396 470Q412 506 470 540L540 580" stroke={GLINT} strokeWidth="6" fill="none" />
    <path d="M500 520L542 512L560 560L506 560Z" fill="#d9d6ca" stroke={INK} strokeWidth="5" />
    <path d="M500 506H540V530H500Z" fill="#17171b" stroke={INK} strokeWidth="5" />
    {/* Pillion hanger */}
    <g fill="none">
      <path d="M512 482L430 586M568 520L470 572L432 596M512 482L568 520" stroke={INK} strokeWidth="27" />
      <path d="M376 512L434 582L406 592L382 548Z" stroke={INK} strokeWidth="19" />
      <path d="M512 482L430 586M568 520L470 572L432 596M512 482L568 520" stroke={METAL} strokeWidth="16" />
      <path d="M376 512L434 582L406 592L382 548Z" stroke={METAL} strokeWidth="8" />
      <path d="M508 484L432 580M564 516L474 562" stroke="#f3f6f9" strokeWidth="4" />
    </g>
    <path d="M396 590H436L432 614H400Z" fill="#1a1a1f" stroke={INK} strokeWidth="5" />
    <Bolt x={382} y={604} r={11} />
    <Bolt x={512} y={482} r={12} />
    <Bolt x={568} y={520} r={12} />
    {/* The bell */}
    <circle cx="529" cy="570" r="11" fill="none" stroke={INK} strokeWidth="8" />
    <circle cx="529" cy="570" r="11" fill="none" stroke="#d9b45a" strokeWidth="4" />
    <path d="M524 584H534L536 594Q544 602 545 616L550 624H508L513 616Q514 602 522 594Z" fill="#d3a94a" stroke={INK} strokeWidth="5" />
    <path d="M522 598Q518 606 518 616" stroke="#fff0c0" strokeWidth="4" fill="none" />
    {/* Rider's hanger and peg */}
    <path d="M570 604Q576 596 588 602L624 630L642 652L650 688L692 682Q712 684 712 704L732 752Q732 774 712 774L686 764L600 706L584 652ZM658 706L690 740L684 704Z" fillRule="evenodd" fill={METAL} stroke={INK} strokeWidth="7" />
    <path d="M580 612L596 654L610 698" stroke="#f3f6f9" strokeWidth="6" fill="none" />
    <path d="M640 730L668 746L642 794L632 810L620 802L618 780Z" fill="#a5abb2" stroke={INK} strokeWidth="6" />
    <path d="M636 752L656 762M630 766L648 776M626 780L642 788" stroke="#4d5158" strokeWidth="4" />
    <Bolt x={633} y={646} />
    <Bolt x={631} y={687} />
    <Bolt x={697} y={694} r={11} />
    <Bolt x={719} y={760} r={11} />
  </g>
)

const Exhaust = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <g stroke={INK} strokeWidth="8">
      <path d="M152 674L196 580L212 566L262 558Q278 560 290 576L346 620L412 650L506 726L560 750L604 772L640 800L728 866L728 882L700 888L604 852L470 838L402 836L298 772L196 728L178 712Z" fill="#26262d" />
      <path d="M404 802L470 806L600 844L700 884L604 854L470 840L402 836Z" fill="#4c4e58" strokeWidth="5" />
      <path d="M196 640L224 580L262 560Q278 562 290 576L346 620L412 650L506 726L524 746L606 802L592 818L480 792L400 762L340 736L232 726Q206 722 186 690Q182 668 196 640Z" fill="url(#bk-carbon)" />
    </g>
    <path d="M206 640L236 588L262 572" stroke={GLINT} strokeWidth="9" fill="none" />
    <path d="M282 580L344 632L408 662L500 736L598 802" stroke="#717a92" strokeWidth="6" fill="none" />
    <path d="M182 700L298 758L400 818" stroke="#4e5160" strokeWidth="5" fill="none" />
    {/* The mouth, on the side that faces back */}
    <ellipse cx="170" cy="630" rx="15" ry="43" transform="rotate(24 170 630)" fill={METAL_DARK} stroke={INK} strokeWidth="6" />
    <ellipse cx="166" cy="629" rx="8" ry="31" transform="rotate(24 166 629)" fill="#07060a" />
    <Bolt x={536} y={796} />
    <Bolt x={668} y={856} r={8} />
  </g>
)

const Belly = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M822 870L846 912H870L872 898L852 888L842 866Z" fill="#1a1a1f" stroke={INK} strokeWidth="6" />
    <path d="M694 806Q700 797 716 796L800 791L852 762L926 698L1000 750L1062 790L1118 848Q1120 862 1106 868L900 866L760 878L730 846Z" fill="#26272e" stroke={INK} strokeWidth="8" />
    <path d="M756 872L900 866L862 878L764 882Z" fill="#cfc9bd" />
    <path d="M926 712L890 758L800 806L720 808" stroke="#6c7284" strokeWidth="6" fill="none" />
    <path d="M926 712L1000 768L1090 846L960 806L900 764Z" fill="#383b46" />
    <path d="M852 802Q900 786 968 800Z" fill={INK} />
    <Bolt x={748} y={820} r={7} />
    {/* Red and white, down low: a push pin off the board, on its string */}
    <g transform="translate(868 836) rotate(-4)">
      <path d="M-40 6Q-40 -6 -26 -8L-10 -20Q4 -26 14 -14L36 -12Q42 -2 36 10Q20 20 -8 18L-30 18Q-40 16 -40 6Z" fill={WHITE} />
      <path d="M-32 8Q-16 16 0 6T32 0" stroke={RED} strokeWidth="4" fill="none" />
      <path d="M-14 6L-6 -4" stroke="#33343b" strokeWidth="3" />
      <circle cx="0" cy="-10" r="9" fill={RED} />
      <path d="M-4 -14L1 -16" stroke="#ffd0c8" strokeWidth="3" />
    </g>
  </g>
)

const SideCover = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M546 400L600 394L740 371L870 364L970 377L905 420L858 450Q846 466 862 478L902 492L852 504L738 560Q720 570 704 556L600 472Z" fill={MATTE} stroke={INK} strokeWidth="8" />
    <path d="M566 406L740 380L868 373L948 381L890 414Q740 424 600 408Z" fill={MATTE_LIT} />
    <path d="M572 404L740 379L868 371L946 380" stroke="#a5a9b5" strokeWidth="5" fill="none" />
    <path d="M722 560L764 490Q772 474 792 475L886 490L852 502Z" fill="#30323a" />
    <Bolt x={714} y={540} />
  </g>
)

const Tank = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M694 318L702 275Q720 240 780 204Q840 163 900 162L962 167L1012 185Q1054 196 1076 220L1128 276L1012 284Q936 290 920 316L892 356Q886 366 870 367L770 369L742 350Z" fill={GLOSS} stroke={INK} strokeWidth="8" />
    {/* Light along the shoulder, and the trees that were in it */}
    <path d="M722 270Q770 214 850 198L892 199Q902 211 922 224Q894 222 868 226Q790 236 722 270Z" fill={SHEEN} />
    <path d="M770 234Q816 208 868 206L884 207Q890 213 898 218Q850 217 800 232Z" fill={GLINT} />
    <path d="M714 262Q776 200 862 174" stroke={SPARK} strokeWidth="5.500" fill="none" />
    <path d="M996 192Q1034 226 1052 256Q1060 270 1060 284" stroke="#565d72" strokeWidth="5" fill="none" />
    <path d="M1024 200Q1062 210 1082 240L1108 268" stroke={SHEEN} strokeWidth="9" fill="none" />
    {/* Two red signs on top, seen almost edge on */}
    <path d="M822 188Q836 178 852 172M826 193Q842 184 856 177M832 183L838 189M842 177L849 184M898 163Q916 163 936 168M902 169Q920 169 932 173M910 162L914 171M924 163L926 173" stroke={RED} strokeWidth="3.500" fill="none" />
    {/* Quilted grip */}
    <path d="M734 340Q732 325 746 305Q780 272 830 258L876 252Q900 252 901 270L896 300Q886 326 868 336Q856 345 840 345L746 346Q734 346 734 340Z" fill="url(#bk-quilt)" stroke={INK} strokeWidth="6" />
    <path d="M740 336Q742 318 754 306Q786 278 832 265L876 259Q892 260 893 272" stroke="#80848f" strokeWidth="3.500" fill="none" />
    <path d={HONDA} transform="translate(928 214) rotate(14) scale(0.21)" fill={WHITE} stroke={INK} strokeWidth="26" paintOrder="stroke" />
    {/* The panel under it, which is nearly all reflection */}
    <path d="M890 357L926 312Q942 297 1002 290L1096 282L1090 298L972 378Q940 362 890 357Z" fill="#59647d" stroke={INK} strokeWidth="7" />
    <path d="M910 352L936 318Q952 304 1004 300L1060 296L1010 326L960 360Q936 354 910 352Z" fill="#a9b7d2" />
    <path d="M930 340L952 316L996 308L968 342Z" fill={SPARK} />
  </g>
)

// Three colours of short bristles round a curve that sags between the bars.
const TINSEL = [0, 1, 2].map((k) =>
  Array.from({ length: k === 2 ? 12 : 30 }, (_, i) => {
    const n = i * 3 + k
    const t = ((n * 37) % 97) / 97
    const x = 1204 + t * 62
    const y = 208 + Math.sin(t * Math.PI) * 26
    const a = n * 137.500
    return `M${x.toFixed(1)} ${y.toFixed(1)}L${at(x, y, 9 + (n % 5) * 2.500, a)}`
  }).join(''),
)

const Cockpit = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {/* Far mirror */}
    <path d="M1310 128L1332 170" stroke={INK} strokeWidth="16" />
    <path d="M1276 42Q1300 34 1313 48Q1336 76 1334 106L1324 138L1308 122L1282 96Z" fill="url(#bk-carbon)" stroke={INK} strokeWidth="7" />
    {/* Far bar, phone mount, fork tops */}
    <path d="M1030 192L1092 172" stroke={INK} strokeWidth="26" />
    <path d="M1032 191L1092 172" stroke="#3a3b43" strokeWidth="14" />
    <path d="M1068 126H1096V146H1068ZM1078 146L1086 176" fill="#1c1c22" stroke={INK} strokeWidth="6" />
    <path d="M1062 168L1112 156L1120 206L1074 210Z" fill="#2a2b32" stroke={INK} strokeWidth="6" />
    <path d="M1128 232H1168L1174 278H1122Z" fill={METAL_DARK} stroke={INK} strokeWidth="6" />
    <path d="M1118 222H1176V240H1118Z" fill="#1c1c22" stroke={INK} strokeWidth="6" />
    {/* Clocks */}
    <path d="M1262 206L1310 164L1330 198L1322 222L1282 236Z" fill="#2a2b32" stroke={INK} strokeWidth="6" />
    <path d="M1272 204L1304 178" stroke={METAL} strokeWidth="7" />
    {/* The tinsel tied round the bars */}
    <path d={TINSEL[0]} stroke="#f3e3a8" strokeWidth="3" />
    <path d={TINSEL[1]} stroke="#b98f3a" strokeWidth="3" />
    <path d={TINSEL[2]} stroke={RED} strokeWidth="3" />
    {/* Master cylinder, switches, grip, lever */}
    <path d="M1182 128H1218V160H1182Z" fill="#1c1c22" stroke={INK} strokeWidth="6" />
    <path d="M1190 172L1226 180Q1236 188 1226 196L1212 200Q1194 220 1194 262Q1204 262 1204 252" stroke={INK} strokeWidth="17" fill="none" />
    <path d="M1190 172L1226 180Q1232 188 1224 194L1212 200" stroke={METAL} strokeWidth="9" fill="none" />
    <path d="M1210 202Q1195 222 1194 258" stroke="#3f4049" strokeWidth="9" fill="none" />
    <path d="M1118 210L1178 156" stroke={INK} strokeWidth="46" />
    <path d="M1118 210L1172 162" stroke="#33343c" strokeWidth="34" />
    <path d="M1124 192L1166 154M1134 214L1180 172" stroke="#5a5d69" strokeWidth="4" />
    <path d="M1158 142L1196 146L1200 186L1176 196L1150 168Z" fill="#26272e" stroke={INK} strokeWidth="6" />
    <path d="M1134 146L1156 142L1158 154L1138 158Z" fill={RED} stroke={INK} strokeWidth="4" />
    <circle cx="1114" cy="213" r="17" fill="#6f7079" stroke={INK} strokeWidth="6" />
    <circle cx="1114" cy="213" r="7" fill="#7a4a22" />
  </g>
)

const Screen = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M1126 78L1132 70L1206 42Q1216 40 1224 48L1292 106L1356 170L1396 196L1438 256L1340 188L1302 158L1270 141L1200 96L1166 91L1140 91Z" fill="#1b2029" fillOpacity="0.93" stroke={INK} strokeWidth="8" />
    <path d="M1170 84L1214 58L1282 112L1348 176L1300 148L1206 90Z" fill="#46536a" fillOpacity="0.85" />
    <path d="M1212 60L1284 116L1350 178" stroke={GLINT} strokeWidth="6" fill="none" />
    <path d="M1130 82L1142 91L1200 96L1268 139" stroke={SPARK} strokeWidth="4.500" fill="none" />
    <path d={HONDA} transform="translate(1290 121) rotate(41) scale(0.11)" fill={WHITE} />
  </g>
)

const Fairing = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {/* Radiator, down inside */}
    <path d="M996 436L1096 398L1060 580L1040 650L1008 560Z" fill="#17181e" stroke={INK} strokeWidth="6" />
    <path d="M1028 446L1064 500L1050 560M1040 436L1078 486M1030 500L1066 484M1024 530L1058 544" stroke="#4b4e5b" strokeWidth="7" fill="none" />
    {/* Upper cowl and the hollow behind the lamp */}
    <path d="M1086 297Q1130 271 1200 262L1290 248Q1325 240 1331 214L1334 182L1392 196L1434 252Q1458 288 1461 322Q1458 354 1444 384L1428 382L1376 326L1324 340L1180 292Q1130 282 1086 297Z" fill={GLOSS} stroke={INK} strokeWidth="8" />
    <path d="M1168 282L1290 278Q1376 280 1404 306L1426 362L1380 322L1324 336L1240 312Z" fill="#050507" />
    <path d="M1206 268L1304 252L1290 260Z" fill={SPARK} stroke={SPARK} strokeWidth="5" />
    <path d="M1338 214Q1382 236 1404 276" stroke={SHEEN} strokeWidth="13" fill="none" />
    {/* The leg that runs down behind the panel */}
    <path d="M970 377L1100 326L1116 350L1082 404L1000 436Q994 446 1004 470L1020 560L1042 640L1038 652L1104 800L1048 748L998 640L946 516Q930 498 902 488L866 470Q854 458 866 445L906 422Z" fill={GLOSS} stroke={INK} strokeWidth="8" />
    <path d="M976 446Q1000 452 1006 480L1024 590L1036 650Q1010 610 994 560L968 480Z" fill={SHEEN} />
    <path d="M884 446L960 400M944 500Q966 520 1000 620L1040 720" stroke={GLINT} strokeWidth="5.500" fill="none" />
    <Bolt x={904} y={470} r={8} />
    {/* The big panel */}
    <path
      d="M1116 350L1164 320L1326 341L1376 325Q1398 330 1440 384Q1449 400 1438 413L1416 433L1394 434L1340 484L1310 502Q1244 560 1204 610L1150 712L1102 800L1036 652Q1030 640 1040 610L1096 400Z"
      fill={GLOSS}
      stroke={INK}
      strokeWidth="8"
    />
    <path d="M1128 358L1166 334L1322 356L1378 342Q1398 350 1424 384L1376 372L1330 380L1168 352Z" fill={SHEEN} />
    <path d="M1048 634L1102 412M1052 650L1102 772" stroke="#5a6480" strokeWidth="6" fill="none" />
    <path d="M1334 470L1244 548Q1204 590 1176 640L1132 726" stroke="#2f3546" strokeWidth="16" fill="none" />
    {/* The shoulder that throws the light */}
    <path d="M970 378Q1040 334 1090 309Q1136 286 1180 290L1326 340L1300 350L1166 322Q1106 326 1000 382Z" fill="#2a3040" stroke={INK} strokeWidth="7" />
    <path d="M1000 370Q1064 330 1110 312Q1146 298 1178 302L1290 336L1166 314Q1100 316 1000 370Z" fill={GLINT} />
    <path d="M1136 306L1180 306L1214 318L1166 312Z" fill={SPARK} />
    {/* Indicator */}
    <path d="M1332 400Q1330 372 1354 368Q1378 368 1388 398L1384 414L1352 412Z" fill="#0c0c10" stroke={INK} strokeWidth="5" />
    <path d="M1348 392Q1352 382 1364 384L1388 402L1386 414L1366 410Z" fill="#ff9d2e" stroke={INK} strokeWidth="4" />
    <path d="M1346 420L1384 430L1420 428" stroke={GLINT} strokeWidth="6" fill="none" />
    {/* CBR 250R */}
    <g transform="translate(1122 364) rotate(5)">
      <path d="M14 0H46L42 8H20L12 20H38L34 28H6Q-3 28 0 19L6 5Q8 0 14 0ZM53 0H84Q92 0 90 7Q88 12 83 14Q88 16 86 21Q84 28 75 28H41ZM60 7L58 11.500H76Q80 9 78 7ZM54 16.500L51 21.500H73Q76 19 74 16.500ZM97 0H128Q137 0 134 8Q132 14 124 17L140 32L122 28L110 17.500H102L98 28H85ZM104 7L102 11.500H121Q124 9 122 7Z" fill={WHITE} fillRule="evenodd" transform="scale(0.940)" />
      <g transform="translate(34 32) skewX(-14) scale(0.92 0.9)">
        <Word text="250" fill={WHITE} />
        <g transform="translate(49 0)">
          <Word text="R" fill={RED} />
        </g>
      </g>
    </g>
    {/* The wings: blades of carbon stacked on each other, longest at the bottom */}
    <g stroke={INK} strokeWidth="4.500">
      <path d="M1112 436L1124 427L1262 415Q1269 418 1265 428L1140 452L1122 447Z" fill="url(#bk-twill)" />
      <path d="M1128 443L1138 433L1264 421Q1267 430 1258 442L1150 464L1140 456Z" fill="url(#bk-twill)" />
      <path d="M1154 451L1263 430Q1260 450 1238 461L1138 484Z" fill="url(#bk-twill)" />
    </g>
    <path d="M1118 434L1260 419M1138 440L1260 425M1158 455L1258 436" stroke={SPARK} strokeWidth="3" fill="none" />
    {/* 决不放弃: never give up */}
    <g fill={WHITE}>
      {(
        [
          [1160, 520, 68],
          [1145, 575, 64],
          [1131, 629, 68],
          [1116, 685, 70],
        ] as const
      ).map(([x, y, s], i) => (
        <path key={y} d={NEVER_GIVE_UP[i]} transform={`translate(${x} ${y}) rotate(4) scale(${s / 100})`} />
      ))}
    </g>
    {/* Headlight, and the chin spoiler under it */}
    <path d="M1358 254Q1410 252 1440 266Q1460 296 1464 324Q1462 358 1446 388L1430 380Q1420 342 1404 316Q1388 280 1358 254Z" className="bk-lamp" stroke={INK} strokeWidth="7" />
    <path d="M1404 258L1416 300L1440 366" stroke="#6b6455" strokeWidth="4" fill="none" />
    <path d="M1378 262L1398 290M1426 268L1448 322L1448 344" stroke="#fff" strokeWidth="6" fill="none" opacity="0.85" />
    <path d="M1420 414Q1466 410 1484 432L1510 486L1490 464Q1470 440 1424 434Z" fill={GLOSS} stroke={INK} strokeWidth="7" />
    <path d="M1470 422Q1484 432 1504 476" stroke={SPARK} strokeWidth="4.500" fill="none" />
    {/* Two white eyes on the nose, like the man on the board */}
    <g transform="translate(1378 229) rotate(30)" fill={WHITE}>
      <path d="M-24 -10L-3 2Q-6 11 -14 9Q-22 5 -24 -10ZM24 -10L3 2Q6 11 14 9Q22 5 24 -10Z" />
    </g>
  </g>
)

const NearMirror = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M1380 146L1376 184" stroke={INK} strokeWidth="19" />
    <path d="M1380 146L1376 184" stroke="#34353d" strokeWidth="9" />
    <path d="M1334 180L1356 176L1374 182L1400 192L1396 208L1376 206L1340 194Z" fill="#24252c" stroke={INK} strokeWidth="6" />
    <path d="M1364 132Q1362 88 1378 52Q1392 44 1402 60Q1416 84 1409 112Q1402 142 1386 152Q1370 146 1364 132Z" fill="url(#bk-carbon)" stroke={INK} strokeWidth="7" />
    <path d="M1376 74Q1370 100 1372 128" stroke={GLINT} strokeWidth="5" fill="none" />
  </g>
)

const Fork = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {/* Brake hoses */}
    <path d="M1238 560Q1240 640 1300 656L1384 676M1212 600Q1216 672 1262 686Q1292 694 1300 728" stroke={INK} strokeWidth="13" fill="none" />
    <path d="M1238 560Q1240 640 1300 656L1384 676M1212 600Q1216 672 1262 686Q1292 694 1300 728" stroke="#565965" strokeWidth="4" fill="none" />
    {/* Caliper */}
    <path d="M1300 714L1336 698L1370 702L1376 730L1362 762L1354 790L1322 798L1306 772Z" fill="#6a6e78" stroke={INK} strokeWidth="6" />
    <path d="M1296 722H1326V738H1296ZM1300 752H1328V768H1300Z" fill={METAL_DARK} stroke={INK} strokeWidth="4" />
    {/* Mudguard */}
    <path d="M1336 506Q1370 480 1412 485Q1484 495 1528 519L1516 528L1452 534L1432 548L1398 542L1352 532Z" fill={GLOSS} stroke={INK} strokeWidth="8" />
    <path d="M1372 498Q1440 490 1508 518" stroke={GLINT} strokeWidth="6" fill="none" />
    <path d="M1394 520Q1420 508 1450 520L1424 530Z" fill={INK} />
    <path d="M1362 528L1430 544L1438 552L1438 622L1426 656L1402 614Z" fill={GLOSS} stroke={INK} strokeWidth="7" />
    <g transform="translate(1396 566) rotate(62) scale(0.8)">
      <Word text="ABS" fill={WHITE} />
    </g>
    {/* The near leg, and the axle at the end of it */}
    <path d="M1300 512L1344 490L1360 544L1462 758L1434 774L1318 566Z" fill="#4b4c54" stroke={INK} strokeWidth="8" />
    <path d="M1338 512L1350 550L1446 752" stroke="#8d919e" strokeWidth="7" fill="none" />
    <path d="M1432 772L1464 756L1484 792L1462 810L1448 808Z" fill="#7b7f89" stroke={INK} strokeWidth="6" />
    <Bolt x={1460} y={785} r={12} />
    <Bolt x={1382} y={550} r={8} />
    <Bolt x={1420} y={624} r={8} />
    {/* Amber reflector */}
    <circle cx="1340" cy="622" r="25" fill="#ffb51f" stroke={INK} strokeWidth="6" />
    <path d="M1319 616A21 21 0 0 1 1361 616Z" fill="#d97f12" />
  </g>
)

/** The hub in front of the disc: five arms to the disc, and the slotted ring the ABS counts. */
const FrontHub = ({ x, y }: { x: number; y: number }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d={Array.from({ length: 5 }, (_, i) => `M${at(x, y, 30, i * 72 + 20)}L${at(x, y, 94, i * 72 + 50)}L${at(x, y, 30, i * 72 + 80)}`).join('')} fill="none" stroke={INK} strokeWidth="15" />
    <path d={Array.from({ length: 5 }, (_, i) => `M${at(x, y, 30, i * 72 + 20)}L${at(x, y, 94, i * 72 + 50)}L${at(x, y, 30, i * 72 + 80)}`).join('')} fill="none" stroke="#4d505c" strokeWidth="6" />
    {Array.from({ length: 5 }, (_, i) => {
      const [bx, by] = at(x, y, 95, i * 72 + 50).split(' ')
      return <Bolt key={i} x={+bx} y={+by} r={9} />
    })}
    <circle cx={x} cy={y} r="47" fill="#2a2b32" stroke={INK} strokeWidth="5" />
    <circle cx={x} cy={y} r="42" fill="none" stroke={METAL} strokeWidth="10" strokeDasharray="4.600 3.200" />
    <circle cx={x} cy={y} r="24" fill="#5b5e69" stroke={INK} strokeWidth="5" />
  </g>
)

const REAR_WHEEL = { ...REAR, r: 260, disc: 80, spokes: 18, signs: REAR_RIM, from: 66, step: 14.500 }
const FRONT_WHEEL = { ...FRONT, r: 258, disc: 120, spokes: 12, signs: FRONT_RIM, from: 44, step: 14.500 }

const Patterns = () => (
  <defs>
    <pattern id="bk-carbon" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
      <path d="M0 0H10V10H0Z" fill="#1c1e26" />
      <path d="M0 0H5V5H0ZM5 5H10V10H5Z" fill="#363c4a" />
    </pattern>
    <pattern id="bk-twill" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <path d="M0 0H8V8H0Z" fill="#272b36" />
      <path d="M0 0H4V8H0Z" fill="#69748c" />
    </pattern>
    <pattern id="bk-quilt" width="26" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-14) skewX(-24)">
      <path d="M0 0H26V22H0Z" fill="#121216" />
      <path d="M2 2H24V20H2Z" fill="#383a43" />
      <path d="M2 2H24L19 8H7Z" fill="#5d606c" />
    </pattern>
  </defs>
)

/** Everything in front of the wheels. */
const Body = () => (
  <>
    <Pegs />
    <Exhaust />
    <Seat />
    <TailPaint />
    <SideCover />
    <Tank />
    <Belly />
    <Cockpit />
    <Fork />
    <Screen />
    <Fairing />
    <NearMirror />
  </>
)

/** My own bike, black, from its photographs: the wings, the stickers, the writing down the side. */
export const Bike = memo(function Bike() {
  return (
    <svg viewBox="-22 -14 1760 1020" className="block h-auto w-full overflow-visible" aria-hidden>
      <Patterns />
      <ellipse cx="850" cy="996" rx="840" ry="20" fill="#000" opacity="0.45" />
      {/* What the wet road gives back: the lamp, the tail light, and the white of the writing */}
      <g className="bk-wet" fill="none" strokeLinecap="round" strokeWidth="9">
        <path className="bk-wet-eye" d="M1352 1030H1486M1376 1052H1462M1390 1074H1452M1404 1096H1436" />
        <path d="M176 1030H242M190 1052H230M202 1074H216" stroke="#ff4a35" opacity="0.45" />
        <path d="M1086 1030H1172M1104 1052H1156M1118 1074H1140" stroke={WHITE} opacity="0.22" />
        <path d="M1304 1030H1330M1310 1052H1324" stroke="#ffb51f" opacity="0.4" />
      </g>
      {/* Taken from a photo with a slight lean, so it is set level on its wheels here */}
      <g transform="rotate(-2.200 254 990)">
        <Tail />
        <Engine />
        <Wheel {...REAR_WHEEL} />
        <Wheel {...FRONT_WHEEL} />
        <FrontHub {...FRONT} />
        <Body />
        {/* The street lamp behind it, and the red door it is pointed at */}
        <g fill="none" strokeWidth="6" strokeLinecap="round">
          <path
            className="bk-warm"
            d="M126 178L166 176M12 500L70 372M130 292L172 276M250 193L356 204M396 212L438 217M704 276Q722 242 780 206M20 640Q40 560 104 508M198 584L214 568L260 560M1128 74L1204 44M1378 54Q1364 88 1366 128"
          />
          <path className="bk-door" d="M1512 516L1526 520M1700 700Q1716 780 1692 870M1486 440L1508 482" />
        </g>
      </g>
    </svg>
  )
})

const VIEW = '-22 -14 1760 1020'

/** The bike taken apart for the road, so that its wheels can turn: what is behind them, each wheel, and the rest. */
export const BikeInParts = () => (
  <>
    <svg viewBox={VIEW} data-bike="behind">
      <Patterns />
      <Tail />
      <Engine />
    </svg>
    <svg viewBox={VIEW} data-bike="rear">
      <Wheel {...REAR_WHEEL} turning />
    </svg>
    <svg viewBox={VIEW} data-bike="front">
      <Wheel {...FRONT_WHEEL} turning />
      <FrontHub {...FRONT} />
    </svg>
    <svg viewBox={VIEW} data-bike="body">
      <Patterns />
      <WheelLight {...REAR_WHEEL} />
      <WheelLight {...FRONT_WHEEL} />
      <Body />
    </svg>
  </>
)
