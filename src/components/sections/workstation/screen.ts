/**
 * Paints the laptop's screen into a 2D canvas that the 3D scene uses as a texture. Each step
 * has its own app on screen; `t` is how far through that step the scroll is (0..1), so typing,
 * drawing and deploy logs advance with the scroll and rewind with it.
 */

export const SCREEN_W = 1024
export const SCREEN_H = 640

export interface ScreenState {
  step: number
  t: number
  /** 0 = off, 1 = full brightness. */
  power: number
  /** Caret blink phase. */
  caret: boolean
  live: HTMLImageElement | null
  /** Boot progress shown just after power-on: 0..1, or 1 once booted. */
  boot: number
  /** A message from an easter egg, shown as a notification over the app. */
  egg: string | null
  /** Hacker mode: the whole screen goes to green terminal rain. */
  hacker: boolean
}

const ACCENT = '#ff2a2a'
const MONO = '600 20px "JetBrains Mono", ui-monospace, Menlo, monospace'
const MONO_S = '500 16px "JetBrains Mono", ui-monospace, Menlo, monospace'
const SANS = '600 18px Poppins, -apple-system, "Helvetica Neue", sans-serif'

type Tok = [string, string]
const C = {
  kw: '#ff7b72',
  fn: '#d2a8ff',
  str: '#a5d6ff',
  type: '#79c0ff',
  txt: '#e6edf3',
  dim: '#7d8590',
  num: '#ffa657',
}

/** The code typed in the "build" step: short, true to the stack, and readable at a glance. */
const CODE: Tok[][] = [
  [['import', C.kw], [' { design, build, test, deploy } ', C.txt], ['from', C.kw], [" './workflow'", C.str]],
  [],
  [['export async function ', C.kw], ['ship', C.fn], ['(idea: ', C.txt], ['Idea', C.type], [') {', C.txt]],
  [['  const ', C.kw], ['flow ', C.txt], ['= ', C.kw], ['design', C.fn], ['(idea, { api: ', C.txt], ["'rest'", C.str], [' })', C.txt]],
  [['  const ', C.kw], ['app ', C.txt], ['= ', C.kw], ['await ', C.kw], ['build', C.fn], ['(flow, {', C.txt]],
  [['    stack: ', C.txt], ["['react', 'react-native', 'node']", C.str], [',', C.txt]],
  [['    db: ', C.txt], ["'mongodb'", C.str], [', strict: ', C.txt], ['true', C.num], [',', C.txt]],
  [['  })', C.txt]],
  [['  await ', C.kw], ['test', C.fn], ['(app)', C.txt]],
  [['  return ', C.kw], ['deploy', C.fn], ['(app, ', C.txt], ["'apurva.space'", C.str], [')', C.txt]],
  [['}', C.txt]],
]
const CODE_CHARS = CODE.reduce((n, line) => n + line.reduce((m, [s]) => m + s.length, 0) + 1, 0)

const LOG: { text: string; color: string; at: number }[] = [
  { text: '$ npm run build', color: '#e6edf3', at: 0 },
  { text: 'vite building for production…', color: C.dim, at: 0.1 },
  { text: '✓ modules transformed', color: '#5ee07a', at: 0.24 },
  { text: '✓ built, chunks split and minified', color: '#5ee07a', at: 0.34 },
  { text: '$ git push origin main', color: '#e6edf3', at: 0.46 },
  { text: '→ CI: install, typecheck, build', color: C.dim, at: 0.56 },
  { text: '→ deploying to apurva.space', color: C.dim, at: 0.68 },
  { text: '● live', color: '#5ee07a', at: 0.82 },
]

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => 1 - Math.pow(1 - clamp01(v), 3)

function menuBar(ctx: CanvasRenderingContext2D, app: string) {
  ctx.fillStyle = 'rgba(20,20,26,0.92)'
  ctx.fillRect(0, 0, SCREEN_W, 30)
  ctx.font = '700 15px -apple-system, "Helvetica Neue", sans-serif'
  ctx.fillStyle = '#e6edf3'
  ctx.textBaseline = 'middle'
  ctx.fillText('</>', 16, 15)
  ctx.fillText(app, 52, 15)
  ctx.font = '500 14px -apple-system, "Helvetica Neue", sans-serif'
  ctx.fillStyle = 'rgba(230,237,243,0.7)'
  ctx.fillText('File   Edit   View   Go', 52 + ctx.measureText(app).width + 26, 15)
  ctx.textAlign = 'right'
  ctx.fillText('100%  ▮  Kolkata', SCREEN_W - 16, 15)
  ctx.textAlign = 'left'
}

