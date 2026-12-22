/*
 * The avatar's frame: one closed band of purple light around the photo. Its outer edge is
 * uneven, like the edge of a flame, and has no start, end or joins. Two copies with different
 * edges turn slowly in opposite directions, so the outline keeps changing as one shape without
 * ever jumping. Only transforms move, on layers that are painted once.
 */

import { EDGE_A, EDGE_B } from './avatarFrame'

function Layer({ d, id, kind }: { d: string; id: string; kind: 'glow' | 'body' }) {
  return (
    <svg aria-hidden viewBox="-8 -8 80 80" className="block h-full w-full overflow-visible">
      <defs>
        <radialGradient id={`${id}-fill`} cx="32" cy="32" r="35" gradientUnits="userSpaceOnUse">
          <stop offset="0.78" className="av-hot" />
          <stop offset="0.9" className="av-mid" />
          <stop offset="1" className="av-cool" />
        </radialGradient>
        {kind === 'glow' && (
          <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
        )}
      </defs>
      <path
        d={d}
        fillRule="evenodd"
        fill={kind === 'glow' ? 'currentColor' : `url(#${id}-fill)`}
        filter={kind === 'glow' ? `url(#${id}-blur)` : undefined}
      />
    </svg>
  )
}

export function AvatarFrame() {
  return (
    <span aria-hidden className="av-frame pointer-events-none absolute inset-[-12.5%]">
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
