import type { Meeting } from './ride'
import type { Air } from './art/sky'

/**
 * The way he takes, off the map on the evidence board: Park Street, the Maidan, the Esplanade, the
 * river, the bridge. Everything stands where he meets it: `at` is how far he has ridden when it is in the
 * middle of the picture, whatever layer it is on.
 */

export type ChapterId = 'street' | 'park' | 'maidan' | 'esplanade' | 'strand' | 'bridge'

export interface Chapter {
  id: ChapterId
  from: number
  /** What the clock says. */
  time: string
  place: string
  /** What whoever is following him writes down. */
  note: string
  air: Air
  /** Where the picture is best, for those who take it as a set of stops. */
  view: number
}

export const BRIDGE_AT = 46000
export const BRIDGE_LONG = 16000
/** Half way over, with the moon behind him. */
export const PHOTO_AT = BRIDGE_AT + BRIDGE_LONG / 2

export const CHAPTERS: Chapter[] = [
  {
    id: 'street',
    from: 0,
    time: '1:58 AM',
    place: 'The front door',
    note: 'He is out. Black bike, black helmet, no hurry. Stay with him.',
    air: { top: '#0a0814', mid: '#231535', low: '#6b2f3f', haze: '#4a2440' },
    view: 0,
  },
  {
    id: 'park',
    from: 1900,
    time: '2:04 AM',
    place: 'Park Street',
    note: 'Every sign on this road is something he made.',
    air: { top: '#0c0820', mid: '#321545', low: '#8a2f5c', haze: '#5c2350' },
    view: 5300,
  },
  {
    id: 'maidan',
    from: 13200,
    time: '2:13 AM',
    place: 'The Maidan',
    note: 'No signal, no crowd. Only the old marble one sees him pass.',
    air: { top: '#060a18', mid: '#122238', low: '#2c5563', haze: '#1d3a4c' },
    view: 18900,
  },
  {
    id: 'esplanade',
    from: 24000,
    time: '2:21 AM',
    place: 'Esplanade',
    note: 'The last tram knows him. The tram says nothing.',
    air: { top: '#120a14', mid: '#3a1c2c', low: '#a8552c', haze: '#63322f' },
    view: 28300,
  },
  {
    id: 'strand',
    from: 34600,
    time: '2:30 AM',
    place: 'The river',
    note: 'There it is. This is what he came out for.',
    air: { top: '#080818', mid: '#1c1a40', low: '#5a3f78', haze: '#33295a' },
    view: 41000,
  },
  {
    id: 'bridge',
    from: BRIDGE_AT,
    time: '2:38 AM',
    place: 'Howrah Bridge',
    note: 'Not one nut or bolt in it. All rivets. Get the camera ready.',
    air: { top: '#070816', mid: '#1b2348', low: '#66507f', haze: '#38356a' },
    view: PHOTO_AT,
  },
]

export const chapterAt = (x: number) => {
  let i = CHAPTERS.length - 1
  while (i > 0 && x < CHAPTERS[i].from) i--
  return i
}

export interface Placed {
  at: number
  what: string
  /** Up (-) or down from the layer's own ground. */
  y?: number
  scale?: number
  flip?: boolean
}

/** The street wall, house against house, from `from` on. */
export const WALLS: { from: number; houses: string[] }[] = [
  { from: -900, houses: ['oldHouse', 'home', 'kettle', 'keystrike', 'redora', 'cinema', 'zenith', 'hotel', 'oldHouse', 'monopolis', 'kettle', 'redora'] },
  { from: 23600, houses: ['monopolis', 'hotel', 'market', 'oldHouse', 'cinema', 'kettle', 'zenith', 'keystrike', 'redora', 'oldHouse', 'hotel'] },
]

const every = (from: number, to: number, step: number, what: string, more: Partial<Placed> = {}): Placed[] =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => ({ at: from + i * step, what, ...more }))

