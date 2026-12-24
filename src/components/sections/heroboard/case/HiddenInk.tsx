import { memo } from 'react'
import { BOARD_ITEMS, HB_H, HB_W, HIDDEN_INK, MICROPRINT, QUESTIONS } from '../../../../data/heroBoard'
import { HAND } from '../paper'

/** A fingerprint: broken ridges round an off-centre whorl. */
function Print({ x, y, rot, size = 1 }: { x: number; y: number; rot: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${size})`} fill="none" strokeWidth="1.7" strokeLinecap="round">
      {[4, 8, 12, 16, 20, 24].map((r, i) => (
        <ellipse key={r} rx={r * 0.8} ry={r * 1.15} cy={-i * 0.8} strokeDasharray={`${r * 1.7} ${2 + (i % 3) * 1.6} ${r * 1.1} 3`} strokeDashoffset={i * 5} />
      ))}
      <path d="M-14 24C-6 30 8 30 15 23M-10 31C-4 35 6 35 11 31" />
    </g>
  )
}

/**
 * What the purple torch finds: a fact written on every photo, whose hands have been where, and the
 * four questions that open the evidence box, joined up in order. The dark sheet over the room does
 * the hiding, so this only has to glow.
 */
export const HiddenInk = memo(function HiddenInk() {
  return (
    <svg aria-hidden viewBox={`0 0 ${HB_W} ${HB_H}`} className="hb-ink" fontFamily={HAND}>
      <g stroke="#7fe8ff" opacity="0.9">
        <Print x={250} y={74} rot={-14} />
        <Print x={132} y={470} rot={20} size={1.2} />
        <Print x={1064} y={596} rot={-24} size={1.15} />
        <Print x={1386} y={632} rot={12} />
        <Print x={742} y={430} rot={-8} size={1.3} />
        <Print x={272} y={880} rot={30} />
        <Print x={968} y={920} rot={-10} size={0.9} />
      </g>
      <g fill="#ffe9ff" fontSize="18.500" textAnchor="middle">
        {BOARD_ITEMS.map((i) =>
          i.kind === 'project' ? (
            <text key={i.id} x={i.x + i.w / 2} y={i.y + 60} transform={`rotate(${i.rot - 5} ${i.x + i.w / 2} ${i.y})`}>
              {HIDDEN_INK[i.project]}
            </text>
          ) : null,
        )}
      </g>
      {/* Follow the numbers. */}
      <g fill="none" stroke="#c8ff4d" strokeWidth="4" strokeLinecap="round" strokeDasharray="3 13">
        <path d="M1150 536C980 640 760 640 600 606" />
        <path d="M322 574C230 530 170 450 150 372" />
        <path d="M336 330C520 210 800 180 1000 312" />
        <path d="M1250 356C1420 470 1500 700 1470 960" />
      </g>
      <g fill="none" stroke="#c8ff4d" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round">
        <path d="M614 596L598 606L613 618M141 386L150 370L164 381M984 310L1002 314L997 296M1458 946L1470 963L1482 947" />
      </g>
      {QUESTIONS.map((q) => (
        <g key={q.mark} transform={`translate(${q.x} ${q.y}) rotate(${q.rot})`} fill="#d8ff6a">
          <text fontSize="30" fontWeight="700" stroke="#1c0b3a" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">
            {q.mark}. {q.ask}?
          </text>
          <path
            d={`M0 10C${q.ask.length * 5} 16 ${q.ask.length * 10} 4 ${q.ask.length * 14 + 40} 9`}
            fill="none"
            stroke="#d8ff6a"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ))}
      <g fill="#d8ff6a" fontWeight="700">
        <text x="1296" y="986" fontSize="25" transform="rotate(-3 1296 986)" stroke="#1c0b3a" strokeWidth="5" paintOrder="stroke">
          then the box ↓
        </text>
        <text x="842" y="676" fontSize="25" textAnchor="middle" transform="rotate(-2 842 676)" stroke="#1c0b3a" strokeWidth="5" paintOrder="stroke">
          he&apos;s right in front of you ↓
        </text>
      </g>
    </svg>
  )
})

/** Notes too small to read without the magnifying glass. */
export const Microprint = memo(function Microprint() {
  return (
    <svg aria-hidden viewBox={`0 0 ${HB_W} ${HB_H}`} className="pointer-events-none absolute inset-0 z-[36] h-full w-full" fontFamily={HAND}>
      <g fill="#2a1712" fontSize="7.4" fontWeight="600" fillOpacity={0.72}>
        {MICROPRINT.map((m) => (
          <text key={m.text} x={m.x} y={m.y} transform={m.rot ? `rotate(${m.rot} ${m.x} ${m.y})` : undefined}>
            {m.text}
          </text>
        ))}
      </g>
    </svg>
  )
})
