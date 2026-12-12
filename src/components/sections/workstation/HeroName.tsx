import { useEffect, useState, type SVGProps } from 'react'

/**
 * The name set huge behind the figure, as one SVG so every layer lines up exactly: an extruded
 * depth stack, brushed metal on the face, scrolling code clipped to the letters, a light sweep
 * across them, and a red edge. Each layer reads --px/--py (set from the pointer) to move a
 * different amount, so the lettering has parallax depth. Decorative: aria-hidden by the parent.
 *
 * `decrypt` changes to scramble the letters for a moment and settle back (an easter egg).
 */

const W = 1000
const H = 240
const BASELINE = 205
const FONT = 252
const DEPTH = 9
const GLYPHS = '01<>/{}#$%&*+=ABCDEFXZ'

// Code lines that scroll inside the letters. Short, true to the stack.
const CODE = [
  'const apurva = await ship(idea, { stack: ["react", "rn", "node"] })',
  'export default function App() { return <Portfolio owner="apurva" /> }',
  'git push origin main  →  deploy apurva.space  ✓ live',
  'while (true) { learn(); build(); ship(); }',
  'SELECT * FROM ideas WHERE status = "shipping" ORDER BY impact DESC;',
  'npm run build && npm run deploy  // 0 errors, 0 warnings',
  '0x41 0x50 0x55 0x52 0x56 0x41  // APURVA',
  'useEffect(() => scene.setProgress(scrollY), [scrollY])',
]

function scramble(word: string, settled: number) {
  return word
    .split('')
    .map((ch, i) => (i < settled ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
    .join('')
}

export function HeroName({ word, reduced, decrypt }: { word: string; reduced: boolean; decrypt: number }) {
  const [shown, setShown] = useState(word)

  useEffect(() => {
    if (!decrypt) return
    if (reduced) return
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
    <svg className="hn" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" focusable="false">
      <defs>
        <linearGradient id="hn-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="hn-m0" />
          <stop offset="0.46" className="hn-m1" />
          <stop offset="0.52" className="hn-m2" />
          <stop offset="0.6" className="hn-m3" />
          <stop offset="1" className="hn-m4" />
        </linearGradient>
        <linearGradient id="hn-edge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4040" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#ff1a1a" stopOpacity="0.15" />
          <stop offset="1" stopColor="#ff4040" stopOpacity="0.8" />
        </linearGradient>
        <pattern id="hn-brush" width="7" height="3" patternUnits="userSpaceOnUse">
          <rect width="7" height="1" y="0" fill="#fff" opacity="0.08" />
          <rect width="4" height="1" y="2" x="2" fill="#000" opacity="0.18" />
        </pattern>
        <linearGradient id="hn-sheen" gradientUnits="userSpaceOnUse" x1="-360" y1="0" x2="-60" y2="60">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
          {!reduced && (
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              values="0 0; 1500 0; 1500 0"
              keyTimes="0; 0.55; 1"
              dur="7s"
              repeatCount="indefinite"
            />
          )}
        </linearGradient>
        <clipPath id="hn-clip">{text({})}</clipPath>
        <filter id="hn-glow" x="-10%" y="-30%" width="120%" height="160%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      {/* Red glow behind everything. */}
      <g className="hn-layer hn-l0">{text({ fill: 'none', stroke: '#ff1a1a', strokeWidth: 5, filter: 'url(#hn-glow)', className: 'hn-glow' })}</g>

      {/* Extruded depth: copies stepped down and right, darkening with depth. */}
      <g className="hn-layer hn-l1">
        {Array.from({ length: DEPTH }, (_, i) => DEPTH - i).map((d) => (
          <g key={d} transform={`translate(${d * 1.1} ${d * 1.5})`}>
            {text({ className: 'hn-depth', style: { opacity: 1 - d / (DEPTH + 3) } })}
          </g>
        ))}
      </g>

      <g className="hn-layer hn-l2">
        {text({ fill: 'url(#hn-metal)' })}
        {text({ fill: 'url(#hn-brush)' })}
        {/* Code scrolling inside the letters. */}
        <g clipPath="url(#hn-clip)">
          <g className={reduced ? undefined : 'hn-code'}>
            {[...CODE, ...CODE].map((line, i) => (
              <text
                key={i}
                x={-20 + (i % 3) * 14}
                y={18 + i * 22}
                fontSize="15"
                fontFamily="'JetBrains Mono', ui-monospace, Menlo, monospace"
                fontWeight={600}
                className="hn-codeline"
              >
                {line}  {line}
              </text>
            ))}
          </g>
        </g>
        {text({ fill: 'url(#hn-sheen)', className: 'hn-sheen' })}
        {text({ fill: 'none', stroke: 'url(#hn-edge)', strokeWidth: 1.6, className: 'hn-edge' })}
      </g>
    </svg>
  )
}
