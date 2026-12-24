import { memo, type ReactNode } from 'react'

const INK = '#0b0a0d'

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

/** The key, on a nail over the bike. It goes into the ignition when the bike is started. */
export const KeyOnNail = memo(function KeyOnNail() {
  return (
    <svg viewBox="0 0 44 74" className="st-key-art">
      <path d="M22 8C15 18 15 26 21 34M22 8C29 18 28 26 22 34" fill="none" stroke="#c3161c" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="22" cy="7" r="4.5" fill="#b9bfc8" stroke="#0b0a0d" strokeWidth="2" />
      <g className="st-key-blade" strokeLinejoin="round" transform="rotate(21 22 35) translate(-3.3 -5) scale(1.15)">
        <path d="M18 38H26L28 50H24V68L21 72L18 68V64L15 62L18 59V56L15 54L18 51H16Z" fill="#c4cad0" stroke="#0b0a0d" strokeWidth="2" />
        <path d="M14 34C14 30 30 30 30 34L31 48H13Z" fill="#1c1c24" stroke="#0b0a0d" strokeWidth="2" />
        <path d="M17 36L18 44" stroke="#8f9dba" strokeWidth="2" strokeLinecap="round" />
        <path d="M21 52V64" stroke="#878f98" strokeWidth="1.6" />
      </g>
      <circle cx="22" cy="35" r="5" fill="none" stroke="#e8c26a" strokeWidth="2.4" />
    </svg>
  )
})
