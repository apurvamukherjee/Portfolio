import { memo } from 'react'

/**
 * The things on the bench under the board, drawn like the figure: thick ink lines, flat colour, one
 * hard shadow and a warm edge from the bulb. The bulb hangs in the middle, so things on the left are
 * lit from their right side and things on the right from their left.
 */
const INK = '#0b0a0d'

/** A portable tape recorder. The reels, needle and lamp move while it plays (see .is-playing). */
export const RecorderArt = memo(function RecorderArt() {
  const reel = (cx: number) => (
    <g className="hb-reel" style={{ transformOrigin: `${cx}px 60px` }}>
      <circle cx={cx} cy="60" r="21" fill="#3a2016" stroke={INK} strokeWidth="2.4" />
      <circle cx={cx} cy="60" r="10.5" fill="#e9e2d0" stroke={INK} strokeWidth="2.4" />
      <path d={`M${cx} 51V57M${cx - 7.8} 64.5L${cx - 2.6} 61.500M${cx + 7.8} 64.5L${cx + 2.6} 61.5`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx={cx} cy="60" r="2.2" fill={INK} />
    </g>
  )
  return (
    <svg viewBox="0 0 250 156" className="block w-full overflow-visible" aria-hidden>
      <ellipse cx="126" cy="150" rx="122" ry="7" fill="#000" opacity="0.5" />
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M46 22V8Q46 4 52 4H198Q204 4 204 8V22" fill="none" strokeWidth="9" />
        <path d="M46 22V8Q46 4 52 4H198Q204 4 204 8V22" fill="none" stroke="#8d8577" strokeWidth="3.6" />
        <rect x="8" y="18" width="234" height="130" rx="10" fill="#b8a98a" />
        <path d="M8 118H242V138Q242 148 232 148H18Q8 148 8 138Z" fill="#7b2a20" />
        <path d="M8 28Q8 18 18 18H40V148H18Q8 148 8 138Z" fill="#8f8268" stroke="none" />
        <rect x="8" y="18" width="234" height="130" rx="10" fill="none" />
      </g>
      {/* The window with both reels. */}
      <rect x="20" y="30" width="136" height="62" rx="6" fill="#17120f" stroke={INK} strokeWidth="3" />
      <path d="M36 82H140" stroke="#5a3322" strokeWidth="3" />
      {reel(54)}
      {reel(122)}
      <path d="M24 34H92L64 88H24Z" fill="#fff" opacity="0.09" />
      {/* Its label, in my writing. */}
      <rect x="24" y="97" width="128" height="15" rx="2" fill="#f3ecda" stroke={INK} strokeWidth="1.8" />
      <path d="M24 101H152" stroke="#b3261e" strokeWidth="1.6" />
      <text x="88" y="110" textAnchor="middle" fontSize="8.500" fontFamily="'JetBrains Mono', ui-monospace, monospace" fontWeight="700" fill="#2b2724">
        TAPE 25 · NIGHT RAIN
      </text>
      {/* Level meter. */}
      <rect x="166" y="30" width="64" height="38" rx="4" fill="#f6e8c2" stroke={INK} strokeWidth="2.6" />
      <path d="M174 58Q198 34 222 58" fill="none" stroke="#2b2724" strokeWidth="1.6" />
      <path d="M208 47Q216 51 222 58" fill="none" stroke="#c0201a" strokeWidth="3" />
      <path className="hb-needle" d="M198 66L180 48" stroke={INK} strokeWidth="2" strokeLinecap="round" style={{ transformOrigin: '198px 66px' }} />
      <text x="198" y="65" textAnchor="middle" fontSize="7" fontFamily="'JetBrains Mono', ui-monospace, monospace" fill="#2b2724" />
      {/* Speaker holes. */}
      <g fill={INK} opacity="0.8">
        {Array.from({ length: 24 }, (_, i) => (
          <circle key={i} cx={172 + (i % 8) * 7.4} cy={78 + Math.floor(i / 8) * 8} r="2.1" />
        ))}
      </g>
      <circle className="hb-rec-lamp" cx="226" cy="108" r="4" fill="#5a1410" stroke={INK} strokeWidth="1.6" />
      {/* Keys along the front; the play key is the red one. */}
      <g stroke={INK} strokeWidth="2.4">
        {[22, 54, 118, 150, 182].map((x) => (
          <rect key={x} x={x} y="124" width="28" height="15" rx="2.500" fill="#d9cfba" />
        ))}
        <rect className="hb-play-key" x="86" y="124" width="28" height="15" rx="2.5" fill="#e23a2c" />
      </g>
      <path d="M97 128L105 131.500L97 135Z" fill="#fff" />
      <path d="M12 26Q13 21 20 21H230Q237 21 238 27" fill="none" stroke="#ffdca6" strokeWidth="2.400" strokeLinecap="round" opacity="0.75" />
      <path d="M239 34V112" stroke="#ffdca6" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
    </svg>
  )
})

/** The desk clock. Its hands are set to Kolkata by the animation delays the parent works out. */
export const ClockArt = memo(function ClockArt() {
  return (
    <svg viewBox="0 0 100 124" className="block w-full overflow-visible" aria-hidden>
      <ellipse cx="50" cy="119" rx="40" ry="5" fill="#000" opacity="0.5" />
      <g stroke={INK} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M28 104L20 118M72 104L80 118" strokeWidth="7" />
        <path d="M14 34C10 20 24 8 38 16ZM86 34C90 20 76 8 62 16Z" fill="#a03226" />
        <path d="M50 18V9M44 8H56" strokeWidth="5" />
        <circle cx="50" cy="66" r="43" fill="#8c2a20" />
        <circle cx="50" cy="66" r="34" fill="#f7efda" />
      </g>
      <g stroke="#2b2724" strokeLinecap="round">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={i % 3 ? 'M50 36V38.500' : 'M50 36V41'} strokeWidth={i % 3 ? 1.6 : 3} transform={`rotate(${i * 30} 50 66)`} />
        ))}
      </g>
      <text
        x="50"
        y="86"
        textAnchor="middle"
        fontSize="7.400"
        letterSpacing="0.8"
        fontFamily="'JetBrains Mono', ui-monospace, monospace"
        fontWeight="700"
        fill="#7a5a44"
      >
        KOLKATA
      </text>
      <g strokeLinecap="round" fill="none">
        <path className="hb-hand is-hour" d="M50 66V49" stroke={INK} strokeWidth="5" />
        <path className="hb-hand is-minute" d="M50 66V40" stroke={INK} strokeWidth="3.4" />
        <path className="hb-hand is-second" d="M50 73V38" stroke="#d7261e" strokeWidth="1.500" />
      </g>
      <circle cx="50" cy="66" r="3" fill="#d7261e" stroke={INK} strokeWidth="1.400" />
      <path d="M78 38C88 50 90 74 82 90" fill="none" stroke="#ffb27a" strokeWidth="2.600" strokeLinecap="round" opacity="0.8" />
      <path d="M28 50C32 42 38 38 44 36" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
})

