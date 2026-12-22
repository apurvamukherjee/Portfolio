import { useEffect, useEffectEvent, useRef } from 'react'

const FULL_MS = 1900
const SHORT_MS = 700

interface PreloaderProps {
  /** A visit later in the same session: just the bulb coming on, then the board. */
  short: boolean
  onComplete: () => void
}

/**
 * "Lights on": a black room, the bulb flickers on with a click, red string draws across to the
 * WANTED poster, APURVA thuds in behind it in dark red, and the view pulls back to the board.
 * All CSS transforms and opacity, under two seconds. A tap, click or key skips it.
 */
export function Preloader({ short, onComplete }: PreloaderProps) {
  const done = useEffectEvent(onComplete)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = window.setTimeout(done, short ? SHORT_MS : FULL_MS)
    const skip = () => done()
    window.addEventListener('keydown', skip)
    root.current?.addEventListener('pointerdown', skip)
    const el = root.current
    // Browsers block sound until the visitor has interacted, so the click only plays if they have.
    if (!short && (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) click(320)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('keydown', skip)
      el?.removeEventListener('pointerdown', skip)
    }
  }, [short])

  return (
    <div
      ref={root}
      role="status"
      aria-label="Loading"
      className={`lo-root fixed inset-0 z-[999] cursor-pointer overflow-hidden bg-black ${short ? 'is-short' : ''}`}
    >
      <svg viewBox="0 0 400 300" overflow="visible" className="lo-scene overflow-visible absolute left-1/2 top-1/2 w-[min(100vw,1100px)]" aria-hidden>
        <defs>
          <radialGradient id="lo-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.55" />
            <stop offset="0.4" stopColor="#ff9a4a" stopOpacity="0.14" />
            <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="lo-red" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c8141b" />
            <stop offset="0.5" stopColor="#8a0a10" />
            <stop offset="1" stopColor="#3d0306" />
          </linearGradient>
        </defs>

        {/* The name thuds in on the wall, behind everything. */}
        <text className="lo-name" x="200" y="196" textAnchor="middle" textLength="360" lengthAdjust="spacingAndGlyphs" fontSize="104" fontWeight="900" fontFamily="Poppins, 'Helvetica Neue', Arial, sans-serif" fill="url(#lo-red)">
          APURVA
        </text>

        {/* The bulb's light on the wall. */}
        <ellipse className="lo-glow" cx="200" cy="74" rx="190" ry="150" fill="url(#lo-glow)" />

        {/* The WANTED poster, pinned to the right of the bulb. */}
        <g className="lo-poster" transform="rotate(-2 268 168)">
          <rect x="230" y="118" width="76" height="102" fill="#efe2c4" />
          <text x="268" y="138" textAnchor="middle" fontSize="15" fontWeight="900" fontFamily="Rockwell, 'Roboto Slab', Georgia, serif" fill="#2e2014" letterSpacing="1">
            WANTED
          </text>
          <rect x="236" y="144" width="64" height="6" fill="#b3261e" />
          <rect x="242" y="156" width="52" height="44" fill="#3a1a14" />
          <path d="M268 166 a10 10 0 1 1 -0.1 0 Z M252 200 C 254 184 282 184 284 200 Z" fill="#160c0a" />
          <rect x="246" y="206" width="44" height="4" fill="#2e2014" opacity="0.6" />
        </g>

        {/* Red string from a pin on the left, sagging across to the poster's pin. */}
        <path className="lo-string" d="M84 150 Q 172 196 268 122" fill="none" stroke="#d7261e" strokeWidth="2.2" strokeLinecap="round" pathLength="1" />
        <g className="lo-pins">
          <circle cx="84" cy="150" r="4.2" fill="#d7261e" />
          <circle cx="268" cy="122" r="4.2" fill="#d7261e" />
        </g>

        {/* The cord and the bulb. */}
        <path d="M200 -600 V 58" stroke="#26262b" strokeWidth="1.6" />
        <rect x="195" y="56" width="10" height="7" rx="1.5" fill="#3a3a40" />
        <path className="lo-bulb" d="M200 62 C 190 62 186 70 186 78 C 186 86 193 90 194 96 H 206 C 207 90 214 86 214 78 C 214 70 210 62 200 62 Z" />
        <path className="lo-filament" d="M196 92 L 198 80 L 200 86 L 202 80 L 204 92" fill="none" strokeWidth="1" />
      </svg>

      <p className="lo-hint absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[11px] uppercase tracking-[0.3em] text-white/35">tap to skip</p>
    </div>
  )
}

/** A short switch click, made on the spot: a burst of noise through a tight band-pass. */
function click(freq: number) {
  try {
    const ctx = new AudioContext()
    const len = Math.floor(ctx.sampleRate * 0.04)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
    const src = ctx.createBufferSource()
    src.buffer = buf
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = freq * 8
    const gain = ctx.createGain()
    gain.gain.value = 0.25
    src.connect(band).connect(gain).connect(ctx.destination)
    src.start(ctx.currentTime + 0.32)
    src.onended = () => void ctx.close()
  } catch {
    // No audio: the click is a nice-to-have.
  }
}
