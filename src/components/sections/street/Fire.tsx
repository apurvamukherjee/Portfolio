import { memo } from 'react'

const INK = '#0b0a0d'

/* Drawn like three cels of a comic: it bursts, it reaches, it breaks up. The mouth of the pipe is at
   0 0 and the flame leaves to the left. Each cel is three shapes, one inside the other. */
const CELS = [
  [
    'M8 -20C-14 -46 -36 -60 -66 -68C-58 -50 -64 -40 -78 -36C-98 -36 -114 -32 -134 -17C-114 -11 -106 -2 -108 8C-120 18 -122 32 -120 46C-94 33 -78 35 -64 42C-44 52 -22 48 8 20Z',
    'M6 -13C-16 -30 -34 -38 -52 -42C-48 -30 -54 -24 -66 -22C-80 -20 -92 -16 -102 -10C-88 -4 -82 2 -84 8C-90 16 -92 22 -92 28C-74 20 -62 22 -50 27C-34 33 -16 30 6 14Z',
    'M4 -8C-14 -18 -30 -20 -48 -16C-60 -12 -66 -8 -70 -3C-62 2 -58 6 -54 12C-36 18 -14 18 4 9Z',
  ],
  [
    'M8 -20C-40 -54 -88 -60 -130 -47C-120 -64 -130 -82 -148 -95C-184 -84 -216 -68 -238 -41C-264 -52 -296 -52 -332 -35C-304 -25 -288 -12 -280 2C-300 8 -316 21 -326 40C-290 37 -262 31 -240 35C-218 54 -188 64 -150 64C-166 52 -170 43 -166 33C-120 46 -60 42 8 20Z',
    'M6 -13C-40 -35 -90 -37 -132 -26C-152 -34 -160 -44 -164 -56C-184 -50 -204 -38 -216 -22C-236 -22 -256 -18 -276 -12C-252 -4 -236 4 -226 14C-206 16 -192 22 -176 32C-168 30 -160 26 -150 19C-100 28 -50 25 6 14Z',
    'M4 -8C-40 -20 -92 -20 -142 -10C-168 -10 -188 -6 -204 0C-182 6 -160 10 -132 10C-92 15 -40 13 4 9Z',
  ],
  [
    'M4 -10C-26 -22 -50 -18 -74 -4C-50 5 -24 13 4 11ZM-128 -38C-152 -66 -208 -70 -262 -42C-240 -38 -228 -28 -222 -12C-204 -22 -160 -14 -128 -38ZM-196 24C-232 10 -278 14 -322 42C-292 40 -272 44 -258 58C-240 38 -216 38 -196 24ZM-318 -22C-336 -34 -356 -32 -378 -17C-358 -15 -338 -9 -318 -22Z',
    'M-150 -40C-172 -52 -202 -54 -230 -44C-216 -38 -210 -32 -208 -24C-192 -28 -168 -30 -150 -40ZM-218 26C-242 20 -266 24 -290 36C-274 36 -262 40 -254 46C-244 36 -232 32 -218 26Z',
    'M0 -5C-20 -11 -36 -10 -54 -3C-36 3 -20 6 0 5Z',
  ],
]
const HEAT = ['#e2351b', '#ff9320', '#fff0b0']

/** What a pop throws out, and where its light lands: the tyre, the tail, the can and the wet road. */
export const Fire = memo(function Fire() {
  return (
    <svg viewBox="-22 -14 1760 1020" className="st-fire" aria-hidden>
      <g data-lit fill="none" stroke="#ff9a3c" strokeLinecap="round">
        <g strokeWidth="8">
          <path d="M8 640Q24 556 88 500M22 800Q48 890 128 946M178 520Q220 508 262 512M196 562L214 548L262 540" />
          <path d="M20 470L64 372M118 324L176 306" />
        </g>
        <g strokeWidth="10" opacity="0.8">
          <path d="M-60 1034H190M-20 1056H150M10 1078H128M36 1100H104" />
        </g>
      </g>
      <g transform="translate(158 632) rotate(17)">
        <g data-flame>
          {CELS.map((cel, i) => (
            <g key={i} data-cel strokeLinejoin="round">
              {cel.map((d, k) => (
                <path key={k} d={d} fill={HEAT[k]} stroke={k ? undefined : INK} strokeWidth="9" paintOrder="stroke" />
              ))}
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
})

/* A puff is a handful of circles: once in ink, once in shade, once in light. */
const PUFFS = [
  [[0, 6, 30], [-26, 12, 20], [24, 14, 20], [-12, -16, 22], [14, -12, 20], [2, 24, 22]],
  [[-4, 0, 28], [22, 6, 22], [-26, 14, 18], [-20, -14, 18], [10, -20, 20], [12, 22, 18]],
  [[4, 4, 32], [-24, -4, 20], [-14, 20, 20], [26, -8, 16], [6, -22, 18], [24, 18, 16]],
]
const CURLS = ['M-18 8C-14 -6 4 -6 6 6C8 16 -6 18 -6 9', 'M20 -2C10 -14 -8 -8 -6 4C-4 14 10 12 8 3', 'M-10 -10C2 -18 18 -8 12 4C8 12 -4 10 -2 1']

export const Puff = memo(function Puff({ kind }: { kind: number }) {
  const blobs = PUFFS[kind % PUFFS.length]
  return (
    <svg viewBox="-60 -56 120 116" className="block h-full w-full" aria-hidden>
      {blobs.map(([x, y, r]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={r + 2.5} fill="#1c1622" />
      ))}
      {blobs.map(([x, y, r]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#8b8398" />
      ))}
      {blobs.map(([x, y, r]) => (
        <circle key={`${x}${y}`} cx={x - 2} cy={y - 5} r={r * 0.8} fill="#bab3c4" />
      ))}
      <path d={CURLS[kind % CURLS.length]} fill="none" stroke="#6b6378" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
})
