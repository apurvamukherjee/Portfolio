/** The four beats of the scroll scene. Each owns a slice of the pinned scroll, in order. */
export interface WorkStep {
  key: 'design' | 'build' | 'ship' | 'live'
  title: string
  body: string
  /** Shell-style label shown in the step counter. */
  cmd: string
}

export const WORK_STEPS: readonly WorkStep[] = [
  {
    key: 'design',
    title: 'Design the system',
    body: 'Data model, API contract and the screens, sketched before a line of code.',
    cmd: 'open flow.fig',
  },
  {
    key: 'build',
    title: 'Build it, typed',
    body: 'React and React Native on the front, Node and MongoDB behind it, TypeScript throughout.',
    cmd: 'code .',
  },
  {
    key: 'ship',
    title: 'Ship on every push',
    body: 'Builds, checks and a deploy pipeline, so it lands the same way every time.',
    cmd: 'git push origin main',
  },
  {
    key: 'live',
    title: 'Live, in real hands',
    body: 'Like Visor, my macOS notch app, running on the MacBook I build on every day.',
    cmd: 'open -a Visor',
  },
] as const

/**
 * Scroll timeline, as fractions of the pinned scroll. Before SCREEN_ON the lid opens and the
 * screen wakes; after it, the remaining scroll is shared evenly by the steps.
 */
export const LID_OPEN_END = 0.24
export const SCREEN_ON = 0.28

export function stepRange(index: number): [number, number] {
  const span = (1 - SCREEN_ON) / WORK_STEPS.length
  return [SCREEN_ON + span * index, SCREEN_ON + span * (index + 1)]
}

/** Index of the step that owns progress p (0 before the screen wakes). */
export function stepAt(p: number): number {
  if (p <= SCREEN_ON) return 0
  const span = (1 - SCREEN_ON) / WORK_STEPS.length
  return Math.min(WORK_STEPS.length - 1, Math.floor((p - SCREEN_ON) / span))
}
