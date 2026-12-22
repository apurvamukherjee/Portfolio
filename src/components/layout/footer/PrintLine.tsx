import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { startLine } from './lineStage'

/** A red string from edge to edge, with whatever is pegged to it hanging and swinging. */
export function PrintLine({ children, reduced, className = '' }: { children: ReactNode; reduced: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => (ref.current ? startLine(ref.current, reduced) : undefined), [reduced])
  return (
    <div ref={ref} className={`ft-line ${className}`}>
      <svg aria-hidden className="ft-line-string" focusable="false">
        <path data-line />
      </svg>
      <ul className="ft-line-prints">{children}</ul>
    </div>
  )
}

/** One place on the string: the peg, and the print below it. `order` staggers the developing. */
export function Pegged({ order, ink, wide, children }: { order: number; ink: string; wide?: boolean; children: ReactNode }) {
  return (
    <li className={wide ? 'ft-peg is-wide' : 'ft-peg'} style={{ '--ink': ink, '--order': order } as CSSProperties}>
      <div data-print className="ft-hang">
        {children}
        <svg aria-hidden className="ft-clip" viewBox="0 0 14 34" focusable="false">
          <path d="M2.2 1.5h4.2v31H4.6L2.2 24z" fill="#c99a5b" />
          <path d="M7.6 1.5h4.2V24l-2.4 8.5H7.6z" fill="#b98848" />
          <path d="M1.4 12.4h11.2v2.6H1.4z" fill="#5b5f66" />
          <path d="M6.4 1.5v31M7.6 1.5v31" stroke="#6e4a1f" strokeWidth=".7" />
        </svg>
      </div>
    </li>
  )
}

export type Scene = 'linkedin' | 'github' | 'instagram' | 'leetcode' | 'resume'

/** The picture on each print, drawn flat in two tones of its ink. */
export function PrintScene({ scene }: { scene: Scene }) {
  return (
    <svg aria-hidden className="ft-scene" viewBox="0 0 100 84" preserveAspectRatio="xMidYMid slice" focusable="false">
      <rect width="100" height="84" fill="var(--ink)" />
      {SCENES[scene]}
    </svg>
  )
}

const DARK = 'rgb(0 0 0 / 0.26)'
const PALE = 'rgb(255 255 255 / 0.3)'

const SCENES: Record<Scene, ReactNode> = {
  // People who know people.
  linkedin: (
    <g>
      <path d="M14 66 34 40 58 58 84 22M34 40 22 16M58 58 90 66" stroke={PALE} strokeWidth="2" fill="none" />
      {[[14, 66, 7], [34, 40, 10], [58, 58, 8], [84, 22, 9], [22, 16, 5], [90, 66, 6]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill={DARK} />
      ))}
    </g>
  ),
  // A year of green squares, in whatever ink is to hand.
  github: (
    <g>
      {Array.from({ length: 70 }, (_, i) => {
        const level = [0, 1, 0, 2, 3, 1, 0, 2, 1, 3, 0, 0, 2][(i * 7) % 13]
        return (
          <rect key={i} x={3 + (i % 10) * 9.6} y={8 + Math.floor(i / 10) * 9.6} width="7.8" height="7.8" rx="1.4" fill={level ? '#fff' : '#000'} opacity={level ? level * 0.12 : 0.22} />
        )
      })}
    </g>
  ),
  // The trek: a sun, two ridges.
  instagram: (
    <g>
      <circle cx="72" cy="26" r="13" fill="#ffd38a" opacity="0.85" />
      <path d="M0 66 26 34 44 54 62 38 100 70V84H0z" fill={DARK} />
      <path d="M0 76 22 60 48 72 76 56 100 74V84H0z" fill="rgb(0 0 0 / 0.3)" />
    </g>
  ),
  // Bars getting taller, one solved at a time.
  leetcode: (
    <g>
      {[14, 24, 20, 36, 44, 40, 58].map((h, i) => (
        <rect key={i} x={6 + i * 13} y={84 - h} width="9" height={h} fill={i === 6 ? PALE : DARK} />
      ))}
    </g>
  ),
  resume: (
    <g>
      <path d="M24 10h38l14 14v60H24z" fill="rgb(255 255 255 / 0.88)" />
      <path d="M62 10v14h14z" fill={DARK} />
      <path d="M32 32h22M32 40h36M32 47h36M32 54h30M32 64h36M32 71h24" stroke="rgb(40 24 0 / 0.42)" strokeWidth="2.6" />
    </g>
  ),
}
