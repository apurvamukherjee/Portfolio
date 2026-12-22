/**
 * `?book=slow` plays every book opening and closing eight times slower, so each stage can be
 * checked by eye or in screenshots. Visitors never hit it unless they type the query themselves.
 */
const BOOK_SLOW = typeof location !== 'undefined' && new URLSearchParams(location.search).get('book') === 'slow'

/** Multiplier for every book duration and delay. */
export const BOOK_K = BOOK_SLOW ? 8 : 1
