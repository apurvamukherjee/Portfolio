/**
 * For checking the book by eye or in screenshots; visitors never hit these unless they type them.
 * `?book=slow` plays every opening and closing eight times slower, `?book=full` gives a weak
 * device the version strong ones get, and `?book=slow,full` does both.
 */
const flags = typeof location === 'undefined' ? [] : (new URLSearchParams(location.search).get('book') ?? '').split(',')

/** Multiplier for every book duration and delay. */
export const BOOK_K = flags.includes('slow') ? 8 : 1
export const BOOK_FULL = flags.includes('full')
