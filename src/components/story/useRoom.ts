import { useEffect, useRef, type RefObject } from 'react'

/** After the last resize, before the rooms are measured again. */
const SETTLE_MS = 250

/**
 * Marks a room as `data-seen` the first time a visitor reaches it, which switches its lamps on, and
 * as `data-on` while any of it is on screen, which is the only time anything in it may keep moving.
 * Written straight to the element: a scroll past eight rooms costs no React render.
 *
 * It also measures the room and marks it `data-measured`, which lets the browser skip drawing it
 * while it is far away. The real height is what keeps links to a section exact.
 */
export function useRoom<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const near = new IntersectionObserver(([entry]) => el.toggleAttribute('data-on', entry.isIntersecting), { rootMargin: '80px 0px' })
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        el.setAttribute('data-seen', '')
        seen.disconnect()
      },
      { rootMargin: '0px 0px -22% 0px' },
    )
    near.observe(el)
    seen.observe(el)

    let timer = 0
    let width = window.innerWidth
    const measure = () => {
      el.removeAttribute('data-measured')
      el.style.setProperty('--tall', `${el.offsetHeight}px`)
      el.setAttribute('data-measured', '')
    }
    const onResize = () => {
      // A phone's address bar changes only the height, and no room depends on that.
      if (window.innerWidth === width) return
      width = window.innerWidth
      el.removeAttribute('data-measured')
      clearTimeout(timer)
      timer = window.setTimeout(measure, SETTLE_MS)
    }
    // Not before the fonts: they change how tall the text is.
    let gone = false
    document.fonts.ready.then(() => {
      if (!gone) timer = window.setTimeout(measure, SETTLE_MS)
    })
    window.addEventListener('resize', onResize)
    return () => {
      gone = true
      clearTimeout(timer)
      window.removeEventListener('resize', onResize)
      near.disconnect()
      seen.disconnect()
    }
  }, [])
  return ref
}