/** The rotary phone. The receiver is its own group: it jumps when it rings and lifts when answered. */
export const PhoneArt = memo(function PhoneArt() {
  return (
    <svg viewBox="0 0 180 136" className="block w-full overflow-visible" aria-hidden>
      <ellipse cx="90" cy="130" rx="84" ry="6" fill="#000" opacity="0.5" />
      {/* The cord, coiled off to the side. */}
      <path
        d="M26 112C8 110 2 98 10 90C18 84 26 94 18 100C10 104 2 92 8 82C14 74 24 82 18 88C12 92 6 80 12 70C16 62 26 60 32 52"
        fill="none"
        stroke={INK}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round">
        <path d="M52 48H128L160 116Q162 126 152 126H28Q18 126 20 116Z" fill="#a8241b" />
        <path d="M112 48H128L160 116Q162 126 152 126H128Z" fill="#74140f" stroke="none" />
        <path d="M52 48H128L160 116Q162 126 152 126H28Q18 126 20 116Z" fill="none" />
        <path d="M58 48V36H70V48M110 48V36H122V48" fill="#74140f" />
      </g>
      {/* The dial. */}
      <circle cx="90" cy="86" r="29" fill="#f3ead5" stroke={INK} strokeWidth="3.2" />
      <circle cx="90" cy="86" r="10" fill="#a8241b" stroke={INK} strokeWidth="2.4" />
      <g fill="#1c1512">
        {Array.from({ length: 10 }, (_, i) => {
          const a = ((-60 + i * 30) * Math.PI) / 180
          return <circle key={i} cx={90 + Math.cos(a) * 19.5} cy={86 + Math.sin(a) * 19.5} r="4.1" />
        })}
      </g>
      <text x="90" y="88.500" textAnchor="middle" fontSize="7" fontWeight="700" fontFamily="'JetBrains Mono', ui-monospace, monospace" fill="#f3ead5">
        25
      </text>
      <path d="M56 52L34 104" stroke="#ff9d7c" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      <g className="hb-receiver">
        <path
          d="M22 40C18 24 26 14 44 14C62 14 66 20 90 20C114 20 118 14 136 14C154 14 162 24 158 40C156 46 126 46 124 40C122 34 112 32 90 32C68 32 58 34 56 40C54 46 24 46 22 40Z"
          fill="#c22c20"
          stroke={INK}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <path
          d="M30 26C34 20 42 19 50 20C64 22 70 25 90 25C100 25 108 24 116 22"
          fill="none"
          stroke="#ffc1a0"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>
    </svg>
  )
})

