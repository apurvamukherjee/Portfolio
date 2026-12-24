const PARAM = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('moths') : null
/** `?moths=slow` plays the moth scene four times slower, to look at the middle of it. */
export const MOTHS_K = PARAM === 'slow' ? 4 : 1
/** `?moths=now` (or `?moths=slow`) wakes the moths on its own, once the board is up. */
export const MOTHS_AUTO = PARAM === 'now' || PARAM === 'slow'

const LOOK = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('look') : null
/** `?look=slow` plays the look back over the shoulder four times slower, and starts it on its own. */
export const LOOK_K = LOOK === 'slow' ? 4 : 1
export const LOOK_AUTO = LOOK === 'slow' || LOOK === 'now'
/** `?case=closed` plays the end of the case once the board is up, for a look at it. */
export const CASE_AUTO = typeof location !== 'undefined' && new URLSearchParams(location.search).get('case') === 'closed'
/** How long the look back takes, start to finish, at normal speed. */
export const LOOK_MS = 4400
