import { memo, type ReactNode } from 'react'

const INK = '#0b0a0d'

const Wheel = ({ x }: { x: number }) => (
  <g>
    <circle cx={x} cy="206" r="56" fill="#1b1a1f" stroke={INK} strokeWidth="6" />
    <circle cx={x} cy="206" r="38" fill="#2f2d35" stroke={INK} strokeWidth="4" />
    <path
      d={Array.from({ length: 6 }, (_, i) => {
        const a = (i * Math.PI) / 3 + 0.3
        return `M${x + Math.cos(a) * 11} ${206 + Math.sin(a) * 11}L${x + Math.cos(a + 0.16) * 36} ${206 + Math.sin(a + 0.16) * 36}`
      }).join('')}
      stroke="#c9b06a"
      strokeWidth="7"
    />
    <circle cx={x} cy="206" r="21" fill="none" stroke="#a9b6ba" strokeWidth="5" strokeDasharray="7 3" />
    <circle cx={x} cy="206" r="9" fill="#a9b6ba" stroke={INK} strokeWidth="4" />
    <path d={`M${x - 45} 176A54 54 0 0 1 ${x - 8} 153`} stroke="#4a4852" strokeWidth="4" fill="none" strokeLinecap="round" />
  </g>
)

/** The bike from the case notes: red, and it does not have to be asked twice. */
export const Bike = memo(function Bike() {
  return (
    <svg viewBox="0 0 470 268" className="block h-auto w-full overflow-visible" aria-hidden>
      <ellipse cx="232" cy="262" rx="214" ry="8" fill="#000" opacity="0.4" />
      <Wheel x={92} />
      <Wheel x={374} />
      <g stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        {/* Swingarm, chain, exhaust */}
        <path d="M254 186L374 196V214L252 206Z" fill="#8a979b" strokeWidth="5" />
        <path d="M236 214C262 236 300 226 318 206L400 172L410 188L332 226C300 246 250 246 226 226Z" fill="#a9b6ba" strokeWidth="5" />
        <path d="M344 196L402 172L410 187L352 214Z" fill="#6f7c80" strokeWidth="4" />
        {/* Fork and mudguard */}
        <path d="M148 86L90 206" strokeWidth="17" stroke={INK} />
        <path d="M148 86L90 206" strokeWidth="8" stroke="#d3b04f" />
        <path d="M44 168C58 142 98 134 128 152L118 164C98 152 72 156 56 176Z" fill="#c4281d" strokeWidth="5" />
        {/* Engine */}
        <path d="M168 150H262L254 218H188Z" fill="#3a3841" strokeWidth="5" />
        <path d="M184 168H246M186 180H244M188 192H242" stroke="#6b6875" strokeWidth="4" />
        <circle cx="240" cy="204" r="17" fill="#6b6875" strokeWidth="5" />
        {/* Tail, seat, tank */}
        <path d="M284 104L400 66L418 78L402 92L330 134L278 140Z" fill="#c4281d" strokeWidth="5" />
        <path d="M400 66L418 78L402 92L394 80Z" fill="#ff5a48" strokeWidth="4" />
        <path d="M262 98C280 92 300 96 320 90L392 66L384 78L300 110H262Z" fill="#26231f" strokeWidth="5" />
        <path d="M172 88C186 62 226 52 256 68C270 76 274 90 268 106L252 130H176Z" fill="#d6352a" strokeWidth="5" />
        <path d="M190 82C204 68 226 64 244 72" stroke="#ff9385" strokeWidth="5" fill="none" />
        {/* Fairing */}
        <path d="M88 96C92 74 116 58 142 58L176 84L188 130L232 144L212 220L170 206L148 166L116 134Z" fill="#c4281d" strokeWidth="5" />
        <path d="M148 166L170 206L212 220L222 184L180 158Z" fill="#961a11" strokeWidth="4" />
        <path d="M134 116L184 134L176 152L128 130Z" fill="#f6efe0" strokeWidth="4" />
        <path d="M108 66C112 44 132 30 152 32L172 78L142 58Z" fill="#33495c" strokeWidth="5" />
        <path d="M126 50L146 40" stroke="#9fc0d6" strokeWidth="4" />
        {/* Bar and mirror */}
        <path d="M150 62L176 52L188 60" strokeWidth="7" fill="none" />
        <path d="M134 38L124 14" strokeWidth="5" />
        <path d="M108 6L134 4L136 18L112 20Z" fill="#c4281d" strokeWidth="4" />
        {/* Headlight */}
        <path d="M84 100L118 90L112 112L92 116Z" fill="var(--st-eye)" strokeWidth="5" />
        {/* Side stand */}
        <path d="M222 218L206 258" strokeWidth="7" />
      </g>
      <text x="0" y="0" transform="translate(139 128) rotate(20)" fontSize="13" fontWeight="800" fill="#1c1610" style={{ fontFamily: 'var(--slab)' }}>
        250R
      </text>
    </svg>
  )
})

