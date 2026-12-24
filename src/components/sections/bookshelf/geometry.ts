import { projects, type Project, type ShelfCategory } from '../../../data/projects'
import { CLOTH } from '../../../lib/projectStyles'

const HEIGHTS = [262, 240, 276, 250, 268]
const WIDTHS = [50, 58, 47, 61, 53]
export const COVER_W = 184
/** The tallest book, with room above it for the lamp to light the wall. */
export const ROW_H = 306

// How far the book turns when pulled: the spine swings away, the front board swings toward you.
export const SPINE_TURN = 58
export const COVER_TURN = 24
const rad = (deg: number) => (deg * Math.PI) / 180
/** Fraction of each face's width still visible once turned. */
export const SPINE_SHOWN = Math.cos(rad(SPINE_TURN))
const COVER_SHOWN = Math.cos(rad(COVER_TURN))

/** Stable hash of the project name. Spine height/width are keyed to identity, not shelf
 *  position, so reordering a shelf never reshuffles its neighbors' dimensions. */
export function nameSeed(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0
  return Math.abs(h)
}

/** How a spine is made. Structure, more than colour, is what tells one book from the next. */
export type Binding = 'leather' | 'cloth' | 'label' | 'box' | 'paper'

/** Cloth (an index into CLOTH) and binding, chosen so no two neighbours on a shelf match. */
const LOOK: Record<string, [cloth: number, binding: Binding]> = {
  Visor: [0, 'leather'],
  SuperDock: [2, 'cloth'],
  Bezel: [1, 'paper'],
  Komodo: [3, 'label'],
  Redora: [7, 'leather'],
  Frost: [5, 'cloth'],
  Replica: [4, 'box'],
  Parley: [6, 'label'],
  'Kettle UI': [2, 'paper'],
  'Last District': [7, 'box'],
  Voidline: [4, 'cloth'],
  AimForge: [5, 'paper'],
  Monopolis: [1, 'leather'],
  Pixelpanic: [3, 'box'],
  KeyStrike: [0, 'label'],
  FitCart: [6, 'paper'],
  Spency: [1, 'leather'],
  Zenith: [6, 'cloth'],
  Kiwami: [0, 'box'],
  LifeOS: [2, 'label'],
  LearnMo: [3, 'cloth'],
  'Code Synth': [4, 'paper'],
  Kimu: [5, 'label'],
  'Gemini Clone': [7, 'cloth'],
}
const BINDINGS: Binding[] = ['leather', 'cloth', 'label', 'box', 'paper']

function lookOf(name: string): [number, Binding] {
  const seed = nameSeed(name)
  return LOOK[name] ?? [seed % CLOTH.length, BINDINGS[seed % BINDINGS.length]]
}

export const bindingOf = (name: string): Binding => lookOf(name)[1]

/** The cloth a book is bound in: as a class for its boards, and as a color for everything printed to match. */
export function clothOf(name: string): { className: string; color: string } {
  const [i] = lookOf(name)
  return { className: CLOTH[i], color: `var(--color-cloth-${i + 1})` }
}

const two = (v: number) => String(v).padStart(2, '0')

/** A project's place in the library, as printed in its book: "07 / 24". */
export function fileNumber(project: Project): string {
  return `${two(projects.indexOf(project) + 1)} / ${two(projects.length)}`
}

const CALL: Record<ShelfCategory, string> = { mac: 'MAC', web: 'WEB', games: 'GAM', native: 'MOB', apps: 'OFF', exp: 'LAB' }

/** What the librarian stuck on the spine. The number is the one on its photo upstairs. */
export function callNumber(project: Project): [string, string] {
  return [CALL[project.category], two(projects.indexOf(project) + 1)]
}

/** Footprint of a book on the board, closed and with its cover turned out. */
export function bookSize(name: string): { width: number; height: number; openWidth: number } {
  const seed = nameSeed(name)
  const width = WIDTHS[seed % WIDTHS.length]
  return {
    width,
    height: HEIGHTS[seed % HEIGHTS.length],
    openWidth: Math.round(width * SPINE_SHOWN + COVER_W * COVER_SHOWN),
  }
}
