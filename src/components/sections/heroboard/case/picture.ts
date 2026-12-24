/** What the backs of the 24 photos add up to. */
export const PICTURE = '/assets/board/case-25.webp'

/** Fetches the picture ahead of time, so the backs of the photos are never blank. */
export function preloadPicture() {
  const img = new Image()
  img.src = PICTURE
}
