import { projects } from '../../data/projects'

/**
 * The page is one building, cut open, on one night. The case starts on the top floor at the evidence
 * board, and the red string from my pocket runs down through every ceiling to the darkroom at the
 * bottom. Each section of the site is a floor.
 */
export interface Floor {
  /** Section id, as the menu and links know it. */
  id: string
  /** What the lift calls it. */
  no: string
  /** The menu's name for the section. */
  tag: string
  room: string
  kicker?: string
  /** What the case notes say on the way out, and it links to the floor below. */
  note?: string
}

export const FLOORS: Floor[] = [
  { id: 'home', no: '6', tag: 'Home', room: 'The evidence room' },
  {
    id: 'projects',
    no: '5',
    tag: 'Projects',
    room: 'The archive',
    kicker: "every app, game and tool I've made",
    note: `${projects.length} files, all by the same hand. Time to meet him.`,
  },
  {
    id: 'intro',
    no: '4',
    tag: 'WhoAmI',
    room: 'The interview room',
    kicker: 'sit down, ask me anything',
    note: 'He answers everything. Look round his room anyway.',
  },
  {
    id: 'about',
    no: '3',
    tag: 'AboutMe',
    room: 'His room',
    kicker: 'the short version, then the bike',
    note: 'Nobody ships this much without a workshop. Listen: it is right under the floor.',
  },
  {
    id: 'skills',
    no: '2',
    tag: 'Skills',
    room: 'The workshop',
    kicker: 'what I actually ship with',
    note: 'These tools are still warm. So where does he use them all day?',
  },
  {
    id: 'experience',
    no: '1',
    tag: 'Experience',
    room: 'The office',
    kicker: 'one team, since the first day',
    note: 'The light behind the third door is still on. But people have seen him outside.',
  },
  {
    id: 'leadership',
    no: 'G',
    tag: 'Leadership',
    room: 'The street',
    kicker: 'where I showed up in person',
    note: 'One door left, down the steps. It has a red light over it.',
  },
  { id: 'contact', no: 'B', tag: 'Contact', room: 'The darkroom' },
]

export const floorOf = (id: string): Floor => FLOORS.find((f) => f.id === id) ?? FLOORS[0]
export const floorBelow = (id: string): Floor | undefined => FLOORS[FLOORS.findIndex((f) => f.id === id) + 1]
