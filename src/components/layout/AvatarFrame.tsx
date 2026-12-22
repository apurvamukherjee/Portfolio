import type { CSSProperties } from 'react'
import {
  FIRE_BED,
  FLAMES,
  RING_FACETS,
  RING_HIGHLIGHT,
  RING_LIP,
  RING_SCRATCHES,
  RING_SEAM,
  RING_SHADOW,
} from './avatarFrame'

type Layer = 'back' | 'front'

function Fire({ layer }: { layer: Layer }) {
  return (
    <g className="av-fire">
      {layer === 'back' && <path className="av-deep" d={FIRE_BED} />}
      {FLAMES.filter((f) => f.layer === layer).map((f, i) => (
        <g key={i} transform={`translate(${f.x} ${f.y}) rotate(${f.rot})`}>
          <g className="av-lick" style={{ '--d': `${f.dur}s`, '--dl': `${f.delay}s` } as CSSProperties}>
            <path className="av-deep" d={f.deep} />
            <path className="av-mid" d={f.mid} />
            <path className="av-pale av-tip" d={f.tip} style={{ '--d': `${f.tipDur}s`, '--dl': `${f.tipDelay}s` } as CSSProperties} />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * The avatar's frame, in two layers around the photo. The back layer holds the flames that burn
 * behind the ring; the front layer holds the forged ring itself and the few small flames that
 * lick over its lower edge. Both overhang the badge by an eighth on every side.
 */
export function AvatarFrame({ layer }: { layer: Layer }) {
  return (
    <svg aria-hidden viewBox="-8 -8 80 80" className={`av-frame av-${layer} pointer-events-none absolute inset-[-12.5%] overflow-visible`}>
      {layer === 'front' && (
        <g className="av-ring">
          <path d={RING_SHADOW} fill="#000" opacity="0.45" fillRule="evenodd" />
          {RING_FACETS.map((p, i) => (
            <path key={i} d={p.d} fill={p.fill} />
          ))}
          <path d={RING_LIP} fill="none" stroke="#0a090c" strokeWidth="0.8" />
          <path className="av-shine" d={RING_HIGHLIGHT} fill="none" stroke="#a9a2b4" strokeWidth="0.6" strokeLinecap="round" />
          <path d={RING_SCRATCHES} fill="none" stroke="#8b8496" strokeWidth="0.35" strokeLinecap="round" opacity="0.75" />
          <path d={RING_SEAM} fill="none" stroke="#4d4857" strokeWidth="1.1" strokeLinejoin="round" />
        </g>
      )}
      <Fire layer={layer} />
    </svg>
  )
}
