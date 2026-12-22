/**
 * Me, from behind, standing at the board: hood up, headphones over it, hands in the hoodie's
 * pocket. Drawn flat with ink lines, cel shadows and one warm rim of light from the bulb above.
 * The body breathes and the head drifts between the poster and the shelves; CSS does the motion
 * (see .hb-fig-* in index.css), so it costs nothing on the main thread.
 */
export function Figure({ turned }: { turned: boolean }) {
  const ink = '#060608'
  const cloth = '#16161c'
  const shade = '#0b0b0f'
  const rim = '#ffc98a'
  return (
    <svg viewBox="0 0 300 560" className="block h-full w-full overflow-visible" aria-hidden>
      {/* Shadow on the floor. */}
      <ellipse cx="150" cy="548" rx="104" ry="10" fill="#000" opacity="0.6" />

      <g className="hb-fig-body">
        {/* Legs and sneakers. */}
        <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
          <path d="M104 352 L 100 520 L 140 522 L 146 360 Z" fill="#1d2230" />
          <path d="M196 352 L 200 520 L 160 522 L 154 360 Z" fill="#1a1f2c" />
          <path d="M118 380 L 116 516" fill="none" stroke="#2a3142" strokeWidth="2" />
          <path d="M182 380 L 184 516" fill="none" stroke="#2a3142" strokeWidth="2" />
          <path d="M92 520 C 92 508 146 508 146 520 L 146 538 L 90 538 Z" fill="#e9e6df" />
          <path d="M154 520 C 154 508 208 508 208 520 L 210 538 L 154 538 Z" fill="#e9e6df" />
          <path d="M90 532 L 146 532 M154 532 L 210 532" fill="none" stroke="#b9b4aa" strokeWidth="2" />
        </g>

        {/* Hoodie body, slightly wider at the shoulders, with a ribbed hem. */}
        <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
          <path d="M70 176 C 82 160 110 150 150 150 C 190 150 218 160 230 176 L 222 344 C 190 356 110 356 78 344 Z" fill={cloth} />
          <path d="M78 344 C 110 356 190 356 222 344 L 220 368 C 190 380 110 380 80 368 Z" fill={shade} />
          <path d="M96 352 L 96 374 M116 356 L 116 378 M136 358 L 136 379 M156 358 L 156 379 M176 357 L 176 378 M196 355 L 196 376" stroke="#22222a" strokeWidth="1.6" />
          {/* Centre back seam and the shadow side. */}
          <path d="M150 168 L 150 352" fill="none" stroke="#24242c" strokeWidth="1.8" />
          <path d="M184 160 C 204 164 222 172 230 176 L 222 344 C 212 348 200 350 188 352 Z" fill={shade} stroke="none" />
          {/* Tonal wordmark across the upper back. */}
          <text x="150" y="222" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontSize="13" letterSpacing="5" fill="#2c2c36" stroke="none">
            BLUORNG
          </text>
        </g>

        {/* Arms hang at the sides and bend forward into the pocket. */}
        <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
          <path d="M72 178 C 56 210 50 262 58 304 C 62 322 74 334 92 336 L 100 318 C 88 312 84 300 84 284 C 84 250 90 214 98 192 Z" fill={cloth} />
          <path d="M228 178 C 244 210 250 262 242 304 C 238 322 226 334 208 336 L 200 318 C 212 312 216 300 216 284 C 216 250 210 214 202 192 Z" fill={shade} />
          <path d="M60 300 C 66 318 78 330 94 334" fill="none" stroke="#25252d" strokeWidth="2" />
        </g>

        {/* Rim light along the shoulders. */}
        <path d="M76 172 C 92 158 118 152 150 152 C 182 152 208 158 224 172" fill="none" stroke={rim} strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        <path d="M70 180 C 60 200 54 230 54 262" fill="none" stroke={rim} strokeWidth="2" strokeLinecap="round" opacity="0.45" />

        {/* Head: the back of the hood, with headphones over it. */}
        <g className={`hb-fig-head ${turned ? 'is-turned' : ''}`}>
          <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
            <path d="M150 34 C 104 34 86 70 86 108 C 86 140 100 164 118 172 C 132 178 168 178 182 172 C 200 164 214 140 214 108 C 214 70 196 34 150 34 Z" fill={cloth} />
            <path d="M178 40 C 202 54 214 80 214 108 C 214 140 200 164 182 172 C 176 174 170 176 164 176 C 186 150 194 104 178 40 Z" fill={shade} stroke="none" />
            <path d="M150 40 C 146 80 146 130 150 174" fill="none" stroke="#25252d" strokeWidth="1.8" />
          </g>
          <path d="M98 70 C 112 46 130 38 150 38 C 172 38 190 48 202 68" fill="none" stroke={rim} strokeWidth="3.2" strokeLinecap="round" />

          {/* My ULT 900s in forest grey: band over the top of the hood, and the cups. */}
          <g stroke={ink} strokeWidth="3.2" strokeLinejoin="round">
            <path d="M88 104 C 84 56 114 26 150 26 C 186 26 216 56 212 104" fill="none" stroke="#4b5851" strokeWidth="10" />
            <path d="M88 104 C 84 56 114 26 150 26 C 186 26 216 56 212 104" fill="none" />
            <path d="M118 30 C 130 26 170 26 182 30" fill="none" stroke={rim} strokeWidth="2.4" />
            <rect x="72" y="92" width="26" height="46" rx="11" fill="#56645c" />
            <rect x="202" y="92" width="26" height="46" rx="11" fill="#414c46" />
            <rect x="74" y="100" width="6" height="30" rx="3" fill="#8b998f" stroke="none" />
            <rect x="220" y="100" width="6" height="30" rx="3" fill="#66746b" stroke="none" />
          </g>
        </g>
      </g>
    </svg>
  )
}
