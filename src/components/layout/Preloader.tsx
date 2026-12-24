import { useEffect, useEffectEvent, useRef } from 'react'
import type React from 'react'
import { INTRO_K } from '../../lib/introSpeed'
import { isMuted } from '../../lib/sound'

/** The whole first visit: the lights-on run (2.6 s), then the red lamp on me. */
const FULL_MS = 5400
/** The bulb comes on for good: the light starts to spread and the board starts pinning up. */
const FULL_LIT_MS = 1144
/** A later visit in the same session: the light just spreads from the bulb. */
const SHORT_MS = 750
/** The three switch clicks, in time with the flicker's three "on"s (see lo-light in index.css),
 *  then the red lamp's two catches (see lo-redon). */
const CLICKS_MS = [468, 676, 1144, 3150, 3290]
/** Dust in the red beam: [across, along, size, delay], all as fractions. Fixed, so every visit matches. */
const MOTES = [
  [-0.3, 0.22, 0.7, 0.1], [0.18, 0.3, 1, 0.55], [-0.08, 0.38, 0.6, 0.3], [0.32, 0.44, 0.9, 0.8],
  [-0.42, 0.5, 0.8, 0.2], [0.05, 0.55, 1.2, 0.65], [-0.22, 0.62, 0.7, 0.45], [0.4, 0.66, 0.6, 0.05],
  [0.14, 0.72, 0.9, 0.9], [-0.36, 0.78, 1, 0.35], [-0.04, 0.84, 0.7, 0.7], [0.26, 0.9, 0.8, 0.15],
]

interface PreloaderProps {
  /** A visit later in the same session: no flicker, the light just spreads out from the bulb. */
  short: boolean
  /** The bulb is on and the board can start coming in under the spreading light. */
  onLit: () => void
  onComplete: () => void
}

/**
 * "Lights on", played on the real board. The page sits under a black sheet with a soft hole
 * centred on the board's own bulb. In the dark the case file number types itself out and the
 * filament glows faintly. Then the bulb sputters: on, off, a pop that flashes the whole room,
 * off, a weak stutter, off, then on for good with a bloom of light. The light spreads over the
 * room while the cards pin up nearest the bulb first, the string draws outwards, APURVA thuds
 * onto the wall (the room shakes a little) and the view pulls back. Then, once the board is
 * up, act two: the room dims round me, a red lamp lowers in on its cord to my left, sputters on
 * and slowly fills a hazy beam that lights my hood, headphones and sleeves from its side, pools on
 * the floor and throws my shadow up the board. "suspect identified" types out over my head and I
 * glance over my shoulder, before the lamp goes dark, rises away and the room comes back. Nothing is swapped at the end. Its stages live in index.css
 * (lo-*), keyed off `data-intro`.
 */
