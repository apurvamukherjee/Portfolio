/**
 * The ride, running: hands go in, and what comes out is the picture on the road, the sound, and word of the
 * few things the page around it has to know. There are two of them behind this door. One rides behind him in
 * three dimensions and needs a graphics card worth the name; the other is drawn flat, from the side, and runs
 * on anything.
 */

/** What can be read off the bike at a glance. */
export interface Glance {
  rpm: number
  kmh: number
  /** 0 is neutral. */
  gear: number
  /** How much of the way is behind him. */
  share: number
}

export interface Caught {
  photo: string
  /** The most the clock has read, and how long he took. */
  kmh: number
  seconds: number
}

export interface Options {
  /** Where the picture goes. */
  road: HTMLElement
  /** The bike's drawings (see BikeInParts), in the page. */
  sheets: SVGSVGElement[]
  /** It is still light when he leaves. */
  dusk: boolean
  /** Motion turned down: a set of stops to look at instead of a ride. */
  still: boolean
  onProgress: (share: number) => void
  onFrame: (glance: Glance) => void
  onChapter: (chapter: number) => void
  /** Nobody has touched anything, and he is standing. */
  onWaiting: (waiting: boolean) => void
  onCaught: (caught: Caught) => void
}

export interface Drive {
  /** From where he is seen, which is also how he is steered. */
  view: 'behind' | 'side'
  throttle: (open: boolean) => void
  brake: (on: boolean) => void
  /** The rear brake alone, until the wheel slides. */
  slide: (on: boolean) => void
  /** Rides by itself until the brake is touched. */
  cruise: (on: boolean) => void
  /** From behind: how far the bars are turned, -1 left to 1 right, until told otherwise. From the side: one lane that way. */
  steer: (way: number) => void
  /** Answers with whether they are on now. */
  switchLights: () => boolean
  horn: () => void
  /** Back to the front door. Call it in a press. */
  again: () => void
  /** Only for the stops: stand at this one. */
  visit: (chapter: number) => void
  stop: () => void
}

/** Whether there is a graphics card here, and one that can add up light. */
let card: boolean | null = null
function hasCard() {
  if (card !== null) return card
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  const fit = !!gl && (!!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'))
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return (card = fit)
}

/** Fetches ahead what the ride will need, while the bike is still warming up. */
export function prepareDrive() {
  if (hasCard()) void import('./chase/chaseDrive').then((m) => m.prepare()).catch(() => {})
  else void import('./rideSound').then((m) => m.fetchNotes())
}

/** `onLost` is called when the card gives up on the way. Start again then, with `plain`. */
export async function startDrive(options: Options, { plain, onLost }: { plain: boolean; onLost: () => void }): Promise<Drive> {
  // ?ride=behind and ?ride=side settle it by hand, for whoever is testing.
  const asked = new URLSearchParams(location.search).get('ride')
  if (!plain && asked !== 'side' && (asked === 'behind' || hasCard())) {
    try {
      const { rideBehind } = await import('./chase/chaseDrive')
      return await rideBehind(options, { onLost, whatever: asked === 'behind' })
    } catch (why) {
      console.info('The ride is drawn flat:', why)
    }
  }
  const { rideFlat } = await import('./flatDrive')
  return rideFlat(options)
}
