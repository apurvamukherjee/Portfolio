/**
 * The "face" inside the hood: no features, just encrypted code. Columns of hex and symbol
 * glyphs scramble downward, a scan band sweeps across, and the edges fall off into darkness so
 * the field reads as a void with light inside it rather than a flat panel.
 *
 * Modes: normal (red and white), burst (a reshuffle flash after a tap), hacker (green), and
 * name (the glyphs settle into "APURVA" for a moment).
 */

export type HoodMode = 'normal' | 'hacker'

export interface HoodCode {
  canvas: HTMLCanvasElement
  /** Returns true when it painted, so the caller can re-upload the texture. */
  update(time: number, intensity: number): boolean
  burst(): void
  reveal(word: string): void
  setMode(mode: HoodMode): void
}

const HEX = '0123456789ABCDEF'
const SYM = '<>/{}[]#$%&*+=;:01'

export function createHoodCode(size: number, fps: number): HoodCode {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const cell = Math.max(8, Math.round(size / 22))
  const cols = Math.ceil(size / cell)
  const rows = Math.ceil(size / cell)
  // Each column has its own speed and offset; each cell its own glyph, re-rolled as it falls.
  const speed = Array.from({ length: cols }, () => 2 + Math.random() * 5)
  const offset = Array.from({ length: cols }, () => Math.random() * rows)
  const glyphs = Array.from({ length: cols * rows }, () => pick())
  let mode: HoodMode = 'normal'
  let burstAt = -10
  let revealAt = -10
  let revealWord = ''
  let lastPaint = -1
  let lastTime = 0

  function pick() {
    const set = Math.random() < 0.7 ? HEX : SYM
    return set[Math.floor(Math.random() * set.length)]
  }

  function paint(time: number, intensity: number) {
    if (!ctx) return
    const burst = Math.max(0, 1 - (time - burstAt) / 0.9)
    const reveal = time - revealAt < 2.4 ? Math.min(1, (time - revealAt) / 0.5, (2.4 - (time - revealAt)) / 0.5) : 0
    const hacker = mode === 'hacker'
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, size, size)
    ctx.font = `700 ${Math.round(cell * 0.86)}px "JetBrains Mono", ui-monospace, Menlo, monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const scanY = ((time * 0.35) % 1.4) * size - size * 0.2
    const revealRow = Math.floor(rows / 2)
    const revealStart = Math.floor((cols - revealWord.length) / 2)
    for (let c = 0; c < cols; c++) {
      const head = (time * speed[c] * (1 + burst * 3) + offset[c]) % (rows + 8)
      for (let r = 0; r < rows; r++) {
        const i = c * rows + r
        // Re-roll a few glyphs every frame, many during a burst.
        if (Math.random() < 0.05 + burst * 0.5) glyphs[i] = pick()
        let ch = glyphs[i]
        const trail = head - r
        let a = trail >= 0 && trail < 9 ? 1 - trail / 9 : 0.12
        const x = c * cell + cell / 2
        const y = r * cell + cell / 2
        // Fall off toward the edges, so the field sits deep inside the hood.
        const dx = x / size - 0.5
        const dy = y / size - 0.5
        const vignette = Math.max(0, 1 - Math.sqrt(dx * dx * 2.6 + dy * dy * 2.2) * 1.5)
        const scan = Math.max(0, 1 - Math.abs(y - scanY) / (cell * 2.5))
        a = Math.min(1, (a + scan * 0.6 + burst * 0.4) * vignette)
        let color = hacker ? '60,255,120' : trail >= 0 && trail < 1.2 ? '255,236,236' : '255,40,40'
        if (reveal > 0 && r === revealRow && c >= revealStart && c < revealStart + revealWord.length) {
          ch = revealWord[c - revealStart]
          a = Math.max(a, reveal)
          color = '255,255,255'
        }
        if (a < 0.03) continue
        ctx.fillStyle = `rgba(${color},${(a * intensity).toFixed(3)})`
        ctx.fillText(ch, x, y)
      }
    }
    // A faint horizontal line pattern, like a CRT, over everything.
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    for (let y = 0; y < size; y += 3) ctx.fillRect(0, y, size, 1)
  }

  return {
    canvas,
    update(time, intensity) {
      lastTime = time
      if (lastPaint >= 0 && time - lastPaint < 1 / fps) return false
      lastPaint = time
      paint(time, intensity)
      return true
    },
    burst() {
      burstAt = lastTime
      lastPaint = -1
    },
    reveal(word) {
      revealWord = word.slice(0, cols)
      revealAt = lastTime
      lastPaint = -1
    },
    setMode(next) {
      mode = next
      lastPaint = -1
    },
  }
}
