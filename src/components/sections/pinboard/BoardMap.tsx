import { memo } from 'react'
import { BOARD_H, BOARD_W } from '../../../data/pinboard'

/** Small deterministic generator, so the made-up city is the same on every visit and every render. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const rand = seeded(19940117)

const COLS = 28
const ROWS = 18
const CELL_W = BOARD_W / COLS
const CELL_H = BOARD_H / ROWS

/** Blocks between the streets: most are paper, some are parks or a warm district tint. */
const BLOCKS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = i % COLS
  const row = Math.floor(i / COLS)
  const r = rand()
  const fill = r < 0.07 ? '#c9d3a6' : r < 0.2 ? '#edc995' : r < 0.26 ? '#e4b98a' : null
  return { col, row, fill }
}).filter((b) => b.fill)

/** A made-up city on a paper sheet: a street grid, two avenues cutting across, a river and a rail line. */
export const BoardMap = memo(function BoardMap() {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <filter id="pin-paper" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix in="noise" type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 0.12" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
          <feBlend in="SourceGraphic" mode="multiply" />
        </filter>
      </defs>

      <g filter="url(#pin-paper)">
        <rect width={BOARD_W} height={BOARD_H} fill="#ece3cf" />

        {BLOCKS.map((b) => (
          <rect
            key={`${b.col}-${b.row}`}
            x={b.col * CELL_W + 3}
            y={b.row * CELL_H + 3}
            width={CELL_W - 6}
            height={CELL_H - 6}
            fill={b.fill ?? undefined}
            opacity={0.75}
          />
        ))}

        {/* The river, wide on the right and narrowing as it bends down the board. */}
        <path
          d={`M ${BOARD_W - 210} 0 C ${BOARD_W - 330} 220, ${BOARD_W - 120} 420, ${BOARD_W - 260} 620 S ${BOARD_W - 140} ${BOARD_H - 60}, ${BOARD_W - 190} ${BOARD_H}`}
          fill="none"
          stroke="#b7ccd2"
          strokeWidth={58}
        />

        {/* Street grid. */}
        <g stroke="#fbf8f0" strokeWidth={3}>
          {Array.from({ length: COLS + 1 }, (_, i) => (
            <line key={`v${i}`} x1={i * CELL_W} y1={0} x2={i * CELL_W} y2={BOARD_H} />
          ))}
          {Array.from({ length: ROWS + 1 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * CELL_H} x2={BOARD_W} y2={i * CELL_H} />
          ))}
        </g>

        {/* Two avenues across the grid, and a dashed rail line. */}
        <g fill="none" strokeLinecap="round">
          <path d={`M 0 ${BOARD_H - 120} L ${BOARD_W} 140`} stroke="#f7dcae" strokeWidth={9} />
          <path d={`M 0 ${BOARD_H - 120} L ${BOARD_W} 140`} stroke="#d9a25c" strokeWidth={1.5} />
          <path d={`M 180 0 L 760 ${BOARD_H}`} stroke="#f7dcae" strokeWidth={7} />
          <path d={`M 180 0 L 760 ${BOARD_H}`} stroke="#d9a25c" strokeWidth={1.2} />
          <path d={`M 0 230 C 360 300, 640 180, ${BOARD_W} 330`} stroke="#6f6a63" strokeWidth={2} strokeDasharray="10 6" opacity={0.6} />
        </g>

        {/* Hand-drawn marker work: a ring and a few dashes, as if someone had been working the case. */}
        <g fill="none" stroke="#c0392b" strokeWidth={3} strokeLinecap="round" opacity={0.7}>
          <ellipse cx={705} cy={420} rx={215} ry={175} strokeDasharray="22 10" transform="rotate(-6 705 420)" />
          <path d="M 120 760 l 40 -18 m 6 -4 l 40 -14" />
          <path d="M 1240 300 q 30 -10 52 6" />
        </g>
      </g>
    </svg>
  )
})
