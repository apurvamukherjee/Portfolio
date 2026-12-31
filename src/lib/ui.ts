import { create } from 'zustand'

export type Overlay = 'none' | 'palette' | 'terminal' | 'ride'

const MATRIX_MS = 10_000
let matrixTimer: ReturnType<typeof setTimeout> | undefined

interface Ui {
  overlay: Overlay
  /** Konami / `matrix` command: green rain over the whole page for a few seconds. */
  matrix: boolean
  /** What the camera on the bridge caught on the last night ride. It dries in the darkroom until the page is closed. */
  ridePhoto: string | null
  /** Tech the Projects section is filtered to, as the visitor clicked it. */
  tech: string | null
  setOverlay: (overlay: Overlay) => void
  /** Closes `which` only if it is still the one showing, so a command that opens another overlay isn't undone. */
  closeOverlay: (which: Overlay) => void
  unlockMatrix: () => void
  setTech: (tech: string | null) => void
  setRidePhoto: (photo: string) => void
}

export const useUi = create<Ui>()((set, get) => ({
  overlay: 'none',
  matrix: false,
  tech: null,
  ridePhoto: null,
  setOverlay: (overlay) => set({ overlay }),
  closeOverlay: (which) => {
    if (get().overlay === which) set({ overlay: 'none' })
  },
  unlockMatrix: () => {
    clearTimeout(matrixTimer)
    set({ matrix: true })
    matrixTimer = setTimeout(() => set({ matrix: false }), MATRIX_MS)
  },
  setTech: (tech) => set({ tech }),
  setRidePhoto: (ridePhoto) => set({ ridePhoto }),
}))
