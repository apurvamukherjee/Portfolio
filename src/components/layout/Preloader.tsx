import { useEffect, useEffectEvent, useRef } from 'react'
import { INTRO_K } from '../../lib/introSpeed'

/** The whole first visit: the lights-on run (2.6 s), then the red spotlight on me. */
const FULL_MS = 4400
/** The bulb comes on for good: the light starts to spread and the board starts pinning up. */
const FULL_LIT_MS = 1144
/** A later visit in the same session: the light just spreads from the bulb. */
const SHORT_MS = 750
/** The three switch clicks, in time with the flicker's three "on"s (see lo-light in index.css). */
const CLICKS_MS = [468, 676, 1144]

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
 * up, act two: the room dims except for me, a red spotlight rises slowly on me villain style,
 * "suspect identified" types out over my head and I glance over my shoulder, before the red
 * fades and the room comes back. Nothing is swapped at the end. Its stages live in index.css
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
    // The red spotlight after the board is up sits on me, sized to my figure.
    const me = document.querySelector('.hb-figure')?.getBoundingClientRect()
    if (me && me.width > 0) {
      el.style.setProperty('--fx', `${Math.round(me.left + me.width / 2)}px`)
      el.style.setProperty('--fy', `${Math.round(me.top + me.height * 0.5)}px`)
      el.style.setProperty('--frx', `${Math.round(me.width * 0.85)}px`)
      el.style.setProperty('--fry', `${Math.round(me.height * 0.62)}px`)
    }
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
    if (full && activated) {
      try {
        audio = new AudioContext()
        CLICKS_MS.forEach((ms, i) => click(audio!, (ms * INTRO_K) / 1000, i === 1 ? 0.32 : 0.22))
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
      {/* Act two, once the board is up: the room dims, a red spotlight finds me, a tag types out. */}
      {!short && (
        <>
          <span aria-hidden className="lo-dim" />
          <span aria-hidden className="lo-red" />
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
