/**
 * The hero's evidence board: my story pinned up in one place. The wanted poster in the middle is
 * the origin; string runs from it through school and work to the MacBook, and from the MacBook out
 * to every shelf of projects. Positions are in board units on a 1600 × 900 board.
 */

export const HB_W = 1600
export const HB_H = 900

export type PinColor = 'red' | 'yellow' | 'blue' | 'green'
export type NoteAction = 'palette' | 'terminal' | 'notch'

interface Base {
  id: string
  x: number
  y: number
  w: number
  rot: number
  pin: PinColor
}

export type BoardItem =
  | (Base & { kind: 'poster' })
  | (Base & { kind: 'laptop'; caption: string })
  | (Base & { kind: 'project'; project: string; thumb: string })
  | (Base & { kind: 'tab'; label: string })
  | (Base & { kind: 'card'; title: string; lines: string[]; stamp?: string })
  | (Base & { kind: 'idcard'; rows: [string, string][] })
  | (Base & { kind: 'ticket'; title: string; sub: string; note: string })
  | (Base & { kind: 'note'; text: string; tone: 'yellow' | 'pink' | 'blue'; action?: NoteAction })
  | (Base & { kind: 'bugs' })
  | (Base & { kind: 'ttt' })

const t = (name: string) => `/assets/board/${name.toLowerCase().replace(/ /g, '-')}.${name === 'Redora' ? 'svg' : 'webp'}`

const project = (project: string, x: number, y: number, rot: number, pin: PinColor): BoardItem => ({
  id: project,
  kind: 'project',
  project,
  thumb: t(project),
  x,
  y,
  w: 150,
  rot,
  pin,
})

export const BOARD_ITEMS: BoardItem[] = [
  // ── Mac apps, top left
  { id: 'tab-mac', kind: 'tab', label: 'MAC APPS', x: 58, y: 18, w: 120, rot: -2, pin: 'blue' },
  project('Visor', 40, 52, -4, 'red'),
  project('SuperDock', 205, 42, 3, 'yellow'),
  project('Bezel', 370, 60, -2, 'green'),
  project('Komodo', 120, 205, 2, 'blue'),
  project('Redora', 285, 215, -3, 'red'),

  // ── Browser and web tools, top right
  { id: 'tab-web', kind: 'tab', label: 'BROWSER + WEB', x: 1012, y: 18, w: 150, rot: 2, pin: 'red' },
  project('Frost', 1000, 52, 3, 'blue'),
  project('Replica', 1165, 42, -3, 'green'),
  project('Parley', 1330, 58, 2, 'yellow'),
  project('Kettle UI', 1250, 205, 3, 'red'),

  // ── Games, right
  { id: 'tab-games', kind: 'tab', label: 'GAMES', x: 1196, y: 334, w: 100, rot: -3, pin: 'yellow' },
  project('Last District', 1158, 366, -2, 'red'),
  project('Voidline', 1300, 356, 3, 'blue'),
  project('AimForge', 1440, 372, -3, 'green'),
  project('Monopolis', 1168, 518, 2, 'yellow'),
  project('Pixelpanic', 1310, 526, -2, 'red'),
  project('KeyStrike', 1442, 512, 3, 'blue'),

  // ── Offline-first apps, bottom left
  { id: 'tab-apps', kind: 'tab', label: 'OFFLINE-FIRST', x: 60, y: 556, w: 140, rot: 2, pin: 'green' },
  project('Spency', 34, 590, 2, 'red'),
  project('Zenith', 182, 604, -3, 'yellow'),
  project('Kiwami', 330, 588, 3, 'blue'),
  project('LifeOS', 100, 742, -2, 'green'),
  project('LearnMo', 258, 748, 2, 'red'),

  // ── Mobile and the lab, bottom right
  { id: 'tab-lab', kind: 'tab', label: 'LAB + MOBILE', x: 1196, y: 690, w: 140, rot: -2, pin: 'blue' },
  project('FitCart', 1010, 728, 2, 'yellow'),
  project('Code Synth', 1160, 724, -2, 'red'),
  project('Kimu', 1306, 740, 3, 'green'),
  project('Gemini Clone', 1444, 716, -3, 'yellow'),

  // ── The story, down the middle
  { id: 'poster', kind: 'poster', x: 655, y: 28, w: 290, rot: -1, pin: 'red' },
  { id: 'macbook', kind: 'laptop', x: 948, y: 478, w: 210, rot: 3, pin: 'red', caption: 'the rig. everything here gets built on it.' },
  {
    id: 'case-file',
    kind: 'idcard',
    x: 36,
    y: 366,
    w: 262,
    rot: -1,
    pin: 'yellow',
    rows: [
      ['NAME', 'Apurva Mukherjee'],
      ['ROLE', 'Engineer, Mind Webs'],
      ['BASE', 'Kolkata, IN'],
      ['EDU', "CSE, KIIT '26"],
      ['STACK', 'React, RN, Node, Mongo'],
      ['RIDE', 'Honda CBR250R, Stage 2'],
    ],
  },
  { id: 'kiit', kind: 'card', x: 318, y: 372, w: 170, rot: 3, pin: 'blue', stamp: '01', title: "KIIT · CSE '26", lines: ['where the code started', 'graduating May 2026'] },
  {
    id: 'mindwebs',
    kind: 'card',
    x: 470,
    y: 236,
    w: 172,
    rot: -3,
    pin: 'green',
    stamp: '02',
    title: 'MIND WEBS VENTURE',
    lines: ["founder's office", '→ intern → full-time', '1 yr 3 mo, same team'],
  },
  { id: 'imc', kind: 'ticket', x: 486, y: 420, w: 160, rot: 4, pin: 'red', title: 'INDIA MOBILE CONGRESS', sub: '2025 · New Delhi', note: '4 days of pitching' },
  { id: 'driveblaze', kind: 'ticket', x: 488, y: 560, w: 160, rot: -3, pin: 'yellow', title: 'DRIVEBLAZE HACKATHON', sub: '2025 · Kolkata', note: 'mentor & judge' },

  // ── Things to play with
  { id: 'ttt', kind: 'ttt', x: 494, y: 672, w: 160, rot: -2, pin: 'blue' },
  { id: 'bugs', kind: 'bugs', x: 1092, y: 214, w: 140, rot: 3, pin: 'green' },
  { id: 'note-k', kind: 'note', x: 954, y: 214, w: 118, rot: 6, pin: 'yellow', tone: 'yellow', text: '⌘K opens everything', action: 'palette' },
  { id: 'note-sudo', kind: 'note', x: 1040, y: 340, w: 112, rot: -5, pin: 'red', tone: 'pink', text: 'type sudo. go on.', action: 'terminal' },
  { id: 'note-notch', kind: 'note', x: 528, y: 66, w: 118, rot: -4, pin: 'green', tone: 'blue', text: 'the notch up top plays music', action: 'notch' },
  { id: 'note-konami', kind: 'note', x: 1452, y: 206, w: 118, rot: 2, pin: 'blue', tone: 'yellow', text: '↑↑↓↓←→←→ B A' },
]