export function Preloader({ short, onLit, onComplete }: PreloaderProps) {
  const lit = useEffectEvent(onLit)
  const done = useEffectEvent(onComplete)
  const wrap = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = document.documentElement
    const el = wrap.current
    const dark = sheet.current
    if (!el || !dark) return

    // Centre the light on the board's bulb, if it is on screen (a reload can land mid-page).
    const bulb = document.querySelector('.hb-bulb')?.getBoundingClientRect()
    const onScreen = bulb && bulb.bottom > 0 && bulb.top < window.innerHeight
    el.style.setProperty('--bx', onScreen ? `${Math.round(bulb.left + bulb.width / 2)}px` : '50%')
    el.style.setProperty('--by', onScreen ? `${Math.round(bulb.top + bulb.height * 0.62)}px` : '35%')
    // Act two lights me with a red lamp that hangs up and to my left, in front of the board.
    // Everything is placed from my figure: the lamp, its beam, the dim round me, the tag.
    const me = document.querySelector('.hb-figure')?.getBoundingClientRect()
    if (me && me.width > 0) {
      const h = me.height
      const cx = me.left + me.width / 2
      const px = cx - h * 0.5
      const py = Math.max(me.top - h * 0.1, h * 0.28)
      const sh = h * 0.13
      const tx = cx + h * 0.02
      const ty = me.top + h * 0.42
      const t = Math.atan2(tx - px, ty - py)
      const mx = px + Math.sin(t) * sh
      const my = py + Math.cos(t) * sh
      const reach = Math.hypot(cx + h * 0.05 - mx, me.top + h - my) * 1.12
      const set = (k: string, v: number, unit = 'px') => el.style.setProperty(k, `${Math.round(v * 10) / 10}${unit}`)
      set('--fx', cx)
      set('--fy', me.top + h * 0.5)
      set('--frx', me.width * 0.95)
      set('--fry', h * 0.66)
      set('--ftop', me.top)
      set('--fh', h)
      set('--px', px)
      set('--py', py)
      set('--sh', sh)
      set('--mx', mx)
      set('--my', my)
      set('--lt', (-t * 180) / Math.PI, 'deg')
      set('--la', 180 - (t * 180) / Math.PI, 'deg')
      set('--reach', reach)
    }
    // A weaker device (the board marks itself) gets the beam and lamp without the dust.
    if (document.querySelector('.hb-section.is-lite')) el.classList.add('is-lite')
    root.style.setProperty('--lo-k', String(INTRO_K))

    // Without @property the hole can't animate, so older browsers get a plain fade instead.
    const canGrow = typeof CSS !== 'undefined' && 'registerProperty' in CSS
    const full = !short && canGrow
    dark.classList.add(canGrow ? (short ? 'is-short' : 'is-full') : 'is-fade')
    root.dataset.intro = full ? 'full' : 'short'

    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      lit()
      done()
    }
    const timers = [
      window.setTimeout(lit, full ? FULL_LIT_MS * INTRO_K : 0),
      window.setTimeout(finish, (full ? FULL_MS : SHORT_MS) * INTRO_K),
    ]
    // Browsers block sound until the visitor has interacted (a reload after a click), so the
    // switch only clicks then.
    const activated = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive
    let audio: AudioContext | undefined
    if (full && activated && !isMuted()) {
      try {
        audio = new AudioContext()
        CLICKS_MS.forEach((ms, i) => click(audio!, (ms * INTRO_K) / 1000, i === 1 ? 0.32 : i > 2 ? 0.14 : 0.22))
      } catch {
        // No audio: the clicks are a nice-to-have.
      }
    }

    window.addEventListener('keydown', finish)
    window.addEventListener('pointerdown', finish)
    return () => {
      timers.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('keydown', finish)
      window.removeEventListener('pointerdown', finish)
      delete root.dataset.intro
      root.style.removeProperty('--lo-k')
      void audio?.close()
    }
  }, [short])

  return (
    <div ref={wrap} role="status" aria-label="Loading" className="fixed inset-0 z-[999] cursor-pointer overflow-hidden">
      <div ref={sheet} className="lo-sheet absolute inset-0">
      {!short && (
        <>
          {/* The filament's glow and the bloom when the bulb catches; it rides above the room. */}
          <span aria-hidden className="lo-bloom" />
          <p aria-hidden className="lo-caption absolute bottom-14 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.28em] text-[#d9b98a]/70">
            <span className="lo-type">case file #0001 · apurva mukherjee</span>
          </p>
          <p className="lo-hint absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.3em] text-white/30">
            tap to skip
          </p>
        </>
      )}
      </div>
      {/* Act two, once the board is up: the room dims, a red lamp lowers in on its cord to my left,
          sputters on and slowly finds me, dust turning in its beam. A tag types out over my head. */}
      {!short && (
        <>
          <span aria-hidden className="lo-dim" />
          <span aria-hidden className="lo-spill" />
          <span aria-hidden className="lo-beam" />
          <span aria-hidden className="lo-dust">
            {MOTES.map(([x, y, size, delay], i) => (
              <i key={i} style={{ '--mx0': x, '--my0': y, '--ms': size, '--md': delay } as React.CSSProperties} />
            ))}
          </span>
          <span aria-hidden className="lo-lamp">
            <span className="lo-cord" />
            <svg className="lo-shade" viewBox="0 0 100 70" aria-hidden>
              <defs>
                <linearGradient id="lo-metal" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#3a3634" />
                  <stop offset="0.35" stopColor="#1d1b1b" />
                  <stop offset="1" stopColor="#0b0b0c" />
                </linearGradient>
                <radialGradient id="lo-glow" cx="0.5" cy="0.15" r="0.75">
                  <stop offset="0" stopColor="#ffd2c2" />
                  <stop offset="0.25" stopColor="#ff4a30" />
                  <stop offset="1" stopColor="#7a0000" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect x="44" y="0" width="12" height="9" rx="2" fill="#141313" stroke="#060608" strokeWidth="1.5" />
              <path d="M40 8 L 60 8 L 64 16 C 80 22 92 40 96 62 L 4 62 C 8 40 20 22 36 16 Z" fill="url(#lo-metal)" stroke="#060608" strokeWidth="2" strokeLinejoin="round" />
              <path d="M36 17 C 22 24 12 40 8 58" fill="none" stroke="#6b605a" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
              <ellipse cx="50" cy="62" rx="46" ry="6" fill="#050505" stroke="#060608" strokeWidth="1.5" />
              <ellipse className="lo-bulb-red" cx="50" cy="61" rx="40" ry="5.5" fill="url(#lo-glow)" />
            </svg>
          </span>
          <p aria-hidden className="lo-suspect whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.32em] text-[#ff4436]">
            <span className="lo-type">suspect identified</span>
          </p>
        </>
      )}
    </div>
  )
}

/** A short switch click, made on the spot: a burst of noise through a tight band-pass. */
function click(ctx: AudioContext, at: number, level: number) {
  const len = Math.floor(ctx.sampleRate * 0.035)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  const src = ctx.createBufferSource()
  src.buffer = buf
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 2400 + Math.random() * 500
  const gain = ctx.createGain()
  gain.gain.value = level
  src.connect(band).connect(gain).connect(ctx.destination)
  src.start(ctx.currentTime + at)
}
