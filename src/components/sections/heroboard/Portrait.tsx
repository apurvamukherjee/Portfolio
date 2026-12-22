import { useId } from 'react'

/**
 * Me, as the poster shows me: the hood up, headphones on, and code where a face would be, inked
 * in two reds with a halftone screen over the shadows. Same character as the figure in front of
 * the board, seen from the front.
 */
export function Portrait() {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 300 300" className="block h-full w-full" aria-hidden>
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="38%" r="75%">
          <stop offset="0" stopColor="#b3201a" />
          <stop offset="0.65" stopColor="#6e0f0c" />
          <stop offset="1" stopColor="#3a0806" />
        </radialGradient>
        <pattern id={`${id}-dots`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="3" cy="3" r="1.4" fill="#1a0403" />
        </pattern>
        <linearGradient id={`${id}-hood`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#3b0c0a" />
          <stop offset="1" stopColor="#120404" />
        </linearGradient>
        <clipPath id={`${id}-void`}>
          <path d="M150 74 C 118 74 104 102 104 132 C 104 164 124 186 150 186 C 176 186 196 164 196 132 C 196 102 182 74 150 74 Z" />
        </clipPath>
      </defs>

      <rect width="300" height="300" fill={`url(#${id}-bg)`} />
      {/* Halftone over the lower half, where the light falls off. */}
      <rect y="150" width="300" height="150" fill={`url(#${id}-dots)`} opacity="0.55" />

      <g stroke="#120303" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        {/* Shoulders and chest of the hoodie. */}
        <path d="M20 300 C 30 236 70 214 112 204 L 188 204 C 230 214 270 236 280 300 Z" fill={`url(#${id}-hood)`} />
        <path d="M112 204 C 124 226 176 226 188 204" fill="none" />
        {/* Drawcords, knotted. */}
        <path d="M134 214 C 132 238 130 252 133 270" fill="none" stroke="#e9d9c4" strokeWidth="3" />
        <path d="M166 214 C 168 238 170 252 167 270" fill="none" stroke="#e9d9c4" strokeWidth="3" />
        <circle cx="133" cy="273" r="4" fill="#e9d9c4" />
        <circle cx="167" cy="273" r="4" fill="#e9d9c4" />

        {/* The hood. */}
        <path
          d="M150 40 C 96 40 70 86 70 140 C 70 182 88 210 112 216 C 126 206 136 196 150 196 C 164 196 174 206 188 216 C 212 210 230 182 230 140 C 230 86 204 40 150 40 Z"
          fill={`url(#${id}-hood)`}
        />
        {/* Light from the bulb above catches the top of the hood. */}
        <path d="M96 78 C 112 56 132 48 150 48 C 172 48 190 58 204 78" fill="none" stroke="#ff8a6a" strokeWidth="3" opacity="0.8" />

        {/* The opening of the hood, a dark void. */}
        <path d="M150 74 C 118 74 104 102 104 132 C 104 164 124 186 150 186 C 176 186 196 164 196 132 C 196 102 182 74 150 74 Z" fill="#050101" />
      </g>

      {/* Code where the face would be. */}
      <g clipPath={`url(#${id}-void)`} fill="#ff3b2f" fontFamily="ui-monospace, Menlo, monospace" fontSize="9" opacity="0.9">
        <text x="108" y="98">{'const me = {'}</text>
        <text x="114" y="112">{'role: "eng",'}</text>
        <text x="114" y="126">{'base: "CCU",'}</text>
        <text x="114" y="140">{'ships: true,'}</text>
        <text x="108" y="154">{'}'}</text>
        <text x="112" y="170" opacity="0.6">{'// the origin'}</text>
      </g>

      {/* Headphones over the hood. */}
      <g stroke="#120303" strokeWidth="3.2" strokeLinejoin="round">
        <path d="M74 132 C 70 74 108 34 150 34 C 192 34 230 74 226 132" fill="none" stroke="#1a1a1e" strokeWidth="11" />
        <path d="M74 132 C 70 74 108 34 150 34 C 192 34 230 74 226 132" fill="none" />
        <rect x="56" y="114" width="30" height="50" rx="12" fill="#1b1b20" />
        <rect x="214" y="114" width="30" height="50" rx="12" fill="#1b1b20" />
        <rect x="60" y="124" width="8" height="30" rx="4" fill="#e3261c" stroke="none" />
        <rect x="232" y="124" width="8" height="30" rx="4" fill="#e3261c" stroke="none" />
      </g>
    </svg>
  )
}