/** The lamp on the corner: an old iron one, gas once. */
export const StreetLamp = memo(function StreetLamp() {
  return (
    <svg viewBox="0 0 90 1010" className="overflow-visible" aria-hidden>
      <circle cx="45" cy="64" r="130" fill="url(#st-halo)" className="st-halo" />
      <defs>
        <radialGradient id="st-halo">
          <stop offset="0" stopColor="#ffc05a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc05a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
        <path d="M37 130H53V900H37Z" fill="#51605a" />
        <path d="M53 130V900" stroke="#36423d" strokeWidth="6" />
        <path d="M28 118H62L55 136H35ZM31 214H59V230H31ZM31 520H59V534H31Z" fill="#5f7069" />
        <path d="M14 176H76" strokeWidth="12" strokeLinecap="round" />
        <path d="M14 176H76" stroke="#5f7069" strokeWidth="5" strokeLinecap="round" />
        <path d="M30 880H60L70 1006H20Z" fill="#43504a" />
        <path d="M24 866H66V884H24ZM12 992H78V1008H12Z" fill="#5f7069" />
        {/* The lantern */}
        <path d="M22 34H68L60 116H30Z" fill="var(--st-lamp)" />
        <path d="M45 34V116M26 74H64" strokeWidth="3.500" />
        <path d="M14 36L45 8L76 36Z" fill="#43504a" />
        <path d="M45 8V-4" strokeWidth="8" strokeLinecap="round" />
      </g>
    </svg>
  )
})

/** The way down: iron railings, eight steps, and the red bulb over the darkroom door. */
export const Steps = memo(function Steps() {
  return (
    <svg viewBox="0 0 300 250" className="block h-auto w-full overflow-visible" aria-hidden>
      <g stroke={INK} strokeWidth="4.500" strokeLinejoin="round">
        <path d="M24 96H276V250H24Z" fill="#100b10" />
        <path d="M24 96H276L252 118H48Z" fill="#6d6a78" />
        <path d="M48 118H252L236 138H64Z" fill="#595663" />
        <path d="M64 138H236L222 156H78Z" fill="#474450" />
        <path d="M78 156H222L210 172H90Z" fill="#35323d" />
        <path d="M90 172H210V250H90Z" fill="#3a0f0d" />
        <path d="M106 186H194V250H106Z" fill="#7c1812" />
        <path d="M118 198H182V226H118Z" fill="#1c0807" />
        <circle cx="182" cy="238" r="4" fill="#d3b04f" strokeWidth="2.500" />
      </g>
      <circle cx="150" cy="178" r="62" fill="url(#st-red)" className="st-red" />
      <defs>
        <radialGradient id="st-red">
          <stop offset="0" stopColor="#ff3d2e" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ff3d2e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M142 170H158V176C158 190 142 190 142 176Z" fill="#ff6a5a" stroke={INK} strokeWidth="3" />
      <text x="150" y="217" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ff8d80" style={{ fontFamily: 'var(--type)' }}>
        darkroom
      </text>
      <g stroke={INK} strokeWidth="13" strokeLinecap="round" fill="none">
        <path d="M14 98V22H92M286 98V22H208" />
      </g>
      <g stroke="#6f7f86" strokeWidth="5.500" strokeLinecap="round" fill="none">
        <path d="M14 98V22H92M286 98V22H208" />
        <path d="M34 98V24M54 98V24M74 98V24M266 98V24M246 98V24M226 98V24" strokeWidth="3.500" />
      </g>
    </svg>
  )
})

/* ── What is on the four posters. Two inks each, the way cheap posters are printed. ── */

