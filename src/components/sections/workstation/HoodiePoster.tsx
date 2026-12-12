/**
 * Static stand-in for the 3D figure, for browsers without WebGL 2 (or when the GPU drops the
 * context). Same idea in flat shapes: hood up, headphones, the MacBook held out, screen lit.
 */
export function HoodiePoster() {
  return (
    <svg viewBox="0 0 400 420" className="h-full w-full" role="img" aria-label="A figure in a hooded gym hoodie and headphones, holding out an open MacBook">
      <defs>
        <linearGradient id="ws-hoodie" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24242a" />
          <stop offset="1" stopColor="#111114" />
        </linearGradient>
        <linearGradient id="ws-rim" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#ff2a1f" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#ff2a1f" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ws-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a0a0a" />
          <stop offset="1" stopColor="#0b0b12" />
        </linearGradient>
      </defs>
      {/* shoulders and body */}
      <path d="M70 420 C70 330 95 285 150 268 L250 268 C305 285 330 330 330 420 Z" fill="url(#ws-hoodie)" />
      <path d="M70 420 C70 330 95 285 150 268 L250 268 C305 285 330 330 330 420 Z" fill="url(#ws-rim)" />
      {/* hood */}
      <path d="M200 70 C140 70 118 120 120 180 C122 230 140 262 165 278 L235 278 C260 262 278 230 280 180 C282 120 260 70 200 70 Z" fill="url(#ws-hoodie)" />
      <path d="M200 70 C140 70 118 120 120 180 C122 230 140 262 165 278 L235 278 C260 262 278 230 280 180 C282 120 260 70 200 70 Z" fill="url(#ws-rim)" />
      {/* the dark opening, no face */}
      <path d="M200 112 C166 112 152 150 154 190 C156 228 176 250 200 252 C224 250 244 228 246 190 C248 150 234 112 200 112 Z" fill="#000" />
      {/* headphones */}
      <path d="M112 175 C112 92 288 92 288 175" fill="none" stroke="#1d1d22" strokeWidth="10" strokeLinecap="round" />
      <rect x="98" y="160" width="30" height="58" rx="13" fill="#1d1d22" />
      <rect x="272" y="160" width="30" height="58" rx="13" fill="#1d1d22" />
      <rect x="104" y="174" width="3" height="30" rx="1.5" fill="#ff2a2a" />
      <rect x="293" y="174" width="3" height="30" rx="1.5" fill="#ff2a2a" />
      {/* drawstrings */}
      <path d="M188 280 L184 320 M212 280 L216 320" stroke="#d11f1f" strokeWidth="3" strokeLinecap="round" />
      {/* the MacBook, screen out */}
      <rect x="112" y="300" width="176" height="112" rx="7" fill="#3a3b40" />
      <rect x="118" y="306" width="164" height="100" rx="4" fill="url(#ws-screen)" />
      <rect x="185" y="306" width="30" height="6" rx="3" fill="#000" />
      <g fontFamily="ui-monospace, Menlo, monospace" fontSize="8" fill="#e6edf3">
        <text x="126" y="326" fill="#ff7b72">export</text>
        <text x="158" y="326" fill="#d2a8ff">ship</text>
        <text x="126" y="340" fill="#7d8590">  build → test → deploy</text>
        <text x="126" y="354" fill="#5ee07a">● live</text>
      </g>
      <rect x="100" y="410" width="200" height="8" rx="3" fill="#2c2d31" />
      {/* gloved hands */}
      <ellipse cx="108" cy="404" rx="16" ry="11" fill="#0d0d10" />
      <ellipse cx="292" cy="404" rx="16" ry="11" fill="#0d0d10" />
    </svg>
  )
}
