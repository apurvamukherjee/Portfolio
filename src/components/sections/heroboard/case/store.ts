/** The browser's own storage, for the few things the board remembers. It may be switched off. */
export function read(store: () => Storage, key: string) {
  try {
    return store().getItem(key)
  } catch {
    return null
  }
}
export function write(store: () => Storage, key: string, value: string) {
  try {
    store().setItem(key, value)
  } catch {
    // Storage is off: the board just won't remember anyone.
  }
}
export const local = () => localStorage
export const session = () => sessionStorage
