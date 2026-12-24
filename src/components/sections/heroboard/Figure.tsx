import { useId } from 'react'

/**
 * Me, from behind, standing at the board: hood up, headphones over it, hands in the hoodie's
 * pocket. Drawn flat with ink lines, cel shadows and one warm rim of light from the bulb above.
 * The body breathes and the head drifts between the poster and the shelves; CSS does the motion
 * (see .hb-fig-* in index.css), so it costs nothing on the main thread.
 */
/** The outline of me, for the red lamp's shadow on the board and for clipping its light to my shape. */
const BODY_SHAPES = [
  'M104 352 L 100 520 L 140 522 L 146 360 Z',
  'M196 352 L 200 520 L 160 522 L 154 360 Z',
  'M92 520 C 92 508 146 508 146 520 L 146 538 L 90 538 Z',
  'M154 520 C 154 508 208 508 208 520 L 210 538 L 154 538 Z',
  'M70 176 C 82 160 110 150 150 150 C 190 150 218 160 230 176 L 222 344 C 190 356 110 356 78 344 Z',
  'M78 344 C 110 356 190 356 222 344 L 220 368 C 190 380 110 380 80 368 Z',
  'M72 178 C 56 210 50 262 58 304 C 62 322 74 334 92 336 L 100 318 C 88 312 84 300 84 284 C 84 250 90 214 98 192 Z',
  'M228 178 C 244 210 250 262 242 304 C 238 322 226 334 208 336 L 200 318 C 212 312 216 300 216 284 C 216 250 210 214 202 192 Z',
]
const HOOD = 'M150 34 C 104 34 86 70 86 108 C 86 140 100 164 118 172 C 132 178 168 178 182 172 C 200 164 214 140 214 108 C 214 70 196 34 150 34 Z'

/** Me as one flat shape: what the red lamp throws onto the board behind me. */
export function FigureSilhouette() {
  return (
    <svg viewBox="0 0 300 560" className="block h-full w-full overflow-visible" aria-hidden>
      <g fill="#000">
        {BODY_SHAPES.map((d) => (
          <path key={d} d={d} />
        ))}
        <path d={HOOD} />
        <rect x="72" y="92" width="26" height="46" rx="11" />
        <rect x="202" y="92" width="26" height="46" rx="11" />
        <path d="M88 104 C 84 56 114 26 150 26 C 186 26 216 56 212 104" fill="none" stroke="#000" strokeWidth="12" />
      </g>
    </svg>
  )
}