function windowFrame(ctx: CanvasRenderingContext2D, title: string) {
  ctx.fillStyle = '#0d0d12'
  roundRect(ctx, 28, 46, SCREEN_W - 56, SCREEN_H - 70, 14)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.04)'
  ctx.fillRect(28, 46, SCREEN_W - 56, 34)
  ;['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(52 + i * 20, 63, 6, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.font = MONO_S
  ctx.fillStyle = 'rgba(230,237,243,0.45)'
  ctx.textAlign = 'center'
  ctx.fillText(title, SCREEN_W / 2, 64)
  ctx.textAlign = 'left'
}

function drawDesign(ctx: CanvasRenderingContext2D, t: number) {
  windowFrame(ctx, 'flow.fig — Design')
  // Layers panel
  ctx.fillStyle = 'rgba(255,255,255,0.03)'
  ctx.fillRect(28, 80, 170, SCREEN_H - 104)
  ctx.font = MONO_S
  ;['Onboarding', 'Home', 'Detail', 'API contract'].forEach((name, i) => {
    const on = t > i * 0.2
    ctx.fillStyle = on ? '#e6edf3' : 'rgba(230,237,243,0.3)'
    ctx.fillText(`${on ? '▾' : '▸'} ${name}`, 44, 112 + i * 30)
  })

  // Three phone frames drawn in order, joined by flow arrows.
  const frames = [0, 1, 2]
  frames.forEach((i) => {
    const k = ease((t - i * 0.22) / 0.3)
    if (k <= 0) return
    const x = 250 + i * 250
    const y = 116
    const w = 170
    const h = 340 * k
    ctx.strokeStyle = i === 1 ? ACCENT : 'rgba(230,237,243,0.55)'
    ctx.lineWidth = 2
    roundRect(ctx, x, y, w, Math.max(h, 1), 18)
    ctx.stroke()
    if (k > 0.6) {
      const a = (k - 0.6) / 0.4
      ctx.globalAlpha = a
      ctx.fillStyle = 'rgba(230,237,243,0.12)'
      roundRect(ctx, x + 16, y + 30, w - 32, 70, 8)
      ctx.fill()
      for (let r = 0; r < 4; r++) {
        ctx.fillStyle = r === 0 && i === 1 ? ACCENT : 'rgba(230,237,243,0.18)'
        roundRect(ctx, x + 16, y + 120 + r * 44, (w - 32) * (r % 2 ? 0.7 : 1), 26, 6)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    if (i < 2 && k >= 1) {
      const ak = ease((t - i * 0.22 - 0.3) / 0.15)
      ctx.strokeStyle = 'rgba(230,237,243,0.5)'
      ctx.setLineDash([6, 6])
      ctx.beginPath()
      ctx.moveTo(x + w + 8, y + 170)
      ctx.lineTo(x + w + 8 + 64 * ak, y + 170)
      ctx.stroke()
      ctx.setLineDash([])
    }
  })
  ctx.font = SANS
  ctx.fillStyle = 'rgba(230,237,243,0.6)'
  ctx.fillText('GET /api/v1/user  →  200 { id, name, plan }', 250, 500)
}

function drawCode(ctx: CanvasRenderingContext2D, t: number, caret: boolean) {
  windowFrame(ctx, 'ship.ts — portfolio')
  ctx.fillStyle = 'rgba(255,255,255,0.025)'
  ctx.fillRect(28, 80, 56, SCREEN_H - 104)
  let budget = Math.floor(ease(t * 1.15) * CODE_CHARS)
  let caretX = 104
  let caretY = 120
  ctx.font = MONO
  ctx.textBaseline = 'middle'
  CODE.forEach((line, i) => {
    const y = 120 + i * 34
    ctx.fillStyle = 'rgba(125,133,144,0.6)'
    ctx.textAlign = 'right'
    ctx.fillText(String(i + 1), 72, y)
    ctx.textAlign = 'left'
    let x = 104
    for (const [s, color] of line) {
      if (budget <= 0) break
      const part = s.slice(0, budget)
      budget -= part.length
      ctx.fillStyle = color
      ctx.fillText(part, x, y)
      x += ctx.measureText(part).width
      caretX = x
      caretY = y
    }
    if (budget > 0) budget -= 1
  })
  if (caret) {
    ctx.fillStyle = ACCENT
    ctx.fillRect(caretX + 2, caretY - 13, 3, 26)
  }
}

function drawShip(ctx: CanvasRenderingContext2D, t: number, caret: boolean) {
  windowFrame(ctx, 'apurva — zsh')
  ctx.font = MONO
  ctx.textBaseline = 'middle'
  let y = 118
  for (const line of LOG) {
    if (t < line.at) break
    ctx.fillStyle = line.color
    ctx.fillText(line.text, 56, y)
    y += 40
  }
  // Build progress bar under the log while the build runs.
  const bar = clamp01((t - 0.1) / 0.24)
  if (bar > 0 && bar < 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    roundRect(ctx, 56, y - 4, 420, 10, 5)
    ctx.fill()
    ctx.fillStyle = ACCENT
    roundRect(ctx, 56, y - 4, 420 * bar, 10, 5)
    ctx.fill()
  } else if (caret) {
    ctx.fillStyle = '#e6edf3'
    ctx.fillRect(56, y - 12, 12, 24)
  }
}

function drawLive(ctx: CanvasRenderingContext2D, t: number, img: HTMLImageElement | null) {
  if (img && img.complete && img.naturalWidth > 0) {
    const scale = Math.max(SCREEN_W / img.naturalWidth, SCREEN_H / img.naturalHeight)
    const w = img.naturalWidth * scale
    const h = img.naturalHeight * scale
    ctx.drawImage(img, (SCREEN_W - w) / 2, (SCREEN_H - h) / 2, w, h)
  } else {
    const g = ctx.createLinearGradient(0, 0, SCREEN_W, SCREEN_H)
    g.addColorStop(0, '#1b0b12')
    g.addColorStop(1, '#0b0b14')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
  }
  // A small "now live" toast slides in from the top right.
  const k = ease(t / 0.35)
  ctx.globalAlpha = k
  ctx.fillStyle = 'rgba(15,15,20,0.85)'
  roundRect(ctx, SCREEN_W - 300, 44 + (1 - k) * -20, 276, 64, 14)
  ctx.fill()
  ctx.fillStyle = '#28c840'
  ctx.beginPath()
  ctx.arc(SCREEN_W - 272, 76 + (1 - k) * -20, 7, 0, Math.PI * 2)
  ctx.fill()
  ctx.font = SANS
  ctx.fillStyle = '#e6edf3'
  ctx.textBaseline = 'middle'
  ctx.fillText('Visor is running', SCREEN_W - 252, 70 + (1 - k) * -20)
  ctx.font = MONO_S
  ctx.fillStyle = 'rgba(230,237,243,0.55)'
  ctx.fillText('macOS · notch app', SCREEN_W - 252, 92 + (1 - k) * -20)
  ctx.globalAlpha = 1
}

const APPS = ['Figma', 'Code', 'Terminal', 'Visor']
const DOCK = ['#ff5a5a', '#5ea0ff', '#2b2b33', '#a970ff', '#28c840', '#ffb02e', '#ff2a2a']

function appleMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  // A simple apple silhouette for the boot screen: body of two circles and a leaf.
  const r = size * 0.28
  ctx.beginPath()
  ctx.arc(cx - r * 0.55, cy + r * 0.2, r, 0, Math.PI * 2)
  ctx.arc(cx + r * 0.55, cy + r * 0.2, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(cx + r * 0.25, cy - r * 1.15, r * 0.22, r * 0.45, 0.6, 0, Math.PI * 2)
  ctx.fill()
  // The bite.
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.arc(cx + r * 1.55, cy - r * 0.05, r * 0.42, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawBoot(ctx: CanvasRenderingContext2D, k: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
  ctx.fillStyle = '#f2f2f5'
  appleMark(ctx, SCREEN_W / 2, SCREEN_H / 2 - 40, 150)
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  roundRect(ctx, SCREEN_W / 2 - 110, SCREEN_H / 2 + 80, 220, 6, 3)
  ctx.fill()
  ctx.fillStyle = '#f2f2f5'
  roundRect(ctx, SCREEN_W / 2 - 110, SCREEN_H / 2 + 80, Math.max(6, 220 * clamp01(k)), 6, 3)
  ctx.fill()
}

function drawDock(ctx: CanvasRenderingContext2D, step: number) {
  const n = DOCK.length
  const size = 40
  const gap = 10
  const w = n * size + (n - 1) * gap + 24
  const x0 = (SCREEN_W - w) / 2
  const y0 = SCREEN_H - size - 22
  ctx.fillStyle = 'rgba(40,40,48,0.55)'
  roundRect(ctx, x0, y0 - 8, w, size + 16, 18)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  ctx.stroke()
  DOCK.forEach((c, i) => {
    const x = x0 + 12 + i * (size + gap)
    const g = ctx.createLinearGradient(0, y0, 0, y0 + size)
    g.addColorStop(0, c)
    g.addColorStop(1, 'rgba(0,0,0,0.55)')
    ctx.fillStyle = g
    roundRect(ctx, x, y0, size, size, 10)
    ctx.fill()
    if (i === step) {
      ctx.fillStyle = '#e6edf3'
      ctx.beginPath()
      ctx.arc(x + size / 2, y0 + size + 5, 2, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}

const GLYPHS = '01アイウエオカキクケコサシスセソ<>/{}[]#$%&*+=ABCDEF'

function drawHacker(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = '#020803'
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace'
  ctx.textBaseline = 'top'
  const cols = Math.floor(SCREEN_W / 18)
  for (let c = 0; c < cols; c++) {
    const speed = 0.6 + ((c * 7919) % 13) / 10
    const head = ((t * speed * 40 + c * 17) % 46) - 6
    for (let r = 0; r < 36; r++) {
      const d = head - r
      if (d < 0 || d > 14) continue
      const ch = GLYPHS[(c * 31 + r * 17 + Math.floor(t * 6)) % GLYPHS.length]
      ctx.fillStyle = d < 1 ? '#d8ffe0' : `rgba(40,255,110,${1 - d / 14})`
      ctx.fillText(ch, c * 18, r * 18)
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.6)'
  roundRect(ctx, SCREEN_W / 2 - 200, SCREEN_H / 2 - 40, 400, 80, 12)
  ctx.fill()
  ctx.font = '700 26px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillStyle = '#5eff8a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ACCESS GRANTED', SCREEN_W / 2, SCREEN_H / 2)
  ctx.textAlign = 'left'
}

function drawEgg(ctx: CanvasRenderingContext2D, text: string) {
  const w = 460
  const x = SCREEN_W - w - 24
  const y = 44
  ctx.fillStyle = 'rgba(28,28,34,0.92)'
  roundRect(ctx, x, y, w, 86, 16)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.1)'
  ctx.stroke()
  ctx.fillStyle = ACCENT
  roundRect(ctx, x + 16, y + 18, 50, 50, 12)
  ctx.fill()
  ctx.font = '800 20px "JetBrains Mono", monospace'
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('</>', x + 41, y + 44)
  ctx.textAlign = 'left'
  ctx.font = '700 16px Poppins, -apple-system, sans-serif'
  ctx.fillStyle = '#e6edf3'
  ctx.fillText('apurva.space', x + 82, y + 30)
  ctx.font = '500 15px "JetBrains Mono", monospace'
  ctx.fillStyle = 'rgba(230,237,243,0.75)'
  ctx.fillText(text.slice(0, 44), x + 82, y + 58)
}

export function drawScreen(ctx: CanvasRenderingContext2D, s: ScreenState) {
  ctx.save()
  ctx.clearRect(0, 0, SCREEN_W, SCREEN_H)
  // Wallpaper: deep red-black, so the screen reads as this site's machine.
  const bg = ctx.createRadialGradient(SCREEN_W * 0.7, SCREEN_H * 1.1, 40, SCREEN_W * 0.5, SCREEN_H * 0.5, SCREEN_W)
  bg.addColorStop(0, '#3a0a0a')
  bg.addColorStop(0.5, '#120609')
  bg.addColorStop(1, '#07070b')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)

  if (s.hacker) {
    drawHacker(ctx, s.t)
  } else if (s.boot < 1) {
    drawBoot(ctx, s.boot)
  } else {
    if (s.step === 0) drawDesign(ctx, s.t)
    else if (s.step === 1) drawCode(ctx, s.t, s.caret)
    else if (s.step === 2) drawShip(ctx, s.t, s.caret)
    else drawLive(ctx, s.t, s.live)
    if (s.step !== 3) drawDock(ctx, s.step)
    menuBar(ctx, APPS[s.step] ?? '')
    if (s.egg) drawEgg(ctx, s.egg)
  }

  // The notch, drawn last so nothing paints over it.
  ctx.fillStyle = '#000'
  roundRect(ctx, SCREEN_W / 2 - 92, -16, 184, 46, 14)
  ctx.fill()

  if (s.power < 1) {
    ctx.fillStyle = `rgba(0,0,0,${1 - clamp01(s.power)})`
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
  }
  ctx.restore()
}

/** A cheap fingerprint of what drawScreen would paint, so the texture only re-uploads on change. */
export function screenKey(s: ScreenState): string {
  const fine = s.step === 1 ? 300 : 120
  if (s.hacker) return `h|${Math.round(s.t * 400)}`
  if (s.boot < 1) return `b|${Math.round(s.boot * 40)}|${Math.round(s.power * 20)}`
  return `${s.step}|${Math.round(s.t * fine)}|${Math.round(s.power * 20)}|${s.caret ? 1 : 0}|${s.live?.complete ? 1 : 0}|${s.egg ?? ''}`
}
