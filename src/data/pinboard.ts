/**
 * The pinboard below the library: the tools and products I use and make, pinned to one board and tied
 * together with string. Positions are in board units on a 1400 × 880 board; the board scales them.
 */

export const BOARD_W = 1400
export const BOARD_H = 880

export type PinColor = 'red' | 'yellow' | 'blue' | 'green'

interface Base {
  id: string
  /** Top-left corner and width, in board units. */
  x: number
  y: number
  w: number
  /** Degrees. */
  rot: number
  pin: PinColor
  /** Library book this item opens, by project name. */
  project?: string
}

export type PinItem =
  | (Base & { kind: 'photo'; image: string; caption: string; tag?: string })
  | (Base & { kind: 'laptop'; caption: string; tag?: string })
  | (Base & { kind: 'poster'; image: string; name: string; wantedFor: string; reward: string })
  | (Base & { kind: 'printout'; image?: string; title: string; lines: string[] })
  | (Base & { kind: 'note'; text: string; tone: 'yellow' | 'pink' | 'blue' })
  | (Base & { kind: 'receipt'; title: string; rows: [string, string][]; total: [string, string] })
  | (Base & { kind: 'clipboard'; title: string; rows: [string, string][] })

export const PIN_ITEMS: PinItem[] = [
  { id: 'macbook', kind: 'laptop', x: 560, y: 300, w: 290, rot: -2, pin: 'red', caption: 'MacBook. the rig.', tag: 'EXHIBIT A' },
  { id: 'built-here', kind: 'note', x: 610, y: 600, w: 170, rot: 4, pin: 'yellow', tone: 'yellow', text: 'every pin on this board gets built on that machine ↑' },

  { id: 'visor', kind: 'photo', project: 'Visor', x: 70, y: 60, w: 240, rot: -4, pin: 'red', image: '/assets/projects/visor/home.webp', caption: 'Visor: the notch, finally useful', tag: 'B' },
  {
    id: 'superdock',
    kind: 'printout',
    project: 'SuperDock',
    x: 345,
    y: 36,
    w: 310,
    rot: 2,
    pin: 'blue',
    image: '/assets/projects/superdock/bar.webp',
    title: 'SuperDock',
    lines: ['a bar that rides on the Dock', '57 widgets · 4 bar styles', 'AI limits + coding agents', 'no account. no paid tier.'],
  },
  {
    id: 'bezel',
    kind: 'poster',
    project: 'Bezel',
    x: 60,
    y: 380,
    w: 215,
    rot: 3,
    pin: 'green',
    image: '/assets/projects/bezel/volume.webp',
    name: 'BEZEL',
    wantedFor: 'turning the trackpad edges into controls',
    reward: '0.0% idle CPU',
  },
  {
    id: 'redora',
    kind: 'poster',
    project: 'Redora',
    x: 318,
    y: 268,
    w: 200,
    rot: -5,
    pin: 'red',
    image: '/assets/projects/redora/cover.svg',
    name: 'REDORA',
    wantedFor: 'a better way to read books on a Mac',
    reward: 'in the making',
  },
  { id: 'komodo', kind: 'photo', project: 'Komodo', x: 300, y: 560, w: 235, rot: -3, pin: 'yellow', image: '/assets/projects/komodo/board.webp', caption: 'Komodo: to-do that turns into a timer', tag: 'C' },
  { id: 'mac-note', kind: 'note', x: 34, y: 262, w: 150, rot: -7, pin: 'blue', tone: 'pink', text: 'mac apps. free + open source, all of them' },

  { id: 'frost', kind: 'photo', project: 'Frost', x: 900, y: 64, w: 255, rot: 3, pin: 'red', image: '/assets/projects/frost/player.webp', caption: 'Frost: YouTube Music, made Mac-like', tag: 'D' },
  { id: 'music-note', kind: 'note', x: 1150, y: 18, w: 140, rot: 6, pin: 'green', tone: 'blue', text: 'music, but nicer →' },
  { id: 'replica', kind: 'photo', project: 'Replica', x: 1168, y: 140, w: 205, rot: -4, pin: 'yellow', image: '/assets/projects/replica/app.webp', caption: 'Replica: playlists → Apple Music', tag: 'E' },
  { id: 'web-note', kind: 'note', x: 870, y: 318, w: 150, rot: -3, pin: 'red', tone: 'yellow', text: 'these live in the browser' },
  {
    id: 'parley',
    kind: 'printout',
    project: 'Parley',
    x: 1010,
    y: 380,
    w: 290,
    rot: 2,
    pin: 'blue',
    image: '/assets/projects/parley/dark.webp',
    title: 'Parley',
    lines: ['chat exports, read like a messenger', 'search · edit · merge · export', 'never leaves your device'],
  },
  {
    id: 'receipt',
    kind: 'receipt',
    x: 830,
    y: 590,
    w: 200,
    rot: 4,
    pin: 'green',
    title: 'COST TO USE',
    rows: [
      ['Visor', '$0.00'],
      ['SuperDock', '$0.00'],
      ['Bezel', '$0.00'],
      ['Komodo', '$0.00'],
      ['Frost', '$0.00'],
      ['Replica', '$0.00'],
      ['Parley', '$0.00'],
    ],
    total: ['TOTAL', '$0.00'],
  },
  {
    id: 'case-file',
    kind: 'clipboard',
    x: 1110,
    y: 600,
    w: 250,
    rot: -1,
    pin: 'red',
    title: 'CASE FILE: TOOLS',
    rows: [
      ['Visor', 'shipped'],
      ['SuperDock', 'shipped'],
      ['Bezel', 'shipped'],
      ['Komodo', 'shipped'],
      ['Frost', 'shipped'],
      ['Replica', 'live'],
      ['Parley', 'live'],
      ['Redora', 'in the making'],
    ],
  },
]

/** String between two items' pins. */
export const PIN_STRINGS: [string, string][] = [
  ['macbook', 'visor'],
  ['macbook', 'superdock'],
  ['macbook', 'bezel'],
  ['macbook', 'redora'],
  ['macbook', 'komodo'],
  ['macbook', 'frost'],
  ['macbook', 'parley'],
  ['macbook', 'built-here'],
  ['visor', 'superdock'],
  ['visor', 'bezel'],
  ['mac-note', 'visor'],
  ['mac-note', 'bezel'],
  ['frost', 'replica'],
  ['frost', 'music-note'],
  ['replica', 'parley'],
  ['web-note', 'frost'],
  ['web-note', 'parley'],
  ['receipt', 'case-file'],
  ['case-file', 'parley'],
]
