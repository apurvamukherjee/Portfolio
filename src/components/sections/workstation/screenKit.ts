/** Shared drawing kit for the laptop screen: the palette, fonts and the macOS chrome. */
import { SCREEN_H, SCREEN_W } from './screenSize'

export const ACCENT = '#ff2a2a'
export const MONO = '600 20px "JetBrains Mono", ui-monospace, Menlo, monospace'
export const MONO_S = '500 16px "JetBrains Mono", ui-monospace, Menlo, monospace'
export const SANS = '600 18px Poppins, -apple-system, "Helvetica Neue", sans-serif'

export type Tok = [string, string]
export const C = {
  kw: '#ff7b72',
  fn: '#d2a8ff',
  str: '#a5d6ff',
  type: '#79c0ff',
  txt: '#e6edf3',
  dim: '#7d8590',
  num: '#ffa657',
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const ease = (v: number) => 1 - Math.pow(1 - clamp01(v), 3)

export function menuBar(ctx: CanvasRenderingContext2D, app: string) {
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

export function windowFrame(ctx: CanvasRenderingContext2D, title: string) {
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

