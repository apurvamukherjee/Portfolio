/**
 * Stand-in for the 3D figure: shown at once while the 3D loads (then cross-faded away), and
 * kept for browsers without WebGL 2 or when the GPU drops the context. The same opening shot in
 * flat shapes: hood up with encrypted code where the face would be, over-ear headphones, the
 * shut MacBook held against the body in the left hand, and the right hand in the pocket.
 */
const APPLE =
  'M50,31 C43,31 37,26 29,26 C15,26 5,38 5,55 C5,75 17,97 29,97 C37,97 40,93 50,93 C60,93 63,97 71,97 C83,97 91,82 95,72 C84,67 79,59 79,50 C79,41 84,36 90,33 C85,27 78,26 72,26 C63,26 57,31 50,31 Z M50,23 C50,12 58,4 69,2 C69,13 61,22 50,23 Z'

const ROWS = [
  '7F 3A <> E1 9C',
  '{ } 0B 44 /# D2',
  'A9 $% 1F 6E <>',
  '30 C7 ** 8B 2D',
  'E4 // 5A {} 91',
  '0x41 0x50 0x55',
  'BF 7C 2E #$ 66',
]

/**
 * The left hand's fingers as [path, width] strokes, index first: from the knuckles across the lid
 * to the MacBook's far end, each tip bending round the edge.
 */
const FINGERS: [string, number][] = [
  ['M203 309.6 C196 309.3 190 309.6 186.6 310.2 Q184.2 310.8 184.4 313', 5.3],
  ['M203 316 C196 315.8 190 316 186.4 316.6 Q184 317.2 184.2 319.4', 5.6],
  ['M203 322.4 C196 322.2 190.5 322.5 187 323 Q184.6 323.6 184.8 325.8', 5.3],
  ['M203 328.1 C197 328.1 192 328.4 189 328.9 Q186.8 329.4 187 331.2', 4.6],
]
/** The thumb, from the ball of the thumb along the lid toward the far end. */
const THUMB = 'M215 308 C210 305 204.6 302.4 199.4 301'