const Hack = () => (
  <>
    <path d="M0 0H320V190H0Z" fill="#ffb21f" />
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d="M160 128L144 -140H176Z" transform={`rotate(${i * 30} 160 128)`} fill="#ff9a12" />
    ))}
    <path d="M118 104C104 76 128 60 124 30C146 42 150 58 148 72C158 58 160 34 152 10C186 28 196 58 188 78C196 74 200 66 200 56C216 78 212 96 202 106Z" fill="#c4281d" stroke="#1c1610" strokeWidth="5" strokeLinejoin="round" />
    <path d="M142 106C136 88 152 82 152 64C168 76 176 92 172 106Z" fill="#fff0c2" />
    <path d="M92 104H228V170H92Z" fill="#1c1610" stroke="#1c1610" strokeWidth="6" strokeLinejoin="round" />
    <path d="M102 114H218V162H102Z" fill="#fff0c2" />
    <path d="M122 128L110 138L122 148M146 124L136 152M160 128L172 138L160 148M184 140H206" fill="none" stroke="#c4281d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M70 172H250L264 190H56Z" fill="#1c1610" />
  </>
)

const Congress = () => (
  <>
    <path d="M0 0H320V190H0Z" fill="#0f5b66" />
    <g fill="none" stroke="#f6e7c4" strokeWidth="9" strokeLinecap="round">
      <path d="M126 24C108 44 108 72 126 92M194 24C212 44 212 72 194 92" />
      <path d="M98 4C66 38 66 80 98 112M222 4C254 38 254 80 222 112" opacity="0.7" />
      <path d="M66 -20C22 32 22 88 66 136M254 -20C298 32 298 88 254 136" opacity="0.4" />
    </g>
    <path d="M160 58L122 190M160 58L198 190M146 106H174M138 134H182M130 162H190M146 106L182 134M174 106L138 134M138 134L190 162M182 134L130 162" stroke="#f6e7c4" strokeWidth="6" strokeLinecap="round" />
    <circle cx="160" cy="56" r="15" fill="#f0592a" stroke="#0b2f35" strokeWidth="5" />
    <path d="M0 190V160H40V146H64V166H100V190ZM222 190V152H248V166H276V140H300V190Z" fill="#0b2f35" />
  </>
)

const Innovation = () => (
  <>
    <path d="M0 0H320V190H0Z" fill="#f3e3b6" />
    <path d="M30 190V146H70V190ZM88 190V120H128V190ZM204 190V72H244V190ZM262 190V38H302V190Z" fill="#1f7050" />
    <path d="M20 128L104 92L160 62L228 44L292 12" fill="none" stroke="#c4281d" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M272 2L306 4L294 34Z" fill="#c4281d" />
    <path d="M166 62C196 62 214 84 212 108C210 126 196 134 192 150H140C136 134 122 126 120 108C118 84 136 62 166 62Z" fill="#ffc928" stroke="#123c2b" strokeWidth="6" strokeLinejoin="round" />
    <path d="M150 148L144 112L156 120L166 110L176 120L188 112L182 148" fill="none" stroke="#123c2b" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M142 150H190V176C190 184 142 184 142 176Z" fill="#123c2b" />
    <path d="M144 160H188M146 170H186" stroke="#f3e3b6" strokeWidth="3.500" />
  </>
)

const Cup = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M8 -10C2 -22 16 -28 10 -42M30 -10C24 -22 38 -28 32 -42" fill="none" stroke="#fbe9d2" strokeWidth="5" strokeLinecap="round" />
    <path d="M-4 0H46L36 52H6Z" fill="#b4552f" stroke="#33131f" strokeWidth="5" strokeLinejoin="round" />
    <path d="M-4 0H46L44 10H-2Z" fill="#7a3a1c" stroke="#33131f" strokeWidth="5" strokeLinejoin="round" />
    <path d="M4 24H39" stroke="#33131f" strokeWidth="3" opacity="0.6" />
  </g>
)

const MeetUp = () => (
  <>
    <path d="M0 0H320V190H0Z" fill="#7b2850" />
    <circle cx="160" cy="112" r="92" fill="#a63a5f" />
    <Cup x={52} y={92} s={1.05} />
    <Cup x={214} y={92} s={1.05} />
    <Cup x={132} y={74} s={1.3} />
    <path d="M0 160H320V190H0Z" fill="#33131f" />
  </>
)

const ART: Record<string, ReactNode> = { 審: <Hack />, 代: <Congress />, 参: <Innovation />, 集: <MeetUp /> }

export const PosterArt = memo(function PosterArt({ seal }: { seal: string }) {
  return (
    <svg viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice" className="po-art" aria-hidden>
      {ART[seal]}
    </svg>
  )
})
