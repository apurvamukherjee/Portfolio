/**
 * The hero's evidence board: my story pinned up in one place. The wanted poster in the middle is
 * the origin; string runs from it through school and work to the MacBook, and from the MacBook out
 * to every shelf of projects. Positions are in board units on a 1600 × 1000 board.
 */

import { projects } from './projects'

export const HB_W = 1600
export const HB_H = 1000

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
  | (Base & { kind: 'laptop'; caption: string; photo?: string })
  | (Base & { kind: 'headphones'; caption: string })
  | (Base & { kind: 'mask' })
  | (Base & { kind: 'mothmask' })
  | (Base & { kind: 'tag'; text: string; sub: string })
  | (Base & { kind: 'receipt'; title: string; rows: [string, string][]; total: [string, string] })
  | (Base & { kind: 'lens' })
  | (Base & { kind: 'ball' })
  | (Base & { kind: 'project'; project: string; thumb: string })
  | (Base & { kind: 'tab'; label: string })
  | (Base & { kind: 'card'; title: string; lines: string[]; stamp?: string })
  | (Base & { kind: 'idcard'; rows: [string, string][] })
  | (Base & { kind: 'ticket'; title: string; sub: string; note: string })
  | (Base & { kind: 'note'; text: string; tone: 'yellow' | 'pink' | 'blue'; action?: NoteAction })
  | (Base & { kind: 'bugs' })
  | (Base & { kind: 'ttt' })
  | (Base & { kind: 'photo'; src: string; caption: string; aspect: number })
  | (Base & { kind: 'sticker'; src: string; round?: boolean })
  | (Base & { kind: 'stamp'; text: string })
  | (Base & { kind: 'clipping'; section: string; headline: string; body: string })
  | (Base & { kind: 'blank'; caption: string })
  | (Base & { kind: 'calendar' })

/**
 * The empty photo on the board: the next project, whoever's it turns out to be. Once number 25 is
 * real, raise this and redraw public/assets/board/case-25.webp (its lettering is part of the picture;
 * the drawing is docs/board-room/mural.svg).
 */
export const CASE_NO = 25

const t = (name: string) => `/assets/board/${name.toLowerCase().replace(/ /g, '-')}.${name === 'Redora' ? 'svg' : 'webp'}`

const project = (project: string, x: number, y: number, rot: number, pin: PinColor): BoardItem => ({
  id: project,
  kind: 'project',
  project,
  thumb: t(project),
  x,
  y,
  w: 136,
  rot,
  pin,
})

/**
 * A photo of the real MacBook can go here (a path under /assets/board/). Without one, the board
 * shows the drawing of it: the sky blue M4 MacBook Air.
 */
export const MACBOOK_PHOTO = ''

/** Items with no pin: stickers, stamps and photos that are taped on, and can be dragged about. */
export const LOOSE = new Set(['photo', 'sticker', 'stamp', 'lens', 'ball'])

