import { BOARD_ITEMS, BOARD_STRINGS, HB_H, HB_W, LOOSE, type BoardItem } from '../../../data/heroBoard'
import { INTRO_K } from '../../../lib/introSpeed'

export const BY_ID = Object.fromEntries(BOARD_ITEMS.map((i) => [i.id, i]))

// Anything on a string keeps its pin. Taped-on photos and stickers with no string can be dragged.
const ON_STRING = new Set(BOARD_STRINGS.flat())
export const isLoose = (item: BoardItem) => LOOSE.has(item.kind) && !ON_STRING.has(item.id)

/** Items turn about their top centre, so the pin stays put whatever the angle. */
export const pinPoint = (item: BoardItem) => ({ x: item.x + item.w / 2, y: item.y + 10 })

/** Where the light comes from, in board units: the bulb hangs just above the top of the frame. */
const LIGHT = { x: HB_W / 2, y: -60 }
const FAR = Math.hypot(HB_W / 2, HB_H + 60)
/** Seconds after the bulb comes on: things nearer the bulb are lit, and so pinned up, first. */
export function pinDelay(x: number, y: number) {
  return (0.05 + (Math.hypot(x - LIGHT.x, y - LIGHT.y) / FAR) * 0.75) * INTRO_K
}

/** How far a string hangs in the middle: a little more the longer it runs. */
export function sagOf(a: BoardItem, b: BoardItem) {
  const p = pinPoint(a)
  const q = pinPoint(b)
  return Math.min(35, Math.hypot(q.x - p.x, q.y - p.y) * 0.045)
}

export function stringPath(a: BoardItem, b: BoardItem) {
  const p = pinPoint(a)
  const q = pinPoint(b)
  return `M ${p.x} ${p.y} Q ${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + sagOf(a, b) * 2} ${q.x} ${q.y}`
}

// The story line reads in a thicker red; the shelves hang off the MacBook in a thinner one.
const STORY = new Set(['poster', 'case-file', 'kiit', 'mindwebs', 'imc', 'driveblaze', 'macbook'])
export const isStory = (a: string, b: string) => STORY.has(a) && STORY.has(b)
