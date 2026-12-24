import { HB_W } from '../../../data/heroBoard'

/** Board units to a share of the board's width, so type and paper scale with the board. */
export const u = (n: number) => `${((n / HB_W) * 100).toFixed(3)}cqw`

export const HAND = "'Bradley Hand', 'Segoe Print', 'Marker Felt', 'Comic Neue', cursive"
export const SERIF = "Rockwell, 'Roboto Slab', Georgia, 'Times New Roman', serif"
export const PAPER_SHADOW = '0 1px 1px rgba(0,0,0,0.3), 0 12px 20px -10px rgba(0,0,0,0.7)'
