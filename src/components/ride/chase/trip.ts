import { CHAPTERS, type Chapter } from '../route'
import type { Kind } from './traffic'

/** The same way he always takes, in metres from the front door: what he passes, and whom. */

/** The Maidan: grass on both sides. */
export const GREEN: [number, number] = [565, 1035]
/** Where the last tram crosses, and where he waits for it. */
export const CROSSING = 1268
export const STOP_LINE = CROSSING - 12.4
/** From here the river is on his left. */
export const RIVER_FROM = 1440
/** Howrah Bridge, all 705 metres of it. Its deck comes in plates. */
export const BRIDGE: [number, number] = [2165, 2870]
export const PLATE = 28.2
export const PHOTO = 2560
/** Where the road runs out behind the camera. */
export const OVER = BRIDGE[1]

const FROM = [0, 80, GREEN[0], GREEN[1], RIVER_FROM, BRIDGE[0]]
/** Where each place looks best, for those who take the ride as a set of pictures. */
const VIEW = [6, 212, 706, 1222, 1790, 2452]
export const PLACES: Chapter[] = CHAPTERS.map((c, i) => ({ ...c, from: FROM[i], view: VIEW[i] }))
export const placeAt = (s: number) => {
  let i = PLACES.length - 1
  while (i > 0 && s < PLACES[i].from) i--
  return i
}

/** Somebody he will catch up with about here. The lanes are -3.5, 0 and 3.5; the far side of the road comes towards him. */
export interface Meeting {
  at: number
  kind: Exclude<Kind, 'tram'>
  side: number
  /** Metres a second, minus when they come towards him. */
  v: number
}
const LEFT = -3.5, MID = 0, RIGHT = 3.5, FAR = 8.95, NEAR = 12.5
export const MEETINGS: Meeting[] = [
  { at: 70, kind: 'taxi', side: LEFT, v: 8 },
  { at: 130, kind: 'bus', side: NEAR, v: -9 },
  { at: 175, kind: 'auto', side: RIGHT, v: 8 },
  { at: 235, kind: 'taxi', side: FAR, v: -12 },
  { at: 300, kind: 'bus', side: LEFT, v: 10 },
  { at: 350, kind: 'auto', side: NEAR, v: -8 },
  { at: 400, kind: 'taxi', side: MID, v: 12 },
  { at: 470, kind: 'taxi', side: NEAR, v: -12 },
  { at: 520, kind: 'auto', side: LEFT, v: 8 },
  { at: 640, kind: 'taxi', side: RIGHT, v: 13 },
  { at: 700, kind: 'taxi', side: FAR, v: -14 },
  { at: 790, kind: 'auto', side: MID, v: 9 },
  { at: 850, kind: 'bus', side: NEAR, v: -11 },
  { at: 925, kind: 'taxi', side: LEFT, v: 13 },
  { at: 1010, kind: 'taxi', side: FAR, v: -12 },
  { at: 1400, kind: 'taxi', side: RIGHT, v: 11 },
  { at: 1455, kind: 'bus', side: NEAR, v: -9 },
  { at: 1530, kind: 'auto', side: LEFT, v: 8 },
  { at: 1610, kind: 'taxi', side: FAR, v: -13 },
  { at: 1690, kind: 'bus', side: MID, v: 11 },
  { at: 1800, kind: 'auto', side: NEAR, v: -8 },
  { at: 1880, kind: 'taxi', side: RIGHT, v: 13 },
  { at: 1990, kind: 'taxi', side: NEAR, v: -13 },
  { at: 2075, kind: 'auto', side: LEFT, v: 9 },
  { at: 2230, kind: 'taxi', side: MID, v: 13 },
  { at: 2290, kind: 'bus', side: NEAR, v: -10 },
  { at: 2370, kind: 'bus', side: LEFT, v: 12 },
  { at: 2450, kind: 'taxi', side: FAR, v: -13 },
  { at: 2520, kind: 'taxi', side: RIGHT, v: 14 },
  { at: 2640, kind: 'taxi', side: NEAR, v: -13 },
  { at: 2720, kind: 'auto', side: LEFT, v: 9 },
]
