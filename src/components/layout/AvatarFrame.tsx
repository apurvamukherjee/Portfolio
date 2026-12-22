/*
 * The avatar's frame: one closed band of purple light around the photo. Its outer edge is
 * uneven, like the edge of a flame, and has no start, end or joins. Two copies with different
 * edges turn slowly in opposite directions, so the outline keeps changing as one shape without
 * ever jumping. Only transforms move, on layers that are painted once.
 */

import { EDGE_A, EDGE_B, HALO_A, INNER } from './avatarFrame'

/* The halo layer needs room to spread, so every layer shares a viewBox larger than the band. */
const BLUR = { glow: 2.6, halo: 8 }

function Layer({ d, id, kind }: { d: string; id: string; kind: 'halo' | 'glow' | 'body' }) {
  const soft = kind !== 'body'
  return (
    <svg aria-hidden viewBox="-32 -32 128 128" className="block h-full w-full overflow-visible">
      <defs>
        <radialGradient id={`${id}-fill`} cx="32" cy="32" r="35" gradientUnits="userSpaceOnUse">
          <stop offset="0.78" className="av-hot" />
          <stop offset="0.9" className="av-mid" />
          <stop offset="1" className="av-cool" />
        </radialGradient>
        {kind === 'halo' && (
          <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x="-32" y="-32" width="128" height="128">
            <rect x="-32" y="-32" width="128" height="128" fill="#fff" />
            <circle cx="32" cy="32" r={INNER} fill="#000" />
          </mask>
        )}
        {soft && (
          <filter id={`${id}-blur`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation={BLUR[kind]} />
          </filter>
        )}
      </defs>
      <path
        d={d}
        mask={kind === 'halo' ? `url(#${id}-cut)` : undefined}
        fillRule="evenodd"
        fill={soft ? 'currentColor' : `url(#${id}-fill)`}
        filter={soft ? `url(#${id}-blur)` : undefined}
      />
    </svg>
  )
}

export function AvatarFrame() {
  return (
    <span aria-hidden className="av-frame pointer-events-none absolute inset-[-50%]">
      <span className="av-turn av-turn-a av-halo">
        <Layer d={HALO_A} id="av-ha" kind="halo" />
      </span>
      <span className="av-turn av-turn-a av-glow">
        <Layer d={EDGE_A} id="av-ga" kind="glow" />
      </span>
      <span className="av-turn av-turn-a">
        <Layer d={EDGE_A} id="av-a" kind="body" />
      </span>
      <span className="av-turn av-turn-b av-second">
        <Layer d={EDGE_B} id="av-b" kind="body" />
      </span>
    </span>
  )
}
