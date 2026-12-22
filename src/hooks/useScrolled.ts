import { useEffect, useState } from 'react'

/** True once the page has scrolled past `threshold` px. Reads the position on mount too, so a reload mid-page starts right. */
export function useScrolled(threshold = 12): boolean {
  const [scrolled, setScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > threshold)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > threshold)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [threshold])

  return scrolled
}