/** The evidence box: riveted steel, four number wheels, a hasp. `open` swings the lid up. */
export const LockboxArt = memo(function LockboxArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 200 156" className={`hb-box-art block w-full overflow-visible ${open ? 'is-open' : ''}`} aria-hidden>
      <defs>
        <linearGradient id="lb-inside" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0c0" />
          <stop offset="1" stopColor="#ff9a3c" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="150" rx="94" ry="6" fill="#000" opacity="0.5" />
      {/* Light out of the box once it opens. */}
      <path className="hb-box-light" d="M18 52L-34 -70H234L182 52Z" fill="url(#lb-inside)" />
      <path d="M14 46H186V60H14Z" fill={open ? '#ffd27a' : '#20262a'} stroke={INK} strokeWidth="3.4" />
      <g className="hb-box-lid">
        <path d="M12 50V32Q12 22 24 22H176Q188 22 188 32V50Z" fill="#5d6b70" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M130 22H176Q188 22 188 32V50H150Z" fill="#445055" />
        <path d="M12 50V32Q12 22 24 22H176Q188 22 188 32V50Z" fill="none" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M76 22V14Q76 10 82 10H118Q124 10 124 14V22" fill="none" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
        <path d="M76 22V14Q76 10 82 10H118Q124 10 124 14V22" fill="none" stroke="#9aa6a8" strokeWidth="2.6" />
        <g fontSize="9.5" letterSpacing="1.6" fontWeight="800" fontFamily="'JetBrains Mono', ui-monospace, monospace" fill="#1d2528" textAnchor="middle">
          <text x="54" y="42">
            EVIDENCE
          </text>
          <text x="147" y="42">
            NO. 25
          </text>
        </g>
        <path d="M18 40V32Q18 27 24 27H112" fill="none" stroke="#cfdadb" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      </g>
      <path d="M12 50H188V138Q188 146 180 146H20Q12 146 12 138Z" fill="#6d7c81" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M150 52H186V138Q186 144 180 144H138Z" fill="#4e5b60" />
      <path d="M17 58V132" stroke="#d3dedf" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
      {/* Scratches, and rivets. */}
      <path d="M30 128L44 122M34 134L58 126M150 66L160 62M128 134L142 130" stroke="#3b464a" strokeWidth="1.6" strokeLinecap="round" />
      <g fill="#a9b5b7" stroke={INK} strokeWidth="1.6">
        {[
          [22, 60],
          [178, 60],
          [22, 136],
          [178, 136],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.6" />
        ))}
      </g>
      {/* The plate with the four wheels. */}
      <rect x="34" y="81" width="132" height="42" rx="5" fill="#b99a55" stroke={INK} strokeWidth="3" />
      <path d="M38 85H160" stroke="#f2dca0" strokeWidth="2" strokeLinecap="round" />
      <g fill="#15181a" stroke={INK} strokeWidth="2.2">
        {[42, 72, 102, 132].map((x) => (
          <rect key={x} x={x} y="88" width="26" height="28" rx="3" />
        ))}
      </g>
      <rect x="89" y="41" width="22" height="16" rx="3" fill="#b99a55" stroke={INK} strokeWidth="2.800" className="hb-box-hasp" />
    </svg>
  )
})

