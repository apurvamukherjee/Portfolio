import { useEffect, useRef, type RefObject } from 'react'

/**
 * Marks a room as `data-seen` the first time a visitor reaches it, which switches its lamps on, and
 * as `data-on` while any of it is on screen, which is the only time anything in it may keep moving.
 * Written straight to the element: a scroll past eight rooms costs no React render.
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
    return () => {
      near.disconnect()
      seen.disconnect()
    }
  }, [])
  return ref
}
