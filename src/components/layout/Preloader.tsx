import { useEffect, useEffectEvent, useRef } from 'react'

/** The whole first visit, from black to a settled board. */
const FULL_MS = 2000
/** When the bulb has come on for good and the light starts to spread (the board starts its entrance). */
const FULL_LIT_MS = 520
/** A later visit in the same session: the light just spreads from the bulb. */
const SHORT_MS = 750

interface PreloaderProps {
  /** A visit later in the same session: no flicker, the light just spreads out from the bulb. */
  short: boolean
  /** The bulb is on and the board can start coming in under the spreading light. */
  onLit: () => void
  onComplete: () => void
}

/**
 * "Lights on", played on the real board rather than a drawing of one. The page sits under a
 * black sheet with a soft hole centred on the board's own bulb. The hole flickers open twice
 * (with a switch click if sound is allowed), then widens until the light has spread over the
 * whole room. Meanwhile the board pins itself up and draws its red string, APURVA thuds onto
 * the wall and the room pulls back a touch (those three are CSS keyed off `data-intro` on the
 * root). Nothing is swapped at the end: the sheet is already clear, so it just goes.
 * Transforms, opacity and one gradient only. A tap, click or key skips it.
 */
export function Preloader({ short, onLit, onComplete }: PreloaderProps) {
  const lit = useEffectEvent(onLit)
  const done = useEffectEvent(onComplete)
  const sheet = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = document.documentElement
    const el = sheet.current
    if (!el) return

    // Centre the light on the board's bulb, if it is on screen (a reload can land mid-page).
    const bulb = document.querySelector('.hb-bulb')?.getBoundingClientRect()
    const onScreen = bulb && bulb.bottom > 0 && bulb.top < window.innerHeight
    el.style.setProperty('--bx', onScreen ? `${Math.round(bulb.left + bulb.width / 2)}px` : '50%')
    el.style.setProperty('--by', onScreen ? `${Math.round(bulb.top + bulb.height * 0.62)}px` : '35%')

    // Without @property the hole can't animate, so older browsers get a plain fade instead.
    const canGrow = typeof CSS !== 'undefined' && 'registerProperty' in CSS
    el.classList.add(canGrow ? (short ? 'is-short' : 'is-full') : 'is-fade')
    root.dataset.intro = short || !canGrow ? 'short' : 'full'

    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      lit()
      done()
    }
    const timers = [
      window.setTimeout(lit, short ? 0 : FULL_LIT_MS),
      window.setTimeout(finish, short ? SHORT_MS : FULL_MS),
    ]
    // Browsers block sound until the visitor has interacted (a reload after a click), so the
    // switch only clicks then, in time with the first flicker.
    const activated = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive
    if (!short && canGrow && activated) click()

    window.addEventListener('keydown', finish)
    window.addEventListener('pointerdown', finish)
    return () => {
      timers.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('keydown', finish)
      window.removeEventListener('pointerdown', finish)
      delete root.dataset.intro
    }
  }, [short])

  return (
    <div ref={sheet} role="status" aria-label="Loading" className="lo-sheet fixed inset-0 z-[999] cursor-pointer">
      {!short && (
        <p className="lo-hint absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[11px] uppercase tracking-[0.3em] text-white/35">
          tap to skip
        </p>
      )}
    </div>
  )
}

/** A short switch click, made on the spot: a burst of noise through a tight band-pass. */
function click() {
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
    band.frequency.value = 2560
    const gain = ctx.createGain()
    gain.gain.value = 0.25
    src.connect(band).connect(gain).connect(ctx.destination)
    src.start(ctx.currentTime + 0.3)
    src.onended = () => void ctx.close()
  } catch {
    // No audio: the click is a nice-to-have.
  }
}
