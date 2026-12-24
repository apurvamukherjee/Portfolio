import { useEffect, type RefObject } from 'react'

/** Marks the room with `data-<name>` for as long as something lasts, again and again. */
function everySoOften(el: HTMLElement, name: string, first: number, lasts: number, gap: () => number) {
  let id = 0
  const start = () => {
    el.dataset[name] = ''
    id = window.setTimeout(stop, lasts)
  }
  const stop = () => {
    delete el.dataset[name]
    id = window.setTimeout(start, gap())
  }
  id = window.setTimeout(start, first)
  return () => {
    window.clearTimeout(id)
    delete el.dataset[name]
  }
}

/**
 * Lightning now and then, and a train across the river. CSS draws each one only while its mark is on
 * the section, so between them there is nothing for the browser to keep animating.
 */
export function useWeather(section: RefObject<HTMLElement | null>, on: boolean, trains: boolean) {
  useEffect(() => {
    if (on && section.current) return everySoOften(section.current, 'strike', 9000, 1500, () => 15_000 + Math.random() * 13_000)
  }, [section, on])
  useEffect(() => {
    if (on && trains && section.current) return everySoOften(section.current, 'train', 4000, 24_000, () => 20_000 + Math.random() * 12_000)
  }, [section, on, trains])
}