export function Figure({ turned, caseNo }: { turned: boolean; caseNo?: number }) {
  const id = useId().replace(/:/g, '')
  const ink = '#060608'
  const cloth = '#16161c'
  const shade = '#0b0b0f'
  const rim = '#ffc98a'
  return (
    <svg viewBox="0 0 300 560" className="block h-full w-full overflow-visible" aria-hidden>
      <defs>
        {/* The red lamp hangs up and to my left, in front of the board (see the lights-on intro). */}
        <linearGradient id={`${id}-red`} x1="0" y1="0" x2="1" y2="0.55">
          <stop offset="0" stopColor="#ff3324" stopOpacity="0.62" />
          <stop offset="0.32" stopColor="#d4130f" stopOpacity="0.3" />
          <stop offset="0.62" stopColor="#7a0606" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-far`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0.42" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.62" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff5a44" />
          <stop offset="0.55" stopColor="#ff2a1a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff2a1a" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-pool`}>
          <stop offset="0" stopColor="#ff2b1c" stopOpacity="0.7" />
          <stop offset="0.45" stopColor="#b80c0a" stopOpacity="0.32" />
          <stop offset="1" stopColor="#5a0000" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-body`}>
          {BODY_SHAPES.map((d) => (
            <path key={d} d={d} />
          ))}
        </clipPath>
        <clipPath id={`${id}-head`}>
          <path d={HOOD} />
          <rect x="72" y="92" width="26" height="46" rx="11" />
          <rect x="202" y="92" width="26" height="46" rx="11" />
          <path d="M88 104 C 84 56 114 26 150 26 C 186 26 216 56 212 104 L 206 104 C 210 62 182 32 150 32 C 118 32 90 62 94 104 Z" />
        </clipPath>
      </defs>

      {/* Shadow on the floor. */}
      <ellipse cx="150" cy="548" rx="104" ry="10" fill="#000" opacity="0.6" />
      {/* Under the red lamp: a pool of red on the floor, and my shadow thrown away from it. */}
      <ellipse className="hb-red" cx="206" cy="546" rx="92" ry="8" fill="#000" fillOpacity="0.7" />
      <ellipse className="hb-red hb-red-add" cx="126" cy="547" rx="168" ry="19" fill={`url(#${id}-pool)`} />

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

        {/* Where the cloth creases: elbows, the small of the back, over the hem. */}
        <g fill="none" stroke="#2a2a34" strokeWidth="2" strokeLinecap="round">
          <path d="M104 262C116 270 128 274 142 272M160 300C176 300 190 294 200 284M96 316C112 326 126 330 140 328" />
          <path d="M62 252C70 256 78 256 84 250M61 262C68 268 76 269 83 264M238 250C230 255 222 254 217 248" />
          <path d="M106 178C120 186 136 189 150 189C164 189 180 186 194 178" stroke="#30303b" />
          <path d="M108 402C116 406 126 406 134 402M168 430C174 433 182 433 190 429" stroke="#2f374a" />
        </g>
        {/* The window's cold light down one side, against the bulb's warm one. */}
        <path className="hb-rim" d="M243 214C248 246 248 278 240 306C236 320 226 330 212 333M200 356L203 512" fill="none" stroke="#8ea2c8" strokeWidth="2" strokeLinecap="round" opacity="0.42" />
        {/* Only the purple torch shows this. */}
        {caseNo && (
          <g className="hb-fig-uv" aria-hidden>
            <text x="150" y="300" textAnchor="middle" fontSize="78" fontWeight="900" fontFamily="Poppins, 'Helvetica Neue', Arial, sans-serif" fill="#d8ff6a">
              {caseNo}
            </text>
            <path d="M106 316C126 322 176 310 196 317" fill="none" stroke="#d8ff6a" strokeWidth="5" strokeLinecap="round" />
          </g>
        )}

        {/* Rim light along the shoulders. */}
        <path className="hb-rim" d="M76 172 C 92 158 118 152 150 152 C 182 152 208 158 224 172" fill="none" stroke={rim} strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        <path className="hb-rim" d="M70 180 C 60 200 54 230 54 262" fill="none" stroke={rim} strokeWidth="2" strokeLinecap="round" opacity="0.45" />

        {/* The red lamp on my body: light along the lit edges and folds, the far side in shadow. */}
        <rect className="hb-red" x="0" y="140" width="300" height="420" fill={`url(#${id}-far)`} clipPath={`url(#${id}-body)`} />
        <g className="hb-red hb-red-add" aria-hidden>
          <rect x="0" y="140" width="300" height="420" fill={`url(#${id}-red)`} clipPath={`url(#${id}-body)`} />
          <g fill="none" strokeLinecap="round">
            <path d="M76 172 C 92 158 118 152 150 152 C 182 152 208 158 224 172" stroke={`url(#${id}-rim)`} strokeWidth="3" />
            <path d="M72 179 C 56 210 50 262 58 304 C 62 322 74 334 92 336" stroke="#ff4a36" strokeWidth="3.4" />
            <path d="M71 182 L 78 344" stroke="#ff3a28" strokeWidth="1.8" opacity="0.7" />
            <path d="M66 232 C 63 252 63 274 67 292" stroke="#ff6a52" strokeWidth="1.5" opacity="0.65" />
            <path d="M60 300 C 66 318 78 330 94 334" stroke="#ff4a36" strokeWidth="1.6" opacity="0.8" />
            <path d="M96 196 C 90 222 87 252 87 282" stroke="#ff2a1a" strokeWidth="1.3" opacity="0.45" />
            <path d="M80 368 C 100 376 120 378 140 379" stroke="#ff3a28" strokeWidth="1.6" opacity="0.7" />
            <path d="M104 354 L 100 520" stroke="#ff3a28" strokeWidth="2.4" />
            <path d="M118 382 L 116 512" stroke="#ff5a44" strokeWidth="1.2" opacity="0.5" />
            <path d="M155 362 L 160 520" stroke="#ff2a1a" strokeWidth="1.2" opacity="0.4" />
            <path d="M92 520 C 92 508 146 508 146 520" stroke="#ff5a44" strokeWidth="2.2" />
            <path d="M154 520 C 154 510 178 508 194 511" stroke="#ff3a28" strokeWidth="1.6" opacity="0.6" />
          </g>
        </g>

        {/* Head: the back of the hood, with headphones over it. */}
        <g className={`hb-fig-head ${turned ? 'is-turned' : ''}`}>
          <g className="hb-head-0">
          <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
            <path d="M150 34 C 104 34 86 70 86 108 C 86 140 100 164 118 172 C 132 178 168 178 182 172 C 200 164 214 140 214 108 C 214 70 196 34 150 34 Z" fill={cloth} />
            <path d="M178 40 C 202 54 214 80 214 108 C 214 140 200 164 182 172 C 176 174 170 176 164 176 C 186 150 194 104 178 40 Z" fill={shade} stroke="none" />
            <path d="M150 40 C 146 80 146 130 150 174" fill="none" stroke="#25252d" strokeWidth="1.8" />
          </g>
          <path className="hb-rim" d="M98 70 C 112 46 130 38 150 38 C 172 38 190 48 202 68" fill="none" stroke={rim} strokeWidth="3.2" strokeLinecap="round" />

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

          {/* The red lamp on the hood and headphones. */}
          <rect className="hb-red" x="40" y="0" width="220" height="200" fill={`url(#${id}-far)`} clipPath={`url(#${id}-head)`} />
          <g className="hb-red hb-red-add" aria-hidden>
            <rect x="40" y="0" width="220" height="200" fill={`url(#${id}-red)`} clipPath={`url(#${id}-head)`} />
            <g fill="none" strokeLinecap="round">
              <path d="M150 35 C 106 35 87 70 87 108 C 87 140 100 163 118 171" stroke="#ff4a36" strokeWidth="3.4" />
              <path d="M98 70 C 112 46 130 38 150 38" stroke="#ff6a52" strokeWidth="2.4" />
              <path d="M89 102 C 85 58 114 28 150 27 C 168 27 184 33 196 43" stroke={`url(#${id}-rim)`} strokeWidth="2.6" />
              <path d="M84 93 C 77 94 73 100 73 108 L 73 124" stroke="#ff5a44" strokeWidth="2.4" />
              <path d="M104 120 C 104 142 114 160 128 170" stroke="#ff2a1a" strokeWidth="1.3" opacity="0.5" />
              <path d="M214 112 L 214 120" stroke="#ff2a1a" strokeWidth="1.2" opacity="0.35" />
            </g>
            <rect x="74" y="100" width="6" height="30" rx="3" fill="#ff7a5c" opacity="0.8" />
          </g>
          </g>
          <LookBack ink={ink} cloth={cloth} shade={shade} rim={rim} />
        </g>
      </g>
    </svg>
  )
}

