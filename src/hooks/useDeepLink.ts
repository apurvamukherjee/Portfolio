import { useEffect } from 'react'

/**
 * The section a link points at, such as apurva.space/#projects, when it is not the top of the page.
 * Read once at start-up: the browser tries to scroll to the address before React has drawn the
 * section, so on its own it lands at the top.
 */
export const DEEP_LINK: string = (() => {
  try {
    const id = decodeURIComponent(location.hash.slice(1))
    return id && id !== 'home' && id !== 'main' ? id : ''
  } catch {
    return ''
  }
})()

/**
 * Scrolls to the linked section once it exists, then lines it up again while images and fonts
 * above it finish loading and shift it down. Stops as soon as the visitor scrolls on their own.
 */
export function useDeepLink() {
  useEffect(() => {
    if (!DEEP_LINK) return
    let stopped = false
    const stop = () => {
      stopped = true
    }
    const align = () => {
      if (stopped) return
      document.getElementById(DEEP_LINK)?.scrollIntoView({ behavior: 'instant', block: 'start' })
    }
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    events.forEach((e) => addEventListener(e, stop, { passive: true, once: true }))
    const frame = requestAnimationFrame(align)
    const timers = [250, 800, 1600].map((ms) => setTimeout(align, ms))
    document.fonts?.ready.then(align, () => {})
    addEventListener('load', align, { once: true })
    const end = setTimeout(stop, 4000)
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      timers.forEach(clearTimeout)
      clearTimeout(end)
      removeEventListener('load', align)
      events.forEach((e) => removeEventListener(e, stop))
    }
  }, [])
}
