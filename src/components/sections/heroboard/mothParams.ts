const PARAM = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('moths') : null
/** `?moths=slow` plays the moth scene four times slower, to look at the middle of it. */
export const MOTHS_K = PARAM === 'slow' ? 4 : 1
/** `?moths=now` (or `?moths=slow`) wakes the moths on its own, once the board is up. */
export const MOTHS_AUTO = PARAM === 'now' || PARAM === 'slow'