/** An anime eye: an arched top, a flatter lower lid and sharp corners, the outer one lifted. */
function eyePath(w: number, h: number) {
  return `M${-w / 2} ${h * 0.15}C${-w * 0.25} ${-h * 0.9} ${w * 0.2} ${-h} ${w / 2} ${-h * 0.55}C${w * 0.25} ${h * 0.55} ${-w * 0.2} ${h * 0.6} ${-w / 2} ${h * 0.15}Z`
}

/**
 * The look back over my right shoulder, on the third poke. Two drawn positions, a three-quarter
 * back and the look over the shoulder, held like anime cels rather than one drawing turned. The
 * face inside the hood is in shadow, with two flat white eyes. CSS (`.is-look`) decides which
 * drawing shows when; at rest both are hidden.
 */
function LookBack({ ink, cloth, shade, rim }: { ink: string; cloth: string; shade: string; rim: string }) {
  const warm = '#d9a066'
  return (
    <>
      <g className="hb-head-1">
        <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
          <path d="M146 34 C 102 36 86 72 88 110 C 90 142 104 164 122 172 C 138 178 172 176 188 168 C 206 158 216 134 215 106 C 214 70 192 34 146 34 Z" fill={cloth} />
          <path d="M170 38 C 196 48 214 74 215 106 C 216 134 206 158 188 168 C 182 171 176 173 170 174 C 190 146 194 100 170 38 Z" fill={shade} stroke="none" />
          <path d="M144 40 C 138 80 138 130 144 174" fill="none" stroke="#25252d" strokeWidth="1.8" />
          <path d="M201 60 C 218 80 222 116 212 144 C 207 156 199 163 190 167 C 199 140 204 98 201 60 Z" fill="#000" strokeWidth="2.6" />
        </g>
        <path className="hb-rim" d="M96 72 C 110 48 128 40 148 39 C 168 39 184 46 196 60" fill="none" stroke={rim} strokeWidth="3" strokeLinecap="round" />
        <path d="M203 63 C 216 80 220 108 214 134" fill="none" stroke={warm} strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        <g stroke={ink} strokeWidth="3.2" strokeLinejoin="round">
          <path d="M90 106 C 86 58 114 27 148 27 C 182 27 208 54 206 100" fill="none" stroke="#4b5851" strokeWidth="10" />
          <path d="M90 106 C 86 58 114 27 148 27 C 182 27 208 54 206 100" fill="none" />
          <rect x="76" y="94" width="22" height="46" rx="10" fill="#56645c" />
          <rect x="198" y="92" width="15" height="46" rx="7" fill="#414c46" />
          <rect x="78" y="102" width="5" height="30" rx="2.5" fill="#8b998f" stroke="none" />
        </g>
      </g>
      <g className="hb-head-2">
        <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
          <path d="M138 36 C 100 40 84 74 88 112 C 92 146 110 168 134 176 C 154 182 182 176 198 162 C 218 144 228 118 224 90 C 220 60 194 36 138 36 Z" fill={cloth} />
          <path d="M150 40 C 140 80 140 130 150 176" fill="none" stroke="#25252d" strokeWidth="1.8" />
          {/* The face, turned out of the hood and in shadow. */}
          <path d="M186 54 C 210 60 226 84 226 110 C 226 136 214 156 196 166 C 186 170 178 170 172 168 C 166 146 164 112 170 84 C 174 68 178 58 186 54 Z" fill="#000" strokeWidth="2.8" />
          {/* The fringe, falling out from under the hood. */}
          <path d="M172 74 Q 176 82 180 90 Q 182 80 185 71 Q 189 82 193 92 Q 195 80 197 70 Q 202 82 205 93 Q 207 82 208 73 Q 212 82 215 90 L 214 66 C 204 56 190 52 176 58 Z" fill="#0d0d12" strokeWidth="2" />
          <path d="M172 168 C 184 174 196 172 206 164" fill="none" stroke="#25252d" strokeWidth="1.6" />
        </g>
        <path className="hb-rim" d="M100 70 C 112 48 128 40 146 39 C 164 39 178 44 188 52" fill="none" stroke={rim} strokeWidth="3" strokeLinecap="round" />
        {/* A faint warm edge on the face and hair, so the dark face still parts from the dark room. */}
        <g className="hb-look-edge" fill="none" stroke={warm} strokeLinecap="round">
          <path d="M216 70 C 226 86 230 110 224 132" strokeWidth="1.8" opacity="0.75" />
          <path d="M185 72 L 183 63 M197 71 L 197 62 M208 73 L 210 65" strokeWidth="1.3" opacity="0.6" />
        </g>
        <g stroke={ink} strokeWidth="3.2" strokeLinejoin="round">
          <path d="M100 112 C 94 62 120 30 152 30 C 178 30 196 42 206 58" fill="none" stroke="#4b5851" strokeWidth="10" />
          <path d="M100 112 C 94 62 120 30 152 30 C 178 30 196 42 206 58" fill="none" />
          <rect x="92" y="96" width="26" height="48" rx="11" fill="#56645c" />
          <rect x="94" y="104" width="6" height="30" rx="3" fill="#8b998f" stroke="none" />
        </g>
        {/* Two flat white eyes, big enough to read on a phone. They open once he has turned and narrow a little during the stare. */}
        <g className="hb-look-eyes" fill="#f4f2ec">
          <g transform="translate(190 111)">
            <path className="hb-eye" d={eyePath(26, 12)} />
          </g>
          <g transform="translate(215 109)">
            <path className="hb-eye" d={eyePath(17, 10)} />
          </g>
        </g>
      </g>
    </>
  )
}
