import { useState } from 'react'
import { local, read, session, write } from './store'

const VISITS = 'board-visits'
const COUNTED = 'board-counted'
const CLOSED = 'board-case'

/** Which visit this is, counted once per tab, for the tally on the board. */
export function useVisits() {
  const [visits] = useState(() => {
    const before = Number(read(local, VISITS)) || 0
    if (read(session, COUNTED)) return Math.max(1, before)
    write(session, COUNTED, '1')
    write(local, VISITS, String(before + 1))
    return before + 1
  })
  return visits
}

export const wasClosed = () => read(local, CLOSED) === 'closed'
export const rememberClosed = () => write(local, CLOSED, 'closed')

/** The phone only rings once per tab. */
export const hasRung = () => read(session, 'board-rang') === '1'
export const rememberRung = () => write(session, 'board-rang', '1')
