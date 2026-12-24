import { memo } from 'react'
import { floorOf } from './floors'

interface SlabProps {
  /** The floor below this slab. */
  to: string
  /** Where the red string comes in from the room above, and where it leaves, across the width. */
  from?: number
  out?: number
}

/**
 * What is between two rooms, seen where the building is cut: boards on top, joists, pipes and
 * wiring in the gap, a plaster ceiling below. The red string finds its way through.
 */
export const Slab = memo(function Slab({ to, from = 50, out = 14 }: SlabProps) {
  const floor = floorOf(to)
  const mid = (from + out) / 2
  return (
    <div aria-hidden className={`sb sb-${to}`}>
      <span className="sb-joists" />
      <span className="sb-pipe is-a" />
      <span className="sb-pipe is-b" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="sb-string">
        <path className="sb-string-shade" d={`M${from} 0C${from} 62 ${mid} 78 ${mid} 60S${out} 34 ${out} 100`} vectorEffect="non-scaling-stroke" />
        <path d={`M${from} 0C${from} 58 ${mid} 74 ${mid} 56S${out} 30 ${out} 100`} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="sb-stencil">
        {floor.no === 'B' ? 'basement' : floor.no === 'G' ? 'ground' : `floor ${floor.no}`}
      </span>
      <span className="sb-boards" />
      <span className="sb-ceiling" />
    </div>
  )
})
