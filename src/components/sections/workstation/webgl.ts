let cached: boolean | null = null

/**
 * Whether this browser can run the scene. three.js needs WebGL 2 (Safari 15+, every current
 * Chrome/Firefox/Edge). A software-only context (blocklisted GPU) also counts as "no": it would
 * render, but at a few frames per second, which is worse than the static poster.
 */
export function canRunWebGL(): boolean {
  if (cached !== null) return cached
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    cached = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    cached = false
  }
  return cached
}