/** String from pin to pin: the story line first, then the MacBook out to every shelf. */
export const BOARD_STRINGS: [string, string][] = [
  ['poster', 'case-file'],
  ['poster', 'kiit'],
  ['kiit', 'mindwebs'],
  ['mindwebs', 'imc'],
  ['imc', 'driveblaze'],
  ['poster', 'macbook'],
  ['macbook', 'tab-mac'],
  ['macbook', 'tab-web'],
  ['macbook', 'tab-games'],
  ['macbook', 'tab-apps'],
  ['macbook', 'tab-lab'],
  ['tab-mac', 'Visor'],
  ['tab-mac', 'SuperDock'],
  ['tab-mac', 'Bezel'],
  ['tab-mac', 'Komodo'],
  ['tab-mac', 'Redora'],
  ['tab-web', 'Frost'],
  ['tab-web', 'Replica'],
  ['tab-web', 'Parley'],
  ['tab-web', 'Kettle UI'],
  ['tab-games', 'Last District'],
  ['tab-games', 'Voidline'],
  ['tab-games', 'AimForge'],
  ['tab-games', 'Monopolis'],
  ['tab-games', 'Pixelpanic'],
  ['tab-games', 'KeyStrike'],
  ['tab-apps', 'Spency'],
  ['tab-apps', 'Zenith'],
  ['tab-apps', 'Kiwami'],
  ['tab-apps', 'LifeOS'],
  ['tab-apps', 'LearnMo'],
  ['tab-lab', 'FitCart'],
  ['tab-lab', 'Code Synth'],
  ['tab-lab', 'Kimu'],
  ['tab-lab', 'Gemini Clone'],
  ['Voidline', 'AimForge'],
]

/** Five bugs hide on the board, in board units. Squash them all for a surprise. */
export const BOARD_BUGS: { x: number; y: number; rot: number }[] = [
  { x: 186, y: 182, rot: 30 },
  { x: 470, y: 540, rot: -40 },
  { x: 1302, y: 318, rot: 110 },
  { x: 1140, y: 878, rot: 200 },
  { x: 1560, y: 470, rot: -80 },
]