/** On the pavement. */
export const PAVEMENT: Placed[] = [
  ...every(620, 12400, 1180, 'lamp'),
  { at: -520, what: 'letterBox' },
  { at: 980, what: 'walker' },
  { at: 2500, what: 'teaStall' },
  { at: 3600, what: 'dog' },
  { at: 4700, what: 'couple' },
  { at: 5900, what: 'letterBox' },
  { at: 7000, what: 'visorBoard' },
  { at: 8350, what: 'frostCart' },
  { at: 9500, what: 'walker' },
  { at: 10650, what: 'teaStall' },
  { at: 11900, what: 'dog' },
  // The green
  ...every(13200, 23200, 400, 'fence'),
  { at: 13500, what: 'tree' },
  { at: 14700, what: 'tree', scale: 0.86, flip: true },
  { at: 16100, what: 'balloonStall' },
  { at: 17100, what: 'lamp' },
  { at: 19700, what: 'lamp' },
  { at: 20700, what: 'tree', flip: true },
  { at: 21500, what: 'frostCart' },
  { at: 22300, what: 'tree', scale: 1.1 },
  { at: 23300, what: 'tree', scale: 0.8 },
  // Under the wires
  ...every(24000, 34000, 1250, 'wirePole'),
  { at: 24700, what: 'walker' },
  { at: 25800, what: 'teaStall' },
  { at: 27100, what: 'dog' },
  { at: 28500, what: 'couple' },
  { at: 29700, what: 'lifeBoard' },
  { at: 31000, what: 'letterBox' },
  { at: 32100, what: 'teaStall' },
  { at: 33400, what: 'walker' },
  // Along the water
  ...every(34900, 45600, 480, 'parapet'),
  ...every(35300, 42800, 1500, 'lamp'),
  { at: 36300, what: 'couple' },
  { at: 38100, what: 'dog' },
  { at: 39600, what: 'teaStall' },
  { at: 42500, what: 'walker' },
  { at: 43300, what: 'flowerStall' },
  { at: 43900, what: 'flowerStall' },
  { at: 44500, what: 'flowerStall' },
  { at: 45100, what: 'flowerStall' },
]

/** Further off, each at its own distance. `depth` is how much of his speed it moves at. */
export const SIGHTS: (Placed & { depth: number })[] = [
  { at: 18900, what: 'victoria', depth: 0.26, y: -62 },
  { at: 24600, what: 'minar', depth: 0.3, y: -40 },
  { at: 41200, what: 'howrah', depth: 0.135, y: -128, scale: 0.94 },
  { at: 36600, what: 'boat', depth: 0.34, y: -92 },
  { at: 40400, what: 'boat', depth: 0.3, y: -112, scale: 0.8, flip: true },
  { at: 38600, what: 'ferry', depth: 0.26, y: -112, scale: 0.72 },
  { at: 52300, what: 'boat', depth: 0.22, y: -96, scale: 0.7 },
  { at: 54600, what: 'ferry', depth: 0.16, y: -112, scale: 0.5 },
  { at: 57400, what: 'station', depth: 0.1, y: -150, scale: 0.6 },
]

export const MEETINGS: Meeting[] = [
  { at: 2900, kind: 'taxi', lane: 0, v: 330 },
  { at: 5000, kind: 'rickshaw', lane: 1, v: 120 },
  { at: 7600, kind: 'bus', lane: 0, v: 340 },
  { at: 9900, kind: 'auto', lane: 1, v: 330 },
  { at: 12000, kind: 'taxi', lane: 0, v: 380 },
  { at: 15200, kind: 'auto', lane: 1, v: 330 },
  { at: 21200, kind: 'taxi', lane: 0, v: 400 },
  { at: 26000, kind: 'tram', lane: 0, v: 260 },
  { at: 28600, kind: 'rickshaw', lane: 1, v: 120 },
  { at: 30400, kind: 'taxi', lane: 0, v: 380 },
  { at: 32200, kind: 'tram', lane: 0, v: 200 },
  { at: 35700, kind: 'auto', lane: 1, v: 340 },
  { at: 37600, kind: 'flowerVan', lane: 1, v: 140 },
  { at: 42800, kind: 'flowerVan', lane: 1, v: 140 },
  { at: 47400, kind: 'bus', lane: 0, v: 380 },
  { at: 49700, kind: 'taxi', lane: 0, v: 420 },
]

/** Where the tram has its rails. */
export const RAILS = [23600, 34400]
/** Where there is water beyond the pavement instead of houses. */
export const RIVER = [34300, Infinity]
export const GREEN = [13000, 23500]
