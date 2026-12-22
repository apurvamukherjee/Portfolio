import { useEffect, useState } from 'react'

/**
 * The id of the section in the middle of the screen, for the nav's active state. Clears to ''
 * near the top of the page, where nothing is marked.
 */
export function useScrollSpy(sectionIds: string[], topClear = 12): string {
  const [activeId, setActiveId] = useState('')

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0) return

    let current = ''
    const publish = () => setActiveId(window.scrollY <= topClear ? '' : current)

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) current = entry.target.id
          else if (entry.target.id === current) current = ''
        }
        publish()
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
    )

    elements.forEach((el) => observer.observe(el))
    window.addEventListener('scroll', publish, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', publish)
    }
  }, [sectionIds, topClear])

  return activeId
}
