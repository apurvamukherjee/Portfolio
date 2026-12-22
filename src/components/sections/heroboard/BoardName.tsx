import { useEffect, useState, type SVGProps } from 'react'

/**
 * My name, huge on the wall behind the board: solid dark red letters, lit from above by the one
 * bulb, with a short extrusion and a soft red glow behind them. Each layer reads --px/--py (set
 * from the pointer) for a little parallax. Decorative: aria-hidden by the parent.
 *
 * `decrypt` changes to scramble the letters for a moment and settle back (an easter egg).
 */

const W = 1000
const H = 240
const BASELINE = 205
const FONT = 252
const DEPTH = 8
const GLYPHS = '01<>/{}#$%&*+=ABCDEFXZ'

function scramble(word: string, settled: number) {
  return word
    .split('')
    .map((ch, i) => (i < settled ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
    .join('')
}

export function BoardName({ word, reduced, decrypt }: { word: string; reduced: boolean; decrypt: number }) {
  const [shown, setShown] = useState(word)

  useEffect(() => {
    if (!decrypt || reduced) return
    let frame = 0
    const id = window.setInterval(() => {
      frame++
      const settled = Math.max(0, Math.floor((frame - 8) / 3))
      setShown(scramble(word, settled))
      if (settled >= word.length) {
        window.clearInterval(id)
        setShown(word)
      }
    }, 45)
    return () => {
      window.clearInterval(id)
      setShown(word)
    }
  }, [decrypt, word, reduced])

  const text = (props: SVGProps<SVGTextElement>) => (
    <text
      x={W / 2}
      y={BASELINE}
      textAnchor="middle"
      textLength={W - 30}
      lengthAdjust="spacingAndGlyphs"
      fontSize={FONT}
      fontWeight={900}
      fontFamily="Poppins, 'Helvetica Neue', Arial, sans-serif"
      {...props}
    >
      {shown}
    </text>
  )

  return (
    <svg className="bn" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" focusable="false">
      <defs>
        {/* Deep red, brightest at the top where the bulb hits. */}
        <linearGradient id="bn-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c8141b" />
          <stop offset="0.45" stopColor="#8a0a10" />
          <stop offset="1" stopColor="#3d0306" />
        </linearGradient>
        {/* The bulb's warm pool, centred above the middle letters. */}
        <radialGradient id="bn-bulb" gradientUnits="userSpaceOnUse" cx={W / 2} cy="-20" r="520">
          <stop offset="0" stopColor="#ffb889" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#ff6a4a" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ff6a4a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bn-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff7a5c" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="#ff2a22" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ff2a22" stopOpacity="0" />
        </linearGradient>
        <filter id="bn-glow" x="-10%" y="-40%" width="120%" height="180%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      <g className="hn-layer hn-l0">{text({ fill: '#ff1a1a', className: 'bn-glow', filter: 'url(#bn-glow)' })}</g>

      <g className="hn-layer hn-l1">
        {Array.from({ length: DEPTH }, (_, i) => DEPTH - i).map((d) => (
          <g key={d} transform={`translate(${d * 0.9} ${d * 1.4})`}>
            {text({ fill: d === DEPTH ? '#000' : '#1c0204', opacity: 1 - d / (DEPTH + 4) })}
          </g>
        ))}
      </g>

      <g className="hn-layer hn-l2">
        {text({ fill: 'url(#bn-face)' })}
        {text({ fill: 'url(#bn-bulb)' })}
        {text({ fill: 'none', stroke: 'url(#bn-rim)', strokeWidth: 2.2, strokeLinejoin: 'round' })}
      </g>
    </svg>
  )
}
