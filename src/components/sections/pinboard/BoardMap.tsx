import { memo, useId } from 'react'
import { BOARD_H, BOARD_W } from '../../../data/pinboard'

/** Small deterministic generator, so the made-up city is the same on every visit and every render. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const COLS = 28

/** Blocks between the streets: most are paper, some are parks or a warm district tint. */
function makeBlocks(rows: number) {
  const rand = seeded(19940117)
  return Array.from({ length: COLS * rows }, (_, i) => {
    const col = i % COLS
    const row = Math.floor(i / COLS)
    const r = rand()
    const fill = r < 0.07 ? '#c9d3a6' : r < 0.2 ? '#edc995' : r < 0.26 ? '#e4b98a' : null
    return { col, row, fill }
  }).filter((b) => b.fill)
}

/** A made-up city on a paper sheet: a street grid, two avenues cutting across, a river and a rail line. */
export const BoardMap = memo(function BoardMap({ w = BOARD_W, h = BOARD_H }: { w?: number; h?: number }) {
  const ROWS = Math.round((COLS * h) / w)
  const CELL_W = w / COLS
  const CELL_H = h / ROWS
  const BLOCKS = makeBlocks(ROWS)
  const paper = `pin-paper-${useId().replace(/:/g, '')}`
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <filter id={paper} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix in="noise" type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 0.12" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
          <feBlend in="SourceGraphic" mode="multiply" />
        </filter>
      </defs>

      <g filter={`url(#${paper})`}>
        <rect width={w} height={h} fill="#ece3cf" />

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
          d={`M ${w - 210} 0 C ${w - 330} 220, ${w - 120} 420, ${w - 260} 620 S ${w - 140} ${h - 60}, ${w - 190} ${h}`}
          fill="none"
          stroke="#b7ccd2"
          strokeWidth={58}
        />

        {/* Street grid. */}
        <g stroke="#fbf8f0" strokeWidth={3}>
          {Array.from({ length: COLS + 1 }, (_, i) => (
            <line key={`v${i}`} x1={i * CELL_W} y1={0} x2={i * CELL_W} y2={h} />
          ))}
          {Array.from({ length: ROWS + 1 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * CELL_H} x2={w} y2={i * CELL_H} />
          ))}
        </g>

        {/* Two avenues across the grid, and a dashed rail line. */}
        <g fill="none" strokeLinecap="round">
          <path d={`M 0 ${h - 120} L ${w} 140`} stroke="#f7dcae" strokeWidth={9} />
          <path d={`M 0 ${h - 120} L ${w} 140`} stroke="#d9a25c" strokeWidth={1.5} />
          <path d={`M 180 0 L 760 ${h}`} stroke="#f7dcae" strokeWidth={7} />
          <path d={`M 180 0 L 760 ${h}`} stroke="#d9a25c" strokeWidth={1.2} />
          <path d={`M 0 230 C 360 300, 640 180, ${w} 330`} stroke="#6f6a63" strokeWidth={2} strokeDasharray="10 6" opacity={0.6} />
        </g>

        {/* Hand-drawn marker work: a ring and a few dashes, as if someone had been working the case. */}
        <g fill="none" stroke="#c0392b" strokeWidth={3} strokeLinecap="round" opacity={0.7}>
          <ellipse cx={w * 0.503} cy={h * 0.477} rx={w * 0.154} ry={h * 0.2} strokeDasharray="22 10" transform={`rotate(-6 ${w * 0.503} ${h * 0.477})`} />
          <path d="M 120 760 l 40 -18 m 6 -4 l 40 -14" />
          <path d="M 1240 300 q 30 -10 52 6" />
        </g>
      </g>
    </svg>
  )
})