const PINNED: BoardItem[] = [
  // ── Mac apps, top left
  { id: 'tab-mac', kind: 'tab', label: 'MAC APPS', x: 44, y: 12, w: 112, rot: -6, pin: 'blue' },
  project('Visor', 20, 46, -8, 'red'),
  project('SuperDock', 166, 30, 6, 'yellow'),
  project('Bezel', 314, 56, -5, 'green'),
  project('Komodo', 86, 196, 7, 'blue'),
  project('Redora', 244, 204, -7, 'red'),

  // ── Browser and web tools, top right
  { id: 'tab-web', kind: 'tab', label: 'BROWSER + WEB', x: 1020, y: 14, w: 146, rot: 4, pin: 'red' },
  project('Frost', 996, 50, 6, 'blue'),
  project('Replica', 1152, 36, -5, 'green'),
  project('Parley', 1306, 60, 4, 'yellow'),
  project('Kettle UI', 1238, 206, 7, 'red'),

  // ── Games, right
  { id: 'tab-games', kind: 'tab', label: 'GAMES', x: 1210, y: 352, w: 96, rot: -6, pin: 'yellow' },
  project('Last District', 1160, 384, -6, 'red'),
  project('Voidline', 1306, 372, 7, 'blue'),
  project('AimForge', 1450, 398, -8, 'green'),
  project('Monopolis', 1176, 538, 5, 'yellow'),
  project('Pixelpanic', 1318, 548, -6, 'red'),
  project('KeyStrike', 1456, 552, 8, 'blue'),

  // ── Offline-first apps, bottom left
  { id: 'tab-apps', kind: 'tab', label: 'OFFLINE-FIRST', x: 52, y: 616, w: 138, rot: 5, pin: 'green' },
  project('Spency', 18, 650, 5, 'red'),
  project('Zenith', 164, 666, -7, 'yellow'),
  project('Kiwami', 312, 646, 6, 'blue'),
  project('LifeOS', 70, 812, -6, 'green'),
  project('LearnMo', 222, 826, 5, 'red'),

  // ── Mobile and the lab, bottom right
  { id: 'tab-lab', kind: 'tab', label: 'LAB + MOBILE', x: 1186, y: 742, w: 138, rot: -5, pin: 'blue' },
  project('FitCart', 1036, 812, 5, 'yellow'),
  project('Code Synth', 1178, 782, -5, 'red'),
  project('Kimu', 1318, 802, 6, 'green'),
  project('Gemini Clone', 1452, 836, -7, 'yellow'),

  // ── The story, down the middle
  { id: 'poster', kind: 'poster', x: 655, y: 28, w: 290, rot: -1.5, pin: 'red' },
  {
    id: 'macbook',
    kind: 'laptop',
    x: 948,
    y: 482,
    w: 206,
    rot: 5,
    pin: 'red',
    caption: 'the rig: sky blue M4 Air. everything here gets built on it.',
    photo: MACBOOK_PHOTO || undefined,
  },
  { id: 'headphones', kind: 'headphones', x: 905, y: 700, w: 118, rot: -6, pin: 'green', caption: 'ULT 900, forest grey. always on.' },
  {
    id: 'case-file',
    kind: 'idcard',
    x: 26,
    y: 366,
    w: 262,
    rot: -4,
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
  { id: 'kiit', kind: 'card', x: 306, y: 362, w: 170, rot: 6, pin: 'blue', stamp: '01', title: "KIIT · CSE '26", lines: ['where the code started', 'graduating May 2026'] },
  {
    id: 'mindwebs',
    kind: 'card',
    x: 474,
    y: 270,
    w: 172,
    rot: -6,
    pin: 'green',
    stamp: '02',
    title: 'MIND WEBS VENTURE',
    lines: ["founder's office", '→ intern → full-time', '1 yr 3 mo, same team'],
  },
  { id: 'imc', kind: 'ticket', x: 492, y: 448, w: 160, rot: 7, pin: 'red', title: 'INDIA MOBILE CONGRESS', sub: '2025 · New Delhi', note: '4 days of pitching' },
  { id: 'driveblaze', kind: 'ticket', x: 478, y: 596, w: 160, rot: -6, pin: 'yellow', title: 'DRIVEBLAZE HACKATHON', sub: '2025 · Kolkata', note: 'mentor & judge' },

  // ── Things to play with
  { id: 'ttt', kind: 'ttt', x: 494, y: 736, w: 160, rot: -4, pin: 'blue' },
  { id: 'bugs', kind: 'bugs', x: 1094, y: 208, w: 140, rot: 6, pin: 'green' },
  { id: 'note-k', kind: 'note', x: 950, y: 216, w: 118, rot: 9, pin: 'yellow', tone: 'yellow', text: '⌘K opens everything', action: 'palette' },
  { id: 'note-sudo', kind: 'note', x: 1036, y: 348, w: 112, rot: -8, pin: 'red', tone: 'pink', text: 'type sudo. go on.', action: 'terminal' },
  { id: 'note-notch', kind: 'note', x: 512, y: 52, w: 116, rot: -9, pin: 'green', tone: 'blue', text: 'the notch up top plays music', action: 'notch' },
  { id: 'note-konami', kind: 'note', x: 1462, y: 214, w: 118, rot: 5, pin: 'blue', tone: 'yellow', text: '↑↑↓↓←→←→ B A' },
  { id: 'note-drag', kind: 'note', x: 1460, y: 704, w: 112, rot: -6, pin: 'green', tone: 'pink', text: 'the photos come off. drag them.' },

  // ── Me, off the clock. Taped on, so they can be moved.
  { id: 'me-trek', kind: 'photo', x: 1072, y: 684, w: 116, rot: -9, pin: 'red', src: '/assets/board/me-trek.webp', caption: 'uttarakhand. close call.', aspect: 4 / 5 },
  { id: 'me-hoops', kind: 'photo', x: 372, y: 806, w: 118, rot: 8, pin: 'red', src: '/assets/board/me-hoops.webp', caption: 'after hours', aspect: 1 },
  { id: 'me-grad', kind: 'photo', x: 330, y: 470, w: 108, rot: -5, pin: 'red', src: '/assets/board/me-grad.webp', caption: 'made it.', aspect: 3 / 4 },
  { id: 'me-sticker', kind: 'sticker', x: 1530, y: 290, w: 62, rot: 10, pin: 'red', src: '/assets/board/me-sticker.webp' },
  { id: 'st-superdock', kind: 'sticker', x: 430, y: 186, w: 44, rot: -14, pin: 'red', src: '/assets/projects/logos/superdock.webp', round: true },
  { id: 'st-visor', kind: 'sticker', x: 14, y: 168, w: 44, rot: 12, pin: 'red', src: '/assets/projects/logos/visor.png', round: true },
  { id: 'st-frost', kind: 'sticker', x: 1148, y: 172, w: 42, rot: -10, pin: 'red', src: '/assets/projects/logos/frost.webp', round: true },
  { id: 'st-voidline', kind: 'sticker', x: 1414, y: 340, w: 44, rot: 14, pin: 'red', src: '/assets/projects/logos/voidline.webp', round: true },
  { id: 'st-monopolis', kind: 'sticker', x: 1124, y: 682, w: 44, rot: -8, pin: 'red', src: '/assets/projects/logos/monopolis.svg', round: true },
  { id: 'st-spency', kind: 'sticker', x: 268, y: 612, w: 42, rot: 10, pin: 'red', src: '/assets/projects/logos/spency.png', round: true },

  // ── Odds and ends: the mask hung up top right, the bike key, a receipt, a lens and a balled-up v1
  { id: 'mask', kind: 'mask', x: 1418, y: 14, w: 146, rot: 5, pin: 'red' },
  // Tucked in the bottom left corner: a paper moth mask. Wake it and the moths come out.
  { id: 'mothmask', kind: 'mothmask', x: 6, y: 846, w: 78, rot: -7, pin: 'yellow' },
  { id: 'key-tag', kind: 'tag', x: 960, y: 346, w: 62, rot: -9, pin: 'yellow', text: 'CBR250R', sub: 'stage 2' },
  {
    id: 'receipt',
    kind: 'receipt',
    x: 606,
    y: 600,
    w: 98,
    rot: 7,
    pin: 'blue',
    title: 'NIGHT SHIFT',
    rows: [
      ['git push', '×42'],
      ['npm i', '4m 12s'],
      ['conflicts', '3'],
      ['bugs', '5'],
    ],
    total: ['TOTAL', 'shipped'],
  },
  { id: 'lens', kind: 'lens', x: 252, y: 538, w: 96, rot: -24, pin: 'red' },
  { id: 'ball', kind: 'ball', x: 604, y: 944, w: 46, rot: 0, pin: 'red' },

  // ── Stamps and a clipping
  { id: 'stamp-shipped', kind: 'stamp', x: 196, y: 128, w: 120, rot: -16, pin: 'red', text: 'SHIPPED' },
  { id: 'stamp-open', kind: 'stamp', x: 176, y: 548, w: 124, rot: 8, pin: 'red', text: 'CASE OPEN' },
  { id: 'stamp-wip', kind: 'stamp', x: 1340, y: 700, w: 116, rot: -12, pin: 'red', text: 'IN THE LAB' },

  // ── The paper's been following the case. Every line in these is true; the headlines enjoy it a bit.
  {
    id: 'clip-count',
    kind: 'clipping',
    x: 1206,
    y: 906,
    w: 214,
    rot: 2,
    pin: 'yellow',
    section: 'THE DAILY COMMIT',
    headline: `"One small side project." There are ${projects.length}.`,
    body: 'Mac apps, games, browser tools, phone apps and a lab out the back. The suspect has asked for one more.',
  },
  {
    id: 'clip-dock',
    kind: 'clipping',
    x: 396,
    y: 112,
    w: 122,
    rot: -5,
    pin: 'blue',
    section: 'HOUSING',
    headline: '57 widgets found living in one Dock',
    body: 'SuperDock follows the Mac Dock as it grows and hides when it hides. No account, no analytics, no paid tier.',
  },
  {
    id: 'clip-notch',
    kind: 'clipping',
    x: 960,
    y: 82,
    w: 108,
    rot: -4,
    pin: 'red',
    section: 'JOBS',
    headline: 'Notch gets a job',
    body: 'Once a dead black bar, it now plays the music and keeps the calendar. Visor is on its 39th build.',
  },
  {
    id: 'clip-calder',
    kind: 'clipping',
    x: 1296,
    y: 466,
    w: 168,
    rot: 3,
    pin: 'green',
    section: 'PORT CALDER',
    headline: 'Whole district loses power. Players thrilled.',
    body: 'Winter 1994, nine city blocks, seven story missions. The entire place is made in code and opens in a browser tab.',
  },
  { id: 'calendar', kind: 'calendar', x: 566, y: 158, w: 78, rot: 4, pin: 'red' },

  // ── The one that isn't there. Its string goes off the board and into my pocket.
  { id: 'n25', kind: 'blank', x: 916, y: 858, w: 106, rot: -4, pin: 'red', caption: `no. ${CASE_NO}` },
]

/** A small fixed jitter per item, from its id, so the board looks pinned up by hand. */
function wobble(id: string, salt: number) {
  let h = 2166136261 ^ salt
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return ((h >>> 0) % 2001) / 1000 - 1
}

const STEADY = new Set(['poster', 'macbook', 'headphones', 'mask', 'mothmask', 'n25'])

/** Every item, nudged a few units off its spot and tilt, and projects a little uneven in size. */
export const BOARD_ITEMS: BoardItem[] = PINNED.map((item) => {
  if (STEADY.has(item.id)) return item
  const w = item.kind === 'project' ? Math.round(item.w + wobble(item.id, 4) * 9) : item.w
  return {
    ...item,
    x: Math.round(item.x + wobble(item.id, 1) * 9),
    y: Math.round(item.y + wobble(item.id, 2) * 9),
    rot: +(item.rot + wobble(item.id, 3) * 2.6).toFixed(1),
    w,
  }
})

/** String from pin to pin: the story line first, then the MacBook out to every shelf. */
export const BOARD_STRINGS: [string, string][] = [
  ['poster', 'case-file'],
  ['poster', 'kiit'],
  ['kiit', 'mindwebs'],
  ['kiit', 'me-grad'],
  ['mindwebs', 'imc'],
  ['imc', 'driveblaze'],
  ['poster', 'macbook'],
  ['macbook', 'headphones'],
  ['macbook', 'key-tag'],
  ['driveblaze', 'receipt'],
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

/** The loose string: from the empty photo to the pocket of whoever is standing in front of the board. */
export const POCKET = 'n25~pocket'

// ── The case ─────────────────────────────────────────────────────────────────────────────────
// Under the purple torch the board asks four questions. Each answer is one number wheel on the
// evidence box, and each can be counted off the board itself, so the code follows the projects.

const onShelf = (category: string) => projects.filter((p) => p.category === category).length

export interface Question {
  mark: string
  ask: string
  answer: number
  x: number
  y: number
  rot: number
}

export const QUESTIONS: Question[] = [
  { mark: 'I', ask: 'count the games', answer: onShelf('games'), x: 1168, y: 520, rot: -4 },
  { mark: 'II', ask: 'days he pitched in delhi', answer: 4, x: 330, y: 592, rot: 3 },
  { mark: 'III', ask: 'count the mac apps', answer: onShelf('mac'), x: 74, y: 346, rot: -3 },
  { mark: 'IIII', ask: 'bugs he let in', answer: 5, x: 1010, y: 336, rot: 5 },
]

export const CASE_CODE = QUESTIONS.map((q) => q.answer)

/** Written on the photos in ink that only shows under the purple torch. All from the projects themselves. */
export const HIDDEN_INK: Record<string, string> = {
  Visor: '39 builds in',
  SuperDock: '57 widgets',
  Bezel: '0.0% cpu',
  Komodo: 'the list is the timer',
  Redora: 'still being written',
  Frost: 'covers tilt in 3D',
  Replica: 'no sign-in at all',
  Parley: '100,000 messages',
  'Kettle UI': '21 parts',
  'Last District': 'nine blocks, no bought assets',
  Voidline: 'all made in code',
  AimForge: 'zero audio files',
  Monopolis: '99 tests',
  Pixelpanic: '7 chaos modes',
  KeyStrike: 'the songs are synthesized',
  Spency: 'one number a day',
  Zenith: '84 badges',
  Kiwami: 'works with the wifi off',
  LifeOS: 'nine trackers in one',
  LearnMo: 'draws its own map',
  FitCart: '52 weeks of meals',
  'Code Synth': 'code goes in, music comes out',
  Kimu: 'an early one',
  'Gemini Clone': 'an early one',
}

/** Print so small that only the magnifying glass can read it. */
export const MICROPRINT: { x: number; y: number; rot?: number; text: string }[] = [
  { x: 700, y: 560, rot: -1.5, text: 'reward: he will reply to your message' },
  { x: 60, y: 548, rot: -4, text: 'file 1 of 1. there is only one of him' },
  { x: 962, y: 640, rot: 5, text: 'yes, this board is on that screen. and on that one.' },
  { x: 1440, y: 196, rot: 5, text: 'nobody you know' },
  { x: 14, y: 938, rot: -7, text: 'do not wake them' },
  { x: 604, y: 994, text: 'v1. we do not talk about v1' },
  { x: 612, y: 752, rot: 7, text: 'paid in chai' },
  { x: 500, y: 536, rot: 7, text: 'four days. remember that' },
  { x: 1100, y: 316, rot: 6, text: 'one is by the games. one is hiding at the bottom' },
  { x: 926, y: 984, rot: -4, text: 'this spot is taken. by you' },
  { x: 508, y: 954, rot: -4, text: 'it can be beaten. start in a corner' },
  { x: 1224, y: 1000, rot: 2, text: 'corrections: there may be more by the time you read this' },
  { x: 1476, y: 806, rot: -6, text: 'go on, make a mess' },
  { x: 570, y: 252, rot: 4, text: 'this is today, by the way' },
]

/** Five bugs hide on the board, in board units. Squash them all for a surprise. */
export const BOARD_BUGS: { x: number; y: number; rot: number }[] = [
  { x: 172, y: 182, rot: 30 },
  { x: 460, y: 574, rot: -40 },
  { x: 1300, y: 336, rot: 110 },
  { x: 1150, y: 980, rot: 200 },
  { x: 1578, y: 500, rot: -80 },
]
