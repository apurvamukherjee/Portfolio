import { useState } from 'react'

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

type Cell = 'X' | 'O' | null

function winner(cells: Cell[]): Cell | 'draw' | null {
  for (const [a, b, c] of LINES) if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) return cells[a]
  return cells.every(Boolean) ? 'draw' : null
}

/** The board's move: win if it can, block if it must, else the centre, a corner, anything. */
function botMove(cells: Cell[]): number {
  const free = cells.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0)
  for (const mark of ['O', 'X'] as const) {
    for (const i of free) {
      const next = [...cells]
      next[i] = mark
      if (winner(next) === mark) return i
    }
  }
  if (free.includes(4)) return 4
  const corners = free.filter((i) => [0, 2, 6, 8].includes(i))
  const pool = corners.length ? corners : free
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Noughts and crosses on a napkin. You are X; the board plays O and doesn't go easy. */
export function TicTacToe({ size }: { size: (n: number) => string }) {
  const [cells, setCells] = useState<Cell[]>(Array(9).fill(null))
  const [score, setScore] = useState({ you: 0, board: 0 })
  const result = winner(cells)

  const play = (i: number) => {
    if (cells[i] || result) return
    const next = [...cells]
    next[i] = 'X'
    const after = winner(next)
    if (!after) next[botMove(next)] = 'O'
    const final = winner(next)
    if (final === 'X') setScore((s) => ({ ...s, you: s.you + 1 }))
    if (final === 'O') setScore((s) => ({ ...s, board: s.board + 1 }))
    setCells(next)
  }

  const status = result === 'X' ? 'you win. rematch?' : result === 'O' ? 'the board wins.' : result === 'draw' ? 'draw. again?' : 'you are X'

  return (
    <div className="text-[#2b2724]" style={{ fontFamily: "'Bradley Hand', 'Segoe Print', 'Marker Felt', cursive" }}>
      <p style={{ fontSize: size(15), lineHeight: 1.1, marginBottom: size(6) }}>
        noughts & crosses <span style={{ fontSize: size(12) }}>· {score.you}–{score.board}</span>
      </p>
      <div role="grid" aria-label="Noughts and crosses" className="grid grid-cols-3" style={{ gap: size(3) }}>
        {cells.map((c, i) => (
          <button
            key={i}
            type="button"
            role="gridcell"
            aria-label={c ? `${c} in square ${i + 1}` : `Play square ${i + 1}`}
            onClick={() => play(i)}
            className="flex aspect-square items-center justify-center bg-[#fffdf7] font-bold hover:bg-[#fff3d6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d7261e]"
            style={{ fontSize: size(26), color: c === 'X' ? '#1d3d8f' : '#b3261e', boxShadow: 'inset 0 0 0 1px #d8cfbd' }}
          >
            {c}
          </button>
        ))}
      </div>
      <p className="flex items-center justify-between" style={{ fontSize: size(13), marginTop: size(6) }}>
        <span aria-live="polite">{status}</span>
        {(result || cells.some(Boolean)) && (
          <button type="button" onClick={() => setCells(Array(9).fill(null))} className="underline decoration-dotted">
            reset
          </button>
        )}
      </p>
    </div>
  )
}
