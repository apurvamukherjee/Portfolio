import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import type { Glance } from './drive'
import { LIMIT_RPM } from './ride'

/** Written to on every frame, straight into the drawing: nothing here is worth a render. */
export interface Reading {
  read: (glance: Glance) => void
}

const SWEEP = 128
const angle = (rpm: number) => -SWEEP + (Math.min(rpm, LIMIT_RPM + 500) / 13000) * SWEEP * 2
const on = (r: number, deg: number) => `${(60 + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)} ${(60 - Math.cos((deg * Math.PI) / 180) * r).toFixed(1)}`

/** A strip of figures, one under the other, pushed up until this one shows. */
const turned = (line: number) => `translateY(${-1.5 * line}em)`

/** The bike's own clock: revs on the needle, speed in the window. */
export function Clock({ ref }: { ref: Ref<Reading> }) {
  const needle = useRef<HTMLSpanElement>(null)
  const speed = useRef<HTMLSpanElement>(null)
  const gear = useRef<HTMLElement>(null)
  useImperativeHandle(ref, () => ({
    read({ rpm, kmh: exactly, gear: now }) {
      needle.current!.style.transform = `rotate(${angle(rpm).toFixed(1)}deg)`
      const kmh = Math.round(exactly)
      ;[100, 10, 1].forEach((worth, i) => {
        const reel = speed.current!.children[i] as HTMLElement
        reel.hidden = kmh < worth && worth > 1
        ;(reel.firstChild as HTMLElement).style.transform = turned(Math.floor(kmh / worth) % 10)
      })
      gear.current!.style.transform = turned(now)
    },
  }))
  return (
    <div aria-hidden className="nr-clock">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="57" fill="#0b0a0d" />
        <circle cx="60" cy="60" r="53" fill="#17161d" stroke="#3b3d4a" strokeWidth="2.4" />
        <path d={`M${on(45, angle(10500))}A45 45 0 0 1 ${on(45, angle(13000))}`} fill="none" stroke="#ff3b2a" strokeWidth="6" />
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${on(48, angle(i * 1000))}L${on(i % 2 ? 43 : 39, angle(i * 1000))}`} stroke={i > 10 ? '#ff8b7d' : '#efe4cb'} strokeWidth={i % 2 ? 1.6 : 2.6} />
        ))}
        {[0, 2, 4, 6, 8, 10, 12].map((n) => {
          const [x, y] = on(31, angle(n * 1000)).split(' ')
          return (
            <text key={n} x={x} y={y} dy="0.35em" className="nr-clock-n">
              {n}
            </text>
          )
        })}
        <text x="60" y="104" className="nr-clock-unit">
          km/h
        </text>
      </svg>
      {/* What changes on every frame is only ever moved, never painted again: a busy phone drops what it has to paint. */}
      <span className="nr-reel nr-clock-gear">
        <i ref={gear}>{'N123456'.split('').join('\n')}</i>
      </span>
      <span ref={speed} className="nr-clock-speed">
        {[100, 10, 1].map((worth) => (
          <span key={worth} className="nr-reel" hidden={worth > 1}>
            <i>{'0123456789'.split('').join('\n')}</i>
          </span>
        ))}
      </span>
      <span ref={needle} className="nr-needle" />
    </div>
  )
}

/** Park Street, the Maidan, the Esplanade, along the river, over it. */
const WAY = 'M188 112C172 108 152 112 138 106C122 98 112 90 106 78C100 66 112 52 104 40C94 32 80 34 66 31L8 21'

/** A corner of the map from the evidence board, with the way he took in red string. */
export function MapScrap({ ref }: { ref: Ref<Reading> }) {
  const way = useRef<SVGPathElement>(null)
  const done = useRef<SVGPathElement>(null)
  const pin = useRef<SVGGElement>(null)
  const spots = useRef<DOMPoint[]>([])
  useLayoutEffect(() => {
    const path = way.current!
    const long = path.getTotalLength()
    spots.current = Array.from({ length: 121 }, (_, i) => path.getPointAtLength((long * i) / 120))
  }, [])
  const shown = useRef(-1)
  useImperativeHandle(ref, () => ({
    read({ share }) {
      const i = Math.round(share * 120)
      if (i === shown.current) return
      shown.current = i
      const p = spots.current[i]
      pin.current!.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`)
      done.current!.setAttribute('stroke-dasharray', `${share} 2`)
    },
  }))
  return (
    <svg aria-hidden viewBox="-4 -6 208 144" className="nr-map">
      <path d="M0 3L22 0L58 2L96 -1L140 2L176 0L200 3L198 38L201 74L198 106L200 131L160 129L118 132L74 129L36 132L1 130L3 92L0 58Z" fill="#d8c7a0" stroke="#0b0a0d" strokeWidth="3" strokeLinejoin="round" />
      <path d="M150 12h20v12h-20zM174 12h14v12h-14zM150 30h14v16h-14zM170 30h20v12h-20zM150 54h24v12h-24zM180 52h12v18h-12zM128 14h14v16h-14zM150 74h16v14h-16zM172 78h20v12h-20zM150 116h20v10h-20zM70 6h22v14h-22zM72 44h20v12h-20zM74 62h16v12h-16zM8 40h12v14H8zM8 62h10v16H8zM8 88h14v12H8z" fill="#c4ae80" />
      <path d="M92 84L126 104L146 116L128 126L84 124L70 100Z" fill="#a3aa79" stroke="#8b9264" strokeWidth="1.4" />
      <path d="M52 -2C28 26 56 58 40 86S52 118 42 131" fill="none" stroke="#7d9896" strokeWidth="25" />
      <path d="M52 -2C28 26 56 58 40 86S52 118 42 131" fill="none" stroke="#93adab" strokeWidth="21" />
      <path d="M200 70L112 62M146 2V130M112 2L118 60M200 98L128 92" fill="none" stroke="#a9854b" strokeWidth="4" />
      <path d="M200 70L112 62M146 2V130M112 2L118 60M200 98L128 92" fill="none" stroke="#ecd9a8" strokeWidth="2.4" />
      <path d="M70 32L20 23.500" stroke="#5c4a33" strokeWidth="8" />
      <path d="M70 32L20 23.500" stroke="#ecd9a8" strokeWidth="3.6" />
      <g className="nr-map-names">
        <text x="4" y="13">HOWRAH</text>
        <text x="80" y="117">MAIDAN</text>
        <text x="150" y="104">PARK ST</text>
        <text x="112" y="50">ESPLANADE</text>
      </g>
      <path ref={way} d={WAY} fill="none" stroke="#7a1712" strokeWidth="2" strokeDasharray="4 4" opacity="0.7" />
      <path ref={done} d={WAY} pathLength={1} fill="none" stroke="#cf1f1b" strokeWidth="3.6" strokeLinecap="round" strokeDasharray="0 2" />
      <g ref={pin} transform="translate(188 112)">
        <ellipse cx="3" cy="2" rx="6" ry="3" fill="#000" opacity="0.35" />
        <circle cy="-5" r="7" fill="#cf1f1b" stroke="#0b0a0d" strokeWidth="2" />
        <circle cx="-2.4" cy="-7.4" r="2" fill="#ff9d8d" />
      </g>
      <path d="M84 -5L118 -3L116 9L83 7Z" fill="#c3161c" opacity="0.92" />
    </svg>
  )
}
