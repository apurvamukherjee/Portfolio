import { memo } from 'react'

/**
 * What is between two rooms, seen where the building is cut: boards on top, joists, pipes and
 * wiring in the gap, a plaster ceiling below. The red string comes down through the middle, off the
 * note above, and finds its way over to the hole the next sign hangs from.
 */
export const Slab = memo(function Slab({ to }: { /** The floor below this slab. */ to: string }) {
  return (
    <div aria-hidden className={`sb sb-${to}`}>
      <span className="sb-joists" />
      <span className="sb-pipe is-a" />
      <span className="sb-pipe is-b" />
      <span className="sb-boards" />
      <span className="sb-ceiling" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="sb-string">
        <path className="sb-string-shade" d={STRING} transform="translate(0 5)" vectorEffect="non-scaling-stroke" />
        <path d={STRING} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
})

/** From the middle of the slab (right) to the sign's hole (left), once round a pipe on the way. */
const STRING = 'M100 0C100 58 62 74 58 56S0 30 0 100'
