import { play, type Sound } from './foley'

/**
 * Which press makes which sound, room by room. The first line that fits wins, so what is special
 * comes before what is general. `null` is something that makes its own sound where it is written.
 */
const TABLE: [selector: string, sound: Sound | null, tune?: number][] = [
  // These speak for themselves.
  ['.snd-switch, .hb-recorder, .hb-phone button, .hb-torch, .hb-wheels button, .hb-glass-btn, .st-bike, .nr-horn', null],

  // The front desk: header, menu, lift, and what floats over every floor
  ['.logo-badge', 'camera'],
  ['.site-toggle button', 'light'],
  ['.site-chip, .foot-secret, .ft-sudo', 'key'],
  ['.site-menu-btn', 'drawer', 1.25],
  ['[aria-label="Close menu"]', 'drawer', 0.95],
  ['.site-sheet button', 'key'],
  ['.site-sheet a[target]', 'stamp'],
  ['.case-tag', 'pin'],
  ['.lf-btn, .site-nav-link, .site-sheet nav a, .hb-cue, a[href="#main"]', 'lift'],
  ['.cn-card', 'pin', 0.9],
  ['[aria-label="Back to top"]', 'up'],
  ['[aria-label="Open resume PDF"]', 'stamp'],
  ['.island button, .island a', 'relay', 1.2],

  // The board
  ['.hb-bulb', 'light', 0.9],
  ['.hb-figure-btn', 'tapOnShoulder'],
  ['.hb-box, .hb-box-leave', 'strongbox'],
  ['[data-photo]', 'pin'],
  ['.hb-section [aria-label="Swing the mask"]', 'cloth'],
  ['.hb-section [aria-label="Wake the moths"], .hb-moths-skip', 'wings'],
  ['.hb-section [aria-label="Squash this bug"]', 'squash'],
  ['.hb-section [role="grid"] button', 'pencil'],
  ['.hb-verdict button', 'paper', 0.9],
  ['.hb-verdict a', 'stamp'],
  ['.hb-section button, .hb-section a', 'paper'],

  // The book, over whichever room it was opened in
  ['[aria-label="Close book"]', 'bookShut'],
  // While it is still opening or closing, a press anywhere else only hurries it along.
  ['.ob-overlay.is-moving *', null],
  ['.ob-backdrop', 'bookShut'],
  ['[aria-label^="Show screen"]', 'slide', 1.15],
  ['.ob-pages a', 'stamp'],
  ['[aria-label="Previous image"], [aria-label="Next image"], [aria-label^="Go to image"]', 'slide'],
  ['[aria-label$="full size"], [aria-label="Close full-size image"]', 'glass', 1.2],

  // Fifth floor: the archive
  ['#projects [aria-label^="Show the cover"]', 'bookOut'],
  ['#projects [aria-label^="Open "], .rd-read', 'bookOpen'],
  ['.ct-drawer', 'drawer'],
  ['.rd-knob', 'film'],
  ['.rd-live', 'relay'],
  ['.ks-thing[aria-label*="cat"]:not([aria-label*="cactus"])', 'purr'],
  ['.ks-thing[aria-label*="joystick"]', 'arcade'],
  ['.ks-thing[aria-label*="mug"]', 'knick', 1.5],
  ['.ks-thing[aria-label*="flask"]', 'drip'],
  ['.ks-thing[aria-label*="cactus"]', 'paper', 0.7],
  ['.ks-thing[aria-label*="radio"]', 'relay', 0.8],
  ['.ks-thing', 'knick'],
  ['#projects a, #projects button', 'card'],

  // Fourth: the interview room
  ['.iv-mirror', 'glass'],
  ['#intro .key, #intro .fo-social a', 'key'],
  ['#intro .fo a', 'paper'],
  ['#intro button, #intro a', 'typing'],

  // Third: his room
  ['.hr-thing[aria-pressed]', 'visor'],
  ['.hr-thing', 'headphones'],
  ['#about a, #about button', 'pencil', 0.85],
  ['[aria-label^="Graduation portrait"]', 'lanterns'],

  // Second: the workshop
  ['.ws-stop button', 'crash'],
  ['#skills button, #skills a', 'tool'],

  // First: the office
  ['.of-knob', 'knock'],
  ['#experience button', 'typebar'],
  ['#experience a', 'stamp'],

  // The night ride
  ['.nr-light, .nr-cruise', 'relay'],
  ['.nr-hang', 'pin'],
  ['.nr button', 'key'],

  // Ground: the street
  ['.st-go', 'key', 0.85],
  ['.st-light', 'relay'],
  ['.st-steps', 'steps'],

  // The basement: the darkroom
  ['.ft-name', 'splash'],
  ['.ft-print', 'drip'],
  ['.ft-verdict-text', 'stamp'],
  ['footer a, footer button', 'drip', 1.25],

  // Whatever lies over the page
  ['[role="listbox"] button, [role="option"], [aria-label="Close terminal"]', 'key'],
]

/** What a press on this would play. Undefined is a thing nobody has given a sound yet. */
export function soundOf(el: Element) {
  const line = TABLE.find(([selector]) => el.closest(selector))
  return line && { sound: line[1], tune: line[2] }
}

const PRESSABLE = 'button, a[href], [role="button"], [role="option"], [role="tab"], summary, .ob-backdrop'

/**
 * One ear for the whole page. A click is a press by mouse, finger or keyboard, never a scroll, and it
 * is heard on the way down, so nothing that stops it later can silence it. The press itself is not held up.
 */
export function listenForPresses() {
  const heard = (e: MouseEvent) => {
    const el = (e.target as Element).closest?.(PRESSABLE)
    if (!el) return
    const { sound, tune } = soundOf(el) ?? { sound: 'tap' as const }
    if (sound) play(sound, tune)
  }
  document.addEventListener('click', heard, true)
  return () => document.removeEventListener('click', heard, true)
}
