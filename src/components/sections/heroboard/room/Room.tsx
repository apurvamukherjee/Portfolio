import { memo, useSyncExternalStore, type RefObject } from 'react'
import { CityBack, CityNear, RoofFigure, Train } from './City'
import { Rain } from './Rain'

const watchTheme = (changed: () => void) => {
  const watch = new MutationObserver(changed)
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => watch.disconnect()
}
const isDay = () => document.documentElement.dataset.theme === 'light'

/** A paper kite over the rooftops, and its string going down out of sight. */
function Kite({ className, body, tail }: { className: string; body: string; tail: string }) {
  return (
    <span className={`hb-kite ${className}`}>
      <svg viewBox="0 0 60 120" className="block h-full w-full overflow-visible">
        <path d="M30 58C36 80 20 96 34 140" fill="none" stroke="#5c5347" strokeWidth="1.2" />
        <path d="M30 4L56 32L30 62L4 32Z" fill={body} stroke="#2b2724" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M30 4L30 62M4 32Q30 14 56 32" fill="none" stroke="#2b2724" strokeWidth="1.500" />
        <path d="M30 4L56 32L30 33Z" fill="#fff" opacity="0.28" />
        <path d="M30 60L22 74L38 74Z" fill={tail} stroke="#2b2724" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

/**
 * Outside the window behind the board. By night it rains, a train goes by, and now and then there is
 * lightning a long way off, which is the only time you can see who is on the roof opposite. By day
 * the rain is gone and there are kites. `pan` slides it as a phone looks round the room.
 */
export const Outside = memo(function Outside({ pan }: { pan: RefObject<HTMLDivElement | null> }) {
  const day = useSyncExternalStore(watchTheme, isDay, () => false)
  return (
    <div aria-hidden className="hb-outside">
      <div ref={pan} className="hb-city">
        <CityBack />
        {day ? (
          <>
            <Kite className="is-a" body="#b3261e" tail="#e8b514" />
            <Kite className="is-b" body="#e8b514" tail="#2e7d5b" />
            <Kite className="is-c" body="#2f6fd1" tail="#b3261e" />
          </>
        ) : (
          <>
            <span className="hb-flash" />
            <svg viewBox="0 0 120 200" className="hb-bolt">
              <g fill="none" stroke="#fff" strokeLinejoin="bevel" strokeLinecap="round">
                <path d="M70 0L58 34L72 46L48 84L62 94L40 134L50 140L30 196" strokeWidth="4" />
                <path d="M72 46L94 66L90 82L108 104" strokeWidth="2" />
                <path d="M62 94L80 116L76 130L88 150" strokeWidth="1.8" />
                <path d="M48 84L30 98L26 112" strokeWidth="1.6" />
              </g>
            </svg>
          </>
        )}
        <span className="hb-train">
          <Train />
        </span>
        <CityNear />
        {!day && (
          <span className="hb-roof-figure">
            <RoofFigure />
          </span>
        )}
      </div>
    </div>
  )
})

/** The window itself, in front of the city and the sign: steel bars, and rain on the glass by night. */
export const Panes = memo(function Panes({ frame, falling }: { frame: RefObject<HTMLDivElement | null>; falling: boolean }) {
  const day = useSyncExternalStore(watchTheme, isDay, () => false)
  return (
    <div aria-hidden className="hb-panes">
      {!day && <Rain frame={frame} falling={falling} />}
      <span className="hb-bars" />
      <span className="hb-sill" />
    </div>
  )
})