export function HoodiePoster() {
  return (
    <svg
      viewBox="30 46 340 346"
      className="h-full w-full"
      role="img"
      aria-label="A faceless figure in a black Bluorng hoodie and headphones, holding a shut MacBook in his left hand, his right hand in his pocket"
    >
      <defs>
        <linearGradient id="hp-hoodie" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2c31" />
          <stop offset="1" stopColor="#111114" />
        </linearGradient>
        <linearGradient id="hp-rim" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#ff2a1f" stopOpacity="0.85" />
          <stop offset="0.3" stopColor="#ff2a1f" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hp-alu" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5a5b62" />
          <stop offset="0.5" stopColor="#3c3d43" />
          <stop offset="1" stopColor="#2a2b30" />
        </linearGradient>
        <linearGradient id="hp-band" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a3b41" />
          <stop offset="0.5" stopColor="#8b8c94" />
          <stop offset="1" stopColor="#3a3b41" />
        </linearGradient>
        <radialGradient id="hp-void" cx="0.5" cy="0.55" r="0.6">
          <stop offset="0" stopColor="#1a0000" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <radialGradient id="hp-cup" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#3a3b41" />
          <stop offset="1" stopColor="#141417" />
        </radialGradient>
        <linearGradient id="hp-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="hp-face">
          <ellipse cx="200" cy="128" rx="38" ry="50" />
        </clipPath>
      </defs>

      {/* Body: an athletic build, broad shoulders tapering to a trim waist, and a ribbed hem. */}
      <path d="M170 186 C152 188 126 192 111 204 C102 212 100 224 101 238 C102 270 110 300 114 336 Q115 354 133 358 L267 358 Q285 354 286 336 C290 300 298 270 299 238 C300 224 298 212 289 204 C274 192 248 188 230 186 Z" fill="url(#hp-hoodie)" />
      <path d="M170 186 C152 188 126 192 111 204 C102 212 100 224 101 238 C102 270 110 300 114 336 Q115 354 133 358 L267 358 Q285 354 286 336 C290 300 298 270 299 238 C300 224 298 212 289 204 C274 192 248 188 230 186 Z" fill="url(#hp-rim)" />
      <path d="M168 190 Q137 199 126 226 M232 190 Q263 199 274 226" stroke="#0c0c0e" strokeWidth="2" fill="none" />
      <path d="M174 192 Q144 201 133 226 M226 192 Q256 201 267 226" stroke="#3a3a40" strokeWidth="1" strokeDasharray="3 3" fill="none" />
      {/* BLUORNG wordmark on the left chest. */}
      <text x="236" y="240" textAnchor="middle" fontSize="7.5" fontWeight="800" letterSpacing="1.6" fontFamily="'Helvetica Neue', Arial, sans-serif" fill="#ecebe6">
        BLUORNG
      </text>
      <rect x="116" y="352" width="168" height="20" rx="7" fill="#19191c" />
      {Array.from({ length: 21 }, (_, i) => (
        <line key={i} x1={120 + i * 8} y1="355" x2={120 + i * 8} y2="369" stroke="#0e0e10" strokeWidth="1.5" />
      ))}
      {/* The head, drawn at one size and scaled to sit in proportion on the shoulders. */}
      <g transform="translate(200 204) scale(0.8) translate(-200 -204)">
      {/* Hood: outer shell, rolled edge, the void with code inside. */}
      <path d="M200 52 C258 52 282 98 282 142 C282 178 262 200 232 206 L168 206 C138 200 118 178 118 142 C118 98 142 52 200 52 Z" fill="url(#hp-hoodie)" />
      <path d="M200 52 C258 52 282 98 282 142 C282 178 262 200 232 206" fill="none" stroke="#ff2a1f" strokeOpacity="0.5" strokeWidth="2.5" />
      <ellipse cx="200" cy="128" rx="50" ry="62" fill="none" stroke="#3a3a40" strokeWidth="1" strokeDasharray="3 3" />
      <ellipse cx="200" cy="128" rx="44" ry="56" fill="#19191c" />
      <ellipse cx="200" cy="128" rx="41" ry="53" fill="#101012" />
      <ellipse cx="200" cy="128" rx="38" ry="50" fill="url(#hp-void)" />
      <g clipPath="url(#hp-face)" fontFamily="'JetBrains Mono', ui-monospace, monospace" fontSize="9" fontWeight="700" textAnchor="middle">
        {ROWS.map((row, i) => (
          <text key={i} x="200" y={96 + i * 11} fill={i === 3 ? '#ffe6e6' : '#ff2a2a'} opacity={0.35 + ((i * 37) % 60) / 100} className="hp-code" style={{ animationDelay: `${i * 0.18}s` }}>
            {row}
          </text>
        ))}
      </g>
      {/* Neckband and drawstrings. */}
      <path d="M146 198 Q200 224 254 198 L251 209 Q200 234 149 209 Z" fill="#19191c" />
      <circle cx="186" cy="200" r="3.5" fill="none" stroke="#d4d4dc" strokeWidth="1.5" />
      <circle cx="214" cy="200" r="3.5" fill="none" stroke="#d4d4dc" strokeWidth="1.5" />
      <path d="M186 202 Q184 232 183 262 M214 202 Q216 232 217 262" stroke="#0a0a0c" strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="179.5" y="260" width="7" height="12" rx="2" fill="#d4d4dc" />
      <rect x="213.5" y="260" width="7" height="12" rx="2" fill="#d4d4dc" />

      {/* Headphones: brushed band with a padded underside, sliders, yokes, oval cups. */}
      <path d="M118 132 C114 52 286 52 282 132" fill="none" stroke="url(#hp-band)" strokeWidth="9" strokeLinecap="round" />
      <path d="M128 112 C140 64 260 64 272 112" fill="none" stroke="#0b0b0d" strokeWidth="7" strokeLinecap="round" />
      {[-1, 1].map((s) => {
        const x = 200 + s * 92
        return (
          <g key={s}>
            <line x1={x - s * 6} y1="118" x2={x - s * 2} y2="140" stroke="#cfd0d8" strokeWidth="2" />
            <line x1={x - s * 1} y1="118" x2={x + s * 3} y2="140" stroke="#cfd0d8" strokeWidth="2" />
            <path d={`M${x - 20} 152 Q${x} 128 ${x + 20} 152`} fill="none" stroke="#1d1d22" strokeWidth="4" />
            <ellipse cx={x} cy="166" rx="24" ry="30" fill="url(#hp-cup)" stroke="#0a0a0c" strokeWidth="2" />
            <ellipse cx={x + s * 2} cy="166" rx="17" ry="22" fill="#26272c" />
            <ellipse cx={x + s * 2} cy="166" rx="17" ry="22" fill="none" stroke="#ff2a2a" strokeWidth="1.5" className="hp-ring" />
            <text x={x + s * 2} y="170" textAnchor="middle" fontSize="10" fontWeight="800" fontFamily="'JetBrains Mono', monospace" fill="#ff4a4a">
              {'</>'}
            </text>
          </g>
        )
      })}

      </g>

      {/* Kangaroo pocket: the seam and its mouth, with the right hand tucked inside. */}
      <path d="M150 352 L156 318 Q200 310 244 318 L250 352" fill="none" stroke="#0a0a0c" strokeWidth="2" />
      <path d="M156 318 L150 334" stroke="#050506" strokeWidth="4" strokeLinecap="round" />

      {/* Right arm (on the left of the picture): down by the side, the forearm bending in to the
          pocket and the hand out of sight inside it. */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M96 214 L88 290 L156 326" stroke="#0b0b0d" strokeWidth="38" />
        <path d="M96 214 L88 290 L156 326" stroke="#1d1d21" strokeWidth="34" />
        <path d="M150 312 Q160 326 154 340" stroke="#0a0a0c" strokeWidth="3" />
      </g>

      {/* The shut MacBook, held against the body, the lid and its logo toward us. */}
      <g transform="translate(244 287) rotate(-4)">
        <rect x="-62" y="-42" width="124" height="84" rx="5" fill="url(#hp-alu)" />
        <rect x="-62" y="-42" width="124" height="84" rx="5" fill="url(#hp-shine)" opacity="0.18" className="hp-sheen" />
        <rect x="-62" y="38" width="124" height="5" rx="2" fill="#26272c" />
        <path d={APPLE} transform="translate(-8.5 -9) scale(0.17)" fill="#e9e9ee" />
      </g>

      {/* Left arm (on the right of the picture): the upper arm hangs, the forearm comes across
          under the MacBook, the ribbed cuff gathers at the wrist, and the gloved hand holds the
          MacBook's far end: the back of the hand on the lid, four fingers running to the edge
          and curling round it, the thumb lying on the lid above them, a watch on the wrist. */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M304 214 L313 300 L244 313" stroke="#0b0b0d" strokeWidth="38" />
        <path d="M304 214 L313 300 L244 313" stroke="#1d1d21" strokeWidth="34" />
      </g>
      {/* The cuff's opening, rounding in over the wrist. */}
      <path d="M232 299 C224 302 221 309 221 316.5 C221 324 224 331 232 334" fill="#18181c" stroke="#0b0b0d" strokeWidth="1.5" />
      {/* The fingers' outlines, then the back of the hand over their roots, then the fingers
          themselves, so they run out of the hand and stay apart from each other. */}
      <g fill="none" strokeLinecap="round" stroke="#08080a">
        {FINGERS.map(([d, w]) => (
          <path key={d} d={d} strokeWidth={w + 1.5} />
        ))}
      </g>
      <path
        d="M223 305 C217 304.5 211 304.6 205 305.6 C201.5 306.2 199.6 307.6 199.4 310 L199.6 329.6 C200 331.6 202 332 205 331.6 C210 331 216 330.6 223 330.4 Z"
        fill="#131316"
      />
      <path
        d="M223 305 C217 304.5 211 304.6 205 305.6 C201.5 306.2 199.6 307.6 199.4 310 M199.6 329.6 C200 331.6 202 332 205 331.6 C210 331 216 330.6 223 330.4"
        fill="none"
        stroke="#0b0b0d"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <g fill="none" strokeLinecap="round" stroke="#141417">
        {FINGERS.map(([d, w]) => (
          <path key={d} d={d} strokeWidth={w} />
        ))}
      </g>
      {/* Knuckles and the long bones of the hand, catching the light. */}
      <g fill="none" stroke="#2a2a30" strokeWidth="0.8" strokeLinecap="round">
        <path d="M201 309.4 Q199.8 312.5 200.6 314.6 M201 315.8 Q199.8 318.8 200.6 321 M201.2 322.2 Q200 325.2 200.8 327.4" />
        <path d="M212 309.5 L203 310 M212 316.2 L203.4 316.4 M212 322.6 L203.4 322.6" opacity="0.6" />
      </g>
      {/* The thumb lying on the lid above the fingers. */}
      <path d={THUMB} fill="none" stroke="#08080a" strokeWidth="7.2" strokeLinecap="round" />
      <path d={THUMB} fill="none" stroke="#141417" strokeWidth="5.8" strokeLinecap="round" />
      <path d="M212 305.4 C208 303.2 204 301.6 200.4 300.6" fill="none" stroke="#2a2a30" strokeWidth="0.8" strokeLinecap="round" />
      {/* Watch, flush on the wrist: strap round it, a dark face with a thin red ring. */}
      <path d="M217 304.6 L217 331" stroke="#0a0a0c" strokeWidth="4.4" />
      <rect x="212.6" y="311.6" width="8.8" height="10.6" rx="2.4" fill="#1c1d21" stroke="#0a0a0c" strokeWidth="0.8" />
      <circle cx="217" cy="316.9" r="3.1" fill="#08080a" stroke="#ff2a2a" strokeWidth="0.6" />
      {/* Small BLUORNG running down the sleeve. */}
      <text x="0" y="0" fontSize="5" fontWeight="800" letterSpacing="1.2" fontFamily="'Helvetica Neue', Arial, sans-serif" fill="#ecebe6" opacity="0.85" transform="translate(318 226) rotate(84)">
        BLUORNG
      </text>
    </svg>
  )
}
