import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import type { Theme } from '../../../hooks/useTheme'
import { INK_COUNT, inkColour } from './inks'
import { layOut, outline } from './lettering'
import { NAME, startNameStage, type NameStage } from './nameStage'

export type NameHandle = Pick<NameStage, 'drop' | 'surge'>

interface FooterNameProps {
  theme: Theme
  reduced: boolean
  onInked: (letters: boolean[]) => void
  ref?: Ref<NameHandle>
}

const LABEL = 'Apurva, in big letters. Press to pour ink into a letter, left and right arrows to pull it along.'

/** My name, edge to edge at the very bottom of the page, as a tray of wet ink you can stir. */
export function FooterName(props: FooterNameProps) {
  return props.reduced ? <StillName {...props} /> : <WetName {...props} />
}

function WetName({ theme, onInked, ref }: FooterNameProps) {
  const root = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const glow = useRef<HTMLCanvasElement>(null)
  const stage = useRef<NameStage>(null)
  const tell = useRef(onInked)
  const firstTheme = useRef(theme)

  useEffect(() => {
    tell.current = onInked
  }, [onInked])

  useEffect(() => {
    if (!root.current || !canvas.current || !glow.current) return
    const s = startNameStage(root.current, canvas.current, glow.current, {
      theme: firstTheme.current,
      onInked: (letters) => tell.current(letters),
    })
    stage.current = s
    return () => {
      s.destroy()
      stage.current = null
    }
  }, [])

  // Layout effect: the theme switch photographs the page right after React commits.
  useLayoutEffect(() => {
    firstTheme.current = theme
    stage.current?.setTheme(theme)
  }, [theme])

  useImperativeHandle(ref, () => ({
    drop: (x, ink, mine) => stage.current?.drop(x, ink, mine),
    surge: () => stage.current?.surge(),
  }))

  return (
    <button ref={root} type="button" className="ft-name" aria-label={LABEL}>
      <canvas ref={glow} aria-hidden className="ft-name-glow" />
      <canvas ref={canvas} aria-hidden className="ft-name-ink" />
    </button>
  )
}

/** For visitors who ask for less motion: the same letters, each changing colour where it stands. */
function StillName({ theme, onInked, ref }: FooterNameProps) {
  const root = useRef<HTMLButtonElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [inks, setInks] = useState<(number | null)[]>(() => NAME.split('').map(() => null))
  const next = useRef(0)
  const at = useRef(-1)

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  useEffect(() => onInked(inks.map((i) => i !== null)), [inks, onInked])

  const { w, h } = size
  const pad = Math.max(7, w * 0.011)
  const lettering = w ? layOut(NAME, w - pad * 2, h * 0.92 - pad) : null

  const ink = (letter: number) => {
    if (letter < 0 || letter === at.current) return
    at.current = letter
    next.current = (next.current + 3) % INK_COUNT
    const n = next.current
    setInks((was) => was.map((i, k) => (k === letter ? n : i)))
  }

  useImperativeHandle(ref, () => ({
    drop: () => {},
    surge: () => setInks(NAME.split('').map((_, i) => (i * 3 + 1) % INK_COUNT)),
  }))

  return (
    <button
      ref={root}
      type="button"
      className="ft-name"
      aria-label={LABEL}
      onPointerMove={(e) => {
        const x = e.clientX - e.currentTarget.getBoundingClientRect().left - pad
        ink(lettering?.letters.findIndex((l) => x >= l.x && x <= l.x + l.w) ?? -1)
      }}
      onPointerLeave={() => {
        at.current = -1
      }}
      onKeyDown={(e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
        if (step) {
          e.preventDefault()
          ink(at.current < 0 && step < 0 ? NAME.length - 1 : (at.current + step + NAME.length) % NAME.length)
        }
      }}
      onClick={(e) => {
        // A press from the keyboard has no place of its own, so it moves on to the next letter.
        if (e.detail === 0) ink((at.current + 1) % NAME.length)
      }}
    >
      {lettering && (
        <svg aria-hidden className="ft-name-ink" width={w} height={h} viewBox={`${-pad} 0 ${w} ${h}`}>
          <defs>
            <linearGradient id="ft-face" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={theme === 'light' ? '#a8161b' : '#8a0f15'} />
              <stop offset="1" stopColor={theme === 'light' ? '#7a0c11' : '#360406'} />
            </linearGradient>
          </defs>
          {lettering.letters.map((l, i) => {
            const d = outline(l, h * 0.08, h - pad, lettering.stem)
            const n = inks[i]
            return (
              <g key={i}>
                <linearGradient id={`ft-ink-${i}`} x1="0" y1="0" x2="0.35" y2="1">
                  <stop offset="0.3" className="ft-name-tint" stopColor={inkColour(n ?? 0, theme)} />
                  <stop offset="1" className="ft-name-tint" stopColor={inkColour(n ?? 0, theme)} stopOpacity="0.72" />
                </linearGradient>
                <path d={d} fillRule="evenodd" fill="url(#ft-face)" />
                <path d={d} fillRule="evenodd" className="ft-name-tint" fill={`url(#ft-ink-${i})`} opacity={n === null ? 0 : 1} />
              </g>
            )
          })}
        </svg>
      )}
    </button>
  )
}
