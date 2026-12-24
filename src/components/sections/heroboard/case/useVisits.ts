import { useState } from 'react'

const VISITS = 'board-visits'
const COUNTED = 'board-counted'
const CLOSED = 'board-case'

function read(store: () => Storage, key: string) {
  try {
    return store().getItem(key)
  } catch {
    return null
  }
}
function write(store: () => Storage, key: string, value: string) {
  try {
    store().setItem(key, value)
  } catch {
    // Storage is off: the board just won't remember anyone.
  }
}
const local = () => localStorage
const session = () => sessionStorage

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
