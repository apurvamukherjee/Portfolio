/**
 * `?intro=slow` plays the Lights on intro six times slower, every time (it ignores the "seen it
 * this session" short version), so each stage of it can be checked by eye or in screenshots.
 * Visitors never hit it unless they type the query themselves.
 */
export const INTRO_SLOW = typeof location !== 'undefined' && new URLSearchParams(location.search).get('intro') === 'slow'

/** Multiplier for every intro duration and delay, in CSS (as `--lo-k`) and in JS. */
export const INTRO_K = INTRO_SLOW ? 6 : 1
