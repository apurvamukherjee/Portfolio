import { useEffectEvent, useLayoutEffect, useRef, type RefObject } from 'react'
import {
  bookTracks,
  CLOSE_RATE,
  ink,
  INK_MS,
  leftLands,
  OPEN_MS,
  rightClears,
  SKIP_RATE,
  THICK,
  type BookGeometry,
  type Ink,
  type Pose,
  type Start,
} from './timeline'
import { COVER_W, SPINE_SHOWN } from './geometry'
import { BOOK_K } from './speed'

/** Two facing pages from here up; below it one page fills the screen. Same breakpoint as OpenBook.css. */
const WIDE_QUERY = '(min-width: 768px)'

export type Phase = 'opening' | 'open' | 'closing'

interface Options {
  phase: Phase
  leaves: number
  strips: number
  /** The spine or photo the book came from. Asked again on closing: the page may have moved. */
  findOrigin: () => HTMLElement | null
  onOpened: () => void
  onClosed: () => void
}

function measure(book: HTMLElement, origin: HTMLElement | null, leaves: number, strips: number): BookGeometry {
  const wide = matchMedia(WIDE_QUERY).matches
  const pageW = wide ? book.offsetWidth / 2 : book.offsetWidth
  const pageH = book.offsetHeight
  // offsetLeft/Top ignore transforms, so this is right even while the book is mid-flight.
  const spine = { x: book.offsetLeft + (wide ? pageW : 0), y: book.offsetTop + pageH / 2 }
  return { pageW, pageH, viewportW: window.innerWidth, wide, leaves, strips, start: startFrom(origin, spine, pageW, pageH) }
}

function startFrom(origin: HTMLElement | null, spine: { x: number; y: number }, pageW: number, pageH: number): Start {
  const box = origin?.getBoundingClientRect()
  if (!origin || !box?.width) {
    // Nothing to grow out of: it rises from below instead.
    return { kind: 'shelf', x: -pageW * 0.2, y: window.innerHeight * 0.7, scaleX: 0.4, scaleY: 0.4, scaleZ: 0.4, tilt: 0 }
  }
  const centre = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  const spineW = Number(origin.dataset.spineW)
  if (spineW) {
    return {
      kind: 'shelf',
      x: box.left + spineW * SPINE_SHOWN - spine.x,
      y: centre.y - spine.y,
      // A little narrower than the cover: this stage's longer lens foreshortens it less than the shelf's does.
      scaleX: (COVER_W * 0.9) / pageW,
      scaleY: box.height / pageH,
      scaleZ: spineW / THICK,
      tilt: 0,
    }
  }
  // A photo on the board. It is the back of the book we see first, so its right edge is the spine.
  const m = new DOMMatrix(getComputedStyle(origin).transform)
  const scale = Math.hypot(m.a, m.b) || 1
  const angle = Math.atan2(m.b, m.a)
  const w = origin.offsetWidth * scale
  const h = origin.offsetHeight * scale
  return {
    kind: 'card',
    x: centre.x + (w / 2) * Math.cos(angle) - spine.x,
    y: centre.y + (w / 2) * Math.sin(angle) - spine.y,
    scaleX: w / pageW,
    scaleY: h / pageH,
    scaleZ: 0.08,
    tilt: (angle * 180) / Math.PI,
  }
}

/** One animation per moving part, all ending together so they can be sped up or reversed as one. */
function animate(root: HTMLElement, geometry: BookGeometry): Animation[] {
  const out: Animation[] = []
  const add = (el: Element, from: number, to: number, steps: number, at: (t: number) => Pose) => {
    const frames: Keyframe[] = []
    for (let i = 0; i <= steps; i++) frames.push({ ...at(from + ((to - from) * i) / steps) })
    out.push(el.animate(frames, { delay: from, duration: to - from, endDelay: OPEN_MS - to, fill: 'both' }))
  }

  // Several elements can share a part; a part this device has been spared has none.
  const tracks = new Map(bookTracks(geometry).map((track) => [track.part, track]))
  for (const el of root.querySelectorAll<HTMLElement>('[data-part]')) {
    const track = tracks.get(el.dataset.part!)
    if (track) add(el, track.from, track.to, track.steps, track.at)
  }

  const bases = { l: geometry.wide ? leftLands(geometry) - 40 : rightClears(geometry), r: rightClears(geometry) }
  for (const el of root.querySelectorAll<HTMLElement>('[data-ink]')) {
    const kind = el.dataset.ink as Ink
    const [side, wideAt, tallAt] = (el.dataset.at ?? 'r 0 0').split(' ')
    const length = INK_MS[kind]
    const from = Math.min(OPEN_MS - length, bases[side as 'l' | 'r'] + Number(geometry.wide ? wideAt : tallAt))
    add(el, from, from + length, 10, (t) => ink(kind, (t - from) / length))
  }
  return out
}

/**
 * Plays the book open when it mounts and shut when `phase` turns to closing. The animations live
 * only while something moves; at rest the spread is plain, flat DOM.
 */
export function useBookMotion(rootRef: RefObject<HTMLElement | null>, bookRef: RefObject<HTMLElement | null>, options: Options) {
  const { phase, leaves, strips } = options
  const running = useRef<Animation[]>([])
  const settle = useEffectEvent((direction: 1 | -1) => (direction > 0 ? options.onOpened() : options.onClosed()))
  const locate = useEffectEvent(() => options.findOrigin())

  useLayoutEffect(() => {
    const root = rootRef.current
    const book = bookRef.current
    if (!root || !book || phase === 'open') return

    const direction = phase === 'opening' ? 1 : -1
    const rate = (direction > 0 ? 1 : -CLOSE_RATE) / BOOK_K
    if (running.current.length === 0) {
      running.current = animate(root, measure(book, locate(), leaves, strips))
      for (const a of running.current) {
        a.pause()
        a.currentTime = direction > 0 ? 0 : OPEN_MS
        a.playbackRate = rate
        a.play()
      }
    } else {
      // Shut while still opening: the same animations turn round where they are.
      for (const a of running.current) a.playbackRate = rate
    }

    const lead = running.current[0]
    const finished = () => {
      const now = Number(lead.currentTime ?? 0)
      // A finish event from just before a reversal can still arrive after it.
      if (direction > 0 ? now >= OPEN_MS : now <= 0) settle(direction)
    }
    lead.onfinish = finished
    if (direction < 0 && Number(lead.currentTime ?? 0) <= 0) settle(direction)
  }, [phase, leaves, strips, rootRef, bookRef])

  // Once the open spread has rendered without its flying parts, its resting CSS is the final pose.
  useLayoutEffect(() => {
    if (phase !== 'open') return
    for (const a of running.current) a.cancel()
    running.current = []
  }, [phase])

  useLayoutEffect(
    () => () => {
      for (const a of running.current) a.cancel()
      running.current = []
    },
    [],
  )

  /** Hurries the book along to wherever it is going. */
  return () => {
    for (const a of running.current) a.playbackRate = Math.sign(a.playbackRate) * SKIP_RATE
  }
}