/** A chipped mug; the steam is CSS. */
export const MugArt = memo(function MugArt() {
  return (
    <svg viewBox="0 0 70 74" className="block w-full overflow-visible" aria-hidden>
      <ellipse cx="32" cy="70" rx="28" ry="4" fill="#000" opacity="0.5" />
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <path d="M52 30C66 28 68 52 50 54" fill="none" strokeWidth="8" />
        <path d="M52 30C66 28 68 52 50 54" fill="none" stroke="#e8e0cf" strokeWidth="3" />
        <path d="M8 20H54L50 66Q49 70 44 70H18Q13 70 12 66Z" fill="#e8e0cf" />
        <path d="M8 20H22L25 70H18Q13 70 12 66Z" fill="#b5ab97" stroke="none" />
        <path d="M8 20H54L50 66Q49 70 44 70H18Q13 70 12 66Z" fill="none" />
        <ellipse cx="31" cy="20" rx="23" ry="5" fill="#3b2013" />
      </g>
      <text x="33" y="50" textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="'JetBrains Mono', ui-monospace, monospace" fill="#b3261e">
        {'</>'}
      </text>
      <path d="M49 28L46 60" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
})

/** The little set on the floor that everything on the site is heard through. Off, its dial is dark and its mouth is taped. */
export const RadioArt = memo(function RadioArt({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 160 122" className="block w-full overflow-visible" aria-hidden>
      <ellipse cx="78" cy="116" rx="76" ry="5" fill="#000" opacity="0.5" />
      <path d="M130 30L152 -18" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M130 30L152 -18" stroke="#c4cad0" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="152" cy="-19" r="4" fill="#c4cad0" stroke={INK} strokeWidth="2.2" />
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round">
        <path d="M34 28V18Q34 12 40 12H104Q110 12 110 18V28" fill="none" strokeWidth="8" />
        <path d="M34 28V18Q34 12 40 12H104Q110 12 110 18V28" fill="none" stroke="#8d8577" strokeWidth="3" />
        <rect x="6" y="26" width="146" height="88" rx="13" fill="#4c8576" />
        <path d="M19 26H32V114H19Q6 114 6 101V39Q6 26 19 26Z" fill="#35625a" stroke="none" />
        <path d="M22 33H140" stroke="#8fc0ae" strokeWidth="3" strokeLinecap="round" />
        <rect x="6" y="26" width="146" height="88" rx="13" fill="none" />
        <rect x="16" y="40" width="68" height="64" rx="8" fill="#efe3c6" />
      </g>
      <g fill={INK} opacity="0.85">
        {Array.from({ length: 35 }, (_, i) => (
          <circle key={i} cx={25 + (i % 7) * 8.4} cy={51 + Math.floor(i / 7) * 10.5} r="2.3" />
        ))}
      </g>
      {/* The dial: lit while there is sound, its needle on a station */}
      <rect x="93" y="40" width="50" height="27" rx="4" fill={on ? '#ffcb62' : '#2a231b'} stroke={INK} strokeWidth="3" />
      <path d="M99 60V54M105 60V56M111 60V54M117 60V56M123 60V54M129 60V56M135 60V54" stroke={on ? '#6b3a10' : '#5a4c3a'} strokeWidth="2" strokeLinecap="round" />
      <path className="hb-dial" d="M99 44V63" stroke={on ? '#c3161c' : '#7a3228'} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="105" cy="87" r="10" fill="#efe3c6" stroke={INK} strokeWidth="3" />
      <circle cx="131" cy="87" r="10" fill="#efe3c6" stroke={INK} strokeWidth="3" />
      <path d="M105 87L111 81M131 87L127 80" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      {/* Tape across the mouth */}
      <g className="hb-tape">
        <path d="M4 64L12 61L95 60L98 66L95 71L99 77L92 83L10 84L6 78L9 72Z" fill="#c3161c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M16 66H84" stroke="#ff6a5a" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
        <text x="50" y="79" textAnchor="middle" fontSize="15" fontFamily="var(--hand)" fill="#fff1df">
          shh
        </text>
      </g>
    </svg>
  )
})

/** The purple torch, hung by its strap. Its beam shows what the red marker doesn't. */
export const TorchArt = memo(function TorchArt() {
  return (
    <svg viewBox="0 0 54 150" className="block w-full overflow-visible" aria-hidden>
      <path d="M27 4C14 18 18 34 26 44M27 4C40 18 36 34 28 44" fill="none" stroke="#2a2622" strokeWidth="2.6" />
      <path d="M24 28L6 40" stroke="#2a2622" strokeWidth="1.6" />
      <g transform="rotate(12 2 52)">
        <path d="M-9 42L1 36L11 42V68H-9Z" fill="#f3ecda" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <text x="1" y="60" textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="'JetBrains Mono', ui-monospace, monospace" fill="#5a35c8">
          UV
        </text>
      </g>
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <path d="M18 44H36V100H18Z" fill="#5a49a6" />
        <path d="M18 44H24V100H18Z" fill="#3b2f77" stroke="none" />
        <path d="M18 100H36L46 122V134H8V122Z" fill="#6b58bd" />
        <path d="M18 44H36V100H18Z" fill="none" />
        <path d="M8 134H46V141H8Z" fill="#b79bff" className="hb-uv-glass" />
        <path d="M20 40H34V46H20Z" fill="#1a1530" />
      </g>
      <path d="M18 56H36M18 62H36M18 68H36" stroke={INK} strokeWidth="1.6" />
      <rect x="23" y="76" width="9" height="14" rx="2.500" fill="#b79bff" stroke={INK} strokeWidth="2" />
      <path d="M33 47V97M42 124V131" stroke="#d9ccff" strokeWidth="1.800" strokeLinecap="round" opacity="0.8" />
    </svg>
  )
})
