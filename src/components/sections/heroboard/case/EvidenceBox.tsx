import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from 'react'
import { CASE_CODE, CASE_NO, QUESTIONS } from '../../../../data/heroBoard'
import { LockboxArt } from '../room/Props'
import { tick, unlock } from './sound'

/** Where the wheels are left, so closing the box doesn't undo what someone has worked out. */
let lastDials = [0, 0, 0, 0]

/**
 * The evidence box up close: four number wheels, one for each question on the board. A wheel on its
 * right number lights its lamp, and the box opens once all four are lit.
 */
export function EvidenceBox({ onClose, onOpen }: { onClose: () => void; onOpen: () => void }) {
  const [dials, setDials] = useState(lastDials)
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLDivElement>(null)
  const opened = useEffectEvent(onOpen)

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    first.current?.focus({ preventScroll: true })
    return () => back?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(opened, 950)
    return () => window.clearTimeout(id)
  }, [open])

  const turn = (i: number, by: number) => {
    if (open) return
    const next = dials.map((d, j) => (j === i ? (d + by + 10) % 10 : d))
    lastDials = next
    setDials(next)
    if (next.every((d, j) => d === CASE_CODE[j])) {
      setOpen(true)
      unlock()
    } else tick(next[i] === CASE_CODE[i] ? 1100 : 2600, next[i] === CASE_CODE[i] ? 0.4 : 0.2)
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
    }
    if (e.key !== 'Tab') return
    // Keep Tab inside the box while it is open in front of everything.
    const stops = [...panel.current!.querySelectorAll<HTMLElement>('button, [tabindex="0"]')]
    const at = stops.indexOf(document.activeElement as HTMLElement)
    const to = e.shiftKey ? at - 1 : at + 1
    if (to >= 0 && to < stops.length) return
    e.preventDefault()
    stops[e.shiftKey ? stops.length - 1 : 0].focus()
  }

  return (
    <div className="hb-box-back" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="box-title" className="hb-box-panel" onKeyDown={onKey}>
        <div className="hb-box-stage">
          <LockboxArt open={open} />
          <div className="hb-wheels" role="group" aria-label="Number wheels">
            {dials.map((d, i) => {
              const right = d === CASE_CODE[i]
              return (
                <div key={QUESTIONS[i].mark} className={`hb-wheel ${right ? 'is-right' : ''}`}>
                  <button type="button" aria-label={`Wheel ${i + 1} up`} onClick={() => turn(i, 1)}>
                    <svg viewBox="0 0 20 12" aria-hidden>
                      <path d="M2 10L10 2L18 10Z" />
                    </svg>
                  </button>
                  <div
                    ref={i === 0 ? first : undefined}
                    role="spinbutton"
                    tabIndex={0}
                    aria-label={`Wheel ${i + 1}`}
                    aria-valuenow={d}
                    aria-valuemin={0}
                    aria-valuemax={9}
                    aria-valuetext={right ? `${d}, its lamp is lit` : String(d)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault()
                        turn(i, e.key === 'ArrowUp' ? 1 : -1)
                      }
                    }}
                  >
                    <span key={d} className="hb-digit">
                      {d}
                    </span>
                  </div>
                  <button type="button" aria-label={`Wheel ${i + 1} down`} onClick={() => turn(i, -1)}>
                    <svg viewBox="0 0 20 12" aria-hidden>
                      <path d="M2 2L10 10L18 2Z" />
                    </svg>
                  </button>
                  <span aria-hidden className="hb-wheel-mark">
                    {QUESTIONS[i].mark}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
        <div className="hb-box-words">
          <h2 id="box-title">Evidence box {CASE_NO}</h2>
          <p>{open ? 'Stand back.' : 'Four wheels, four questions. They are written on the board, in ink that needs the purple torch.'}</p>
          <button type="button" className="hb-box-leave" onClick={onClose}>
            Leave it for now
          </button>
        </div>
      </div>
    </div>
  )
}
