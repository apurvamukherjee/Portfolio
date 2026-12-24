import { memo } from 'react'

const INK = '#0b0a0d'

/** The shadow board: every tool hangs in front of its own painted outline. One of them is only an outline. */
export const ShadowBoard = memo(function ShadowBoard() {
  return (
    <svg viewBox="0 0 380 300" className="block h-auto w-full" aria-hidden>
      {/* Painted shapes, a little bigger than the tools. */}
      <g fill="none" stroke="var(--ws-paint)" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
        <path d="M28 44H100V72H76V210H54V72H28Z" />
        <path d="M150 40L132 70L144 118L134 210H156L164 130L172 210H194L184 118L196 70L178 40L172 78H156Z" />
        <path d="M234 38H262V98H254V206H242V98H234Z" />
        <path d="M304 66C304 40 352 40 352 66C352 80 344 86 338 90V170C348 174 352 184 352 194C352 218 304 218 304 194C304 184 308 174 318 170V90C312 86 304 80 304 66Z" />
      </g>
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
        {/* Claw hammer */}
        <path d="M56 74H74V210C74 218 56 218 56 210Z" fill="#c98b4c" />
        <path d="M56 140H74V210C74 218 56 218 56 210Z" fill="#26231f" />
        <path d="M28 46H50L56 42H76L102 58L98 66L80 64L76 74H54L50 70H28Z" fill="#a9b6ba" />
        <path d="M32 50H48" stroke="#eef4f5" strokeWidth="3.500" />
        {/* Pliers */}
        <path d="M160 106C176 140 182 170 180 208C180 216 192 216 193 208C196 170 188 130 172 98Z" fill="#c4281d" />
        <path d="M168 106C152 140 146 170 148 208C148 216 136 216 135 208C132 170 140 130 156 98Z" fill="#d6352a" />
        <path d="M152 100C138 86 138 58 154 42L161 80ZM176 100C190 86 190 58 174 42L167 80Z" fill="#a9b6ba" />
        <circle cx="164" cy="98" r="9" fill="#8a979b" />
        {/* Screwdriver */}
        <path d="M236 40H260V96L254 102H242L236 96Z" fill="#e8a81f" />
        <path d="M242 44V94M249 44V94" stroke="#8d6207" strokeWidth="3" />
        <path d="M244.500 102H251.500V190L254 206H242L244.500 190Z" fill="#a9b6ba" />
      </g>
      {/* The hooks. */}
      <g fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round">
        <path d="M46 84V76M86 84V76M130 118H138M198 118H190M230 74H236M266 74H260" />
      </g>
      {/* What is missing. */}
      <g transform="translate(286 226) rotate(-3)">
        <path d="M0 0H86V56H0Z" fill="#efe4cb" stroke="rgb(0 0 0 / 0.25)" />
        <circle cx="43" cy="2" r="6" fill="#d3201c" stroke={INK} strokeWidth="2" />
        <text x="43" y="27" textAnchor="middle" fontSize="16.500" fill="#231c14" style={{ fontFamily: 'var(--hand)' }}>
          10 mm.
        </text>
        <text x="43" y="45" textAnchor="middle" fontSize="13.500" fill="#231c14" style={{ fontFamily: 'var(--hand)' }}>
          seen it?
        </text>
      </g>
      {/* A shelf of spray cans and a tin of brushes under them. */}
      <path d="M14 278H262V292H14Z" fill="#7b4a2f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <g stroke={INK} strokeWidth="3.600" strokeLinejoin="round">
        {[['#c4281d', 30], ['#2f6f8f', 62], ['#e8a81f', 94]].map(([c, x]) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M8 236V230H16V236Z" fill="#efe4cb" />
            <path d="M3 246C3 238 21 238 21 246V278H3Z" fill={c as string} />
            <path d="M3 254H21V266H3Z" fill="#f5ecd6" />
          </g>
        ))}
        <path d="M150 250L146 224M160 250L164 218M170 250L178 228" strokeWidth="5" stroke="#c98b4c" />
        <path d="M143 226L141 214L149 213L150 225ZM160 220L160 206L169 207L168 220ZM175 230L178 216L186 219L182 232Z" fill="#26231f" />
        <path d="M142 248H182L178 278H146Z" fill="#a9b6ba" />
        <path d="M204 278V258H244V278Z" fill="#4b6a4e" />
        <path d="M200 258H248V250H200Z" fill="#5d8261" />
      </g>
    </svg>
  )
})

/** The red button. */
export const StopButton = memo(function StopButton() {
  return (
    <svg viewBox="0 0 120 104" className="block h-auto w-full overflow-visible" aria-hidden>
      <g stroke={INK} strokeWidth="4.500" strokeLinejoin="round">
        <path d="M8 50H112V98H8Z" fill="#8a979b" />
        <path d="M18 58H102V90H18Z" fill="#ffc928" />
        <path d="M40 58L26 90M60 58L46 90M80 58L66 90M100 60L86 90" stroke={INK} strokeWidth="7" opacity="0.85" />
        <path d="M38 50V36H82V50Z" fill="#3b4447" />
        <g className="ws-cap">
          <path d="M26 30C26 12 94 12 94 30V38C94 44 26 44 26 38Z" fill="#d6261b" />
          <path d="M36 24C44 18 58 17 66 18" stroke="#ff9d92" strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
})
