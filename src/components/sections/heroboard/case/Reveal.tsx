import { useEffect, useEffectEvent, useRef } from 'react'
import { BOARD_ITEMS, HB_H, HB_W, type BoardItem } from '../../../../data/heroBoard'
import { u } from '../paper'

const PICTURE = '/assets/board/case-25.webp'
const COLS = 6
const ROWS = 4
const CELL_W = 240
const CELL_H = 202
const LEFT = (HB_W - COLS * CELL_W) / 2
const TOP = (HB_H - ROWS * CELL_H) / 2

type Photo = BoardItem & { kind: 'project' }

/** Each photo takes the place nearest to where it hung: sorted into columns, then down each one. */
const PIECES = (() => {
  const photos = BOARD_ITEMS.filter((i): i is Photo => i.kind === 'project')
    .sort((a, b) => a.x - b.x)
    .slice(0, COLS * ROWS)
  return Array.from({ length: COLS }, (_, col) =>
    photos
      .slice(col * ROWS, (col + 1) * ROWS)
      .sort((a, b) => a.y - b.y)
      .map((photo, row) => {
        const turn = (photo.rot * Math.PI) / 180
        const tall = photo.w * 0.84
        return {
          photo,
          col,
          row,
          // The middle of the photo as it hangs, tilted about its pin.
          from: { x: photo.x + photo.w / 2 - Math.sin(turn) * (tall / 2), y: photo.y + Math.cos(turn) * (tall / 2) },
          to: { x: LEFT + (col + 0.5) * CELL_W, y: TOP + (row + 0.5) * CELL_H },
        }
      }),
  ).flat()
})()

/** Fetches the picture ahead of time, so the backs of the photos are never blank. */
export function preloadPicture() {
  const img = new Image()
  img.src = PICTURE
}

const FLY_MS = 1500

/**
 * The end of the case. All 24 photos let go of the board, turn over in the air and land edge to
 * edge: the backs of them are one picture. `phase` plays it forwards, or puts every photo back.
 */
export function Reveal({ phase, reduced, onLanded, onBack }: { phase: 'out' | 'back'; reduced: boolean; onLanded: () => void; onBack: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const flights = useRef<Animation[]>([])
  const landed = useEffectEvent(onLanded)
  const back = useEffectEvent(onBack)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const tiles = [...el.querySelectorAll<HTMLElement>('.hb-tile')]
    if (reduced) {
      const fade = el.animate({ opacity: phase === 'out' ? [0, 1] : [1, 0] }, { duration: 500, fill: 'both' })
      fade.onfinish = () => (phase === 'out' ? landed() : back())
      return () => {
        fade.onfinish = null
        fade.cancel()
      }
    }
    if (phase === 'out') {
      flights.current = tiles.flatMap((tile, i) => {
        const p = PIECES[i]
        const at = (q: { x: number; y: number }) => `${u(q.x - CELL_W / 2)} ${u(q.y - CELL_H / 2)}`
        const mid = { x: (p.from.x + p.to.x) / 2 + (HB_W / 2 - p.from.x) * 0.22, y: (p.from.y + p.to.y) / 2 - 90 }
        // From the middle of the board outwards, like the strings.
        const delay = 380 + Math.hypot(p.from.x - HB_W / 2, p.from.y - HB_H / 2) * 0.75
        const timing: KeyframeAnimationOptions = { duration: FLY_MS, delay, fill: 'both', easing: 'cubic-bezier(0.45, 0, 0.18, 1)' }
        const size = p.photo.w / CELL_W
        const spin = (p.photo.rot > 0 ? -1 : 1) * (10 + (i % 5) * 5)
        const fly = tile.animate(
          {
            translate: [at(p.from), at(mid), at(p.to)],
            rotate: [`${p.photo.rot}deg`, `${spin}deg`, '0deg'],
            scale: [size, size * 1.7, 1],
          },
          timing,
        )
        const flip = tile.firstElementChild!.animate(
          { transform: ['scaleX(1)', 'scaleX(1)', 'scaleX(0.02)', 'scaleX(1)', 'scaleX(1)'], offset: [0, 0.24, 0.42, 0.62, 1] },
          { ...timing, easing: 'linear' },
        )
        const front = tile.querySelector('.hb-tile-front')!.animate({ opacity: [1, 1, 0, 0], offset: [0, 0.419, 0.42, 1] }, { ...timing, easing: 'linear' })
        return [fly, flip, front]
      })
    } else flights.current.forEach((a) => a.reverse())
    let gone = false
    void Promise.all(flights.current.map((a) => a.finished))
      .then(() => {
        if (gone) return
        if (phase === 'out') landed()
        else back()
      })
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [phase, reduced])

  useEffect(() => () => flights.current.forEach((a) => a.cancel()), [])

  return (
    <div ref={root} aria-hidden className={`hb-reveal ${phase === 'back' ? 'is-back' : ''}`}>
      {PIECES.map((p) => (
        <div
          key={p.photo.id}
          className="hb-tile"
          style={{ width: u(CELL_W + 0.6), height: u(CELL_H + 0.6), ...(reduced ? { left: u(LEFT + p.col * CELL_W), top: u(TOP + p.row * CELL_H) } : null) }}
        >
          <div className="hb-tile-turn">
            <div
              className="hb-tile-back"
              style={{
                backgroundImage: `url(${PICTURE})`,
                backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
                backgroundPosition: `${(p.col / (COLS - 1)) * 100}% ${(p.row / (ROWS - 1)) * 100}%`,
              }}
            />
            {!reduced && (
              <div className="hb-tile-front">
                <img src={p.photo.thumb} alt="" />
              </div>
            )}
          </div>
        </div>
      ))}
      <p className="hb-closed">Case closed</p>
    </div>
  )
}
