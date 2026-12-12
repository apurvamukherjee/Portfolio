/**
 * What the laptop shows in each chapter of the story after the hero. Like the hero's own
 * steps, everything here is driven by `ct`, how far the reader is through the chapter, so
 * typing and reveals run forward with the scroll and back again when it rewinds.
 *
 * Chapters: 1 boot up, 2 about, 3 toolkit, 4 the Mind Webs journey, 5 projects, 6 out in the
 * world and say hi.
 */
import { experience } from '../../../data/experience'
import { leadershipEvents } from '../../../data/leadership'
import { projectsInListOrder } from '../../../data/projects'
import { ACCENT, C, clamp01, ease, MONO, MONO_S, roundRect, SANS, windowFrame, type Tok } from './screenKit'
import { SCREEN_H, SCREEN_W } from './screenSize'

export const CHAPTER_APPS = ['', 'Terminal', 'Notes', 'Code', 'Terminal', 'Safari', 'Photos']

/** Which project the screen shows at a point in the projects chapter. */
export function projectAt(ct: number): number {
  return Math.min(projectsInListOrder.length - 1, Math.max(0, Math.floor(clamp01(ct) * projectsInListOrder.length)))
}
export function projectImage(index: number): string | undefined {
  return projectsInListOrder[index]?.images[0]
}

/** Types out lines of coloured tokens up to `t`, with a caret where the typing has reached. */
function typeLines(
  ctx: CanvasRenderingContext2D,
  lines: Tok[][],
  t: number,
  caret: boolean,
  { x0 = 104, y0 = 120, gap = 34, numbers = true, font = MONO } = {},
) {
  const total = lines.reduce((n, line) => n + line.reduce((m, [s]) => m + s.length, 0) + 1, 0)
  let budget = Math.floor(ease(t * 1.15) * total)
  let caretX = x0
  let caretY = y0
  ctx.font = font
  ctx.textBaseline = 'middle'
  lines.forEach((line, i) => {
    const y = y0 + i * gap
    if (numbers) {
      ctx.fillStyle = 'rgba(125,133,144,0.6)'
      ctx.textAlign = 'right'
      ctx.fillText(String(i + 1), x0 - 32, y)
      ctx.textAlign = 'left'
    }
    let x = x0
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
    if (budget > 0) {
      budget -= 1
      if (budget > 0) {
        caretX = x0
        caretY = y + gap
      }
    }
  })
  if (caret) {
    ctx.fillStyle = ACCENT
    ctx.fillRect(caretX + 2, caretY - 13, 3, 26)
  }
}

const P = '#5ee07a'

const INTRO: Tok[][] = [
  [['$ ', P], ['whoami', C.txt]],
  [['apurva mukherjee', C.str]],
  [],
  [['$ ', P], ['cat role.txt', C.txt]],
  [['full-stack engineer · kolkata', C.txt]],
  [['react · react native · node.js', C.dim]],
  [],
  [['$ ', P], ['./story --chapters 7', C.txt]],
  [['▸ booting the rest of the site…', C.num]],
]

const ABOUT: Tok[][] = [
  [['# ', C.kw], ['about.md', C.fn]],
  [],
  [['## ', C.kw], ['Apurva Mukherjee', C.txt]],
  [['- ', C.kw], ['full-stack engineer, based in Kolkata', C.txt]],
  [['- ', C.kw], ['builds production apps end to end', C.txt]],
  [['- ', C.kw], ['from system design to deployment', C.txt]],
  [['- ', C.kw], ['web, mobile and native macOS', C.txt]],
  [],
  [['> ', C.dim], ['currently: software engineer @ ', C.dim], [experience.site, C.str]],
]

const q = (s: string): Tok => [`'${s}'`, C.str]
function list(key: string, items: string[]): Tok[] {
  const out: Tok[] = [[`  ${key}: `, C.txt], ['[', C.txt]]
  items.forEach((it, i) => {
    out.push(q(it))
    if (i < items.length - 1) out.push([', ', C.txt])
  })
  out.push(['],', C.txt])
  return out
}
const TOOLKIT: Tok[][] = [
  [['export const ', C.kw], ['toolkit', C.fn], [' = {', C.txt]],
  list('frontend', ['React', 'Next.js', 'TypeScript', 'Three.js']),
  list('backend', ['Node.js', 'Express', 'Fastify', 'MongoDB']),
  list('native', ['React Native', 'SwiftUI', 'AppKit']),
  list('tools', ['Git', 'Docker', 'Vite', 'Supabase']),
  [['}', C.txt], [' satisfies ', C.kw], ['Stack', C.type]],
  [],
  [['// ', C.dim], ['pick the right tool, then ship it', C.dim]],
]

function drawIntro(ctx: CanvasRenderingContext2D, t: number, caret: boolean) {
  windowFrame(ctx, 'apurva — zsh — 80×24')
  typeLines(ctx, INTRO, t, caret, { x0: 60, y0: 116, gap: 38, numbers: false })
}

function drawAbout(ctx: CanvasRenderingContext2D, t: number, caret: boolean) {
  windowFrame(ctx, 'about.md — Notes')
  // A sidebar of notes, the open one highlighted.
  ctx.fillStyle = 'rgba(255,255,255,0.03)'
  ctx.fillRect(28, 80, 190, SCREEN_H - 104)
  ctx.font = MONO_S
  ctx.textBaseline = 'middle'
  ;['about.md', 'now.md', 'ideas.md', 'reading.md'].forEach((name, i) => {
    if (i === 0) {
      ctx.fillStyle = 'rgba(255,42,42,0.18)'
      roundRect(ctx, 36, 96, 174, 30, 6)
      ctx.fill()
    }
    ctx.fillStyle = i === 0 ? '#e6edf3' : 'rgba(230,237,243,0.4)'
    ctx.fillText(name, 50, 111 + i * 36)
  })
  typeLines(ctx, ABOUT, t, caret, { x0: 250, y0: 118, gap: 40, numbers: false })
}

function drawToolkit(ctx: CanvasRenderingContext2D, t: number, caret: boolean) {
  windowFrame(ctx, 'toolkit.ts — portfolio')
  ctx.fillStyle = 'rgba(255,255,255,0.025)'
  ctx.fillRect(28, 80, 56, SCREEN_H - 104)
  typeLines(ctx, TOOLKIT, t, caret, { x0: 104, y0: 124, gap: 40, font: '600 18px "JetBrains Mono", ui-monospace, Menlo, monospace' })
}

function drawJourney(ctx: CanvasRenderingContext2D, t: number) {
  windowFrame(ctx, 'mind-webs — git log')
  ctx.font = MONO
  ctx.textBaseline = 'middle'
  ctx.fillStyle = P
  ctx.fillText('$ ', 56, 116)
  ctx.fillStyle = C.txt
  ctx.fillText('git log --graph --oneline career', 80, 116)
  // Oldest at the bottom, so the commits appear upward in the order they happened.
  const rows = [
    { hash: 'a7c41e0', text: `${experience.roles[2].role} · now`, head: true, color: P },
    { hash: '5d2b9f3', text: `${experience.roles[1].role} · ${experience.roles[1].time}`, head: false, color: C.type },
    { hash: '19e0c7a', text: `${experience.roles[0].role} · ${experience.roles[0].time}`, head: false, color: C.fn },
    { hash: '0f00d1e', text: `init: joined ${experience.name}`, head: false, color: C.dim },
  ]
  const n = rows.length
  rows.forEach((row, i) => {
    const order = n - 1 - i
    const k = ease((t - order * 0.18) / 0.2)
    if (k <= 0) return
    const y = 190 + i * 88
    ctx.globalAlpha = k
    // The graph line between commits.
    if (i < n - 1 && ease((t - (order - 1) * 0.18) / 0.2) > 0) {
      ctx.strokeStyle = 'rgba(230,237,243,0.25)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(78, y)
      ctx.lineTo(78, y + 88)
      ctx.stroke()
    }
    ctx.fillStyle = row.color
    ctx.beginPath()
    ctx.arc(78, y, row.head ? 11 : 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = MONO
    ctx.fillStyle = C.num
    ctx.fillText(row.hash, 112 + (1 - k) * 20, y)
    let x = 112 + ctx.measureText(row.hash + '  ').width + (1 - k) * 20
    if (row.head) {
      ctx.fillStyle = 'rgba(94,224,122,0.18)'
      ctx.font = MONO_S
      const tag = 'HEAD → main'
      const w = ctx.measureText(tag).width + 20
      roundRect(ctx, x, y - 15, w, 30, 15)
      ctx.fill()
      ctx.fillStyle = P
      ctx.fillText(tag, x + 10, y)
      x += w + 14
    }
    ctx.font = SANS
    ctx.fillStyle = C.txt
    ctx.fillText(row.text, x, y)
    ctx.globalAlpha = 1
  })
}

function drawProjects(ctx: CanvasRenderingContext2D, t: number, image: HTMLImageElement | null) {
  const index = projectAt(t)
  const project = projectsInListOrder[index]
  // Browser chrome.
  ctx.fillStyle = '#121218'
  roundRect(ctx, 20, 40, SCREEN_W - 40, SCREEN_H - 60, 14)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  roundRect(ctx, 200, 52, SCREEN_W - 400, 30, 15)
  ctx.fill()
  ctx.font = MONO_S
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(230,237,243,0.6)'
  ctx.fillText(`~/projects/${project.name.toLowerCase().replace(/\s+/g, '-')}`, SCREEN_W / 2, 67)
  ctx.textAlign = 'left'
  ;['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(46 + i * 20, 67, 6, 0, Math.PI * 2)
    ctx.fill()
  })

  // The screenshot, cropped to fill; phone shots sit whole in the middle.
  const x = 28
  const y = 94
  const w = SCREEN_W - 56
  const h = SCREEN_H - 122
  ctx.save()
  roundRect(ctx, x, y, w, h, 10)
  ctx.clip()
  ctx.fillStyle = '#0b0b12'
  ctx.fillRect(x, y, w, h)
  if (image && image.complete && image.naturalWidth > 0) {
    const tall = image.naturalHeight > image.naturalWidth
    const scale = tall ? h / image.naturalHeight : Math.max(w / image.naturalWidth, h / image.naturalHeight)
    const iw = image.naturalWidth * scale
    const ih = image.naturalHeight * scale
    ctx.drawImage(image, x + (w - iw) / 2, y + (tall ? 0 : (h - ih) / 2), iw, ih)
  }
  // A caption bar over the bottom of the shot.
  const g = ctx.createLinearGradient(0, y + h - 150, 0, y + h)
  g.addColorStop(0, 'rgba(7,7,11,0)')
  g.addColorStop(1, 'rgba(7,7,11,0.92)')
  ctx.fillStyle = g
  ctx.fillRect(x, y + h - 150, w, 150)
  ctx.restore()

  ctx.font = '700 34px Poppins, -apple-system, "Helvetica Neue", sans-serif'
  ctx.fillStyle = '#f5f5f7'
  ctx.fillText(project.name, x + 28, y + h - 62)
  ctx.font = MONO_S
  ctx.fillStyle = 'rgba(230,237,243,0.7)'
  ctx.fillText(project.tech.slice(0, 4).join(' · '), x + 28, y + h - 26)
  ctx.textAlign = 'right'
  ctx.fillStyle = ACCENT
  ctx.font = MONO
  ctx.fillText(`${String(index + 1).padStart(2, '0')} / ${projectsInListOrder.length}`, x + w - 24, y + h - 26)
  ctx.textAlign = 'left'
}

function drawWorld(ctx: CanvasRenderingContext2D, t: number) {
  if (t < 0.62) {
    // A board of the events, each pinned up in turn.
    ctx.fillStyle = '#1a1412'
    ctx.fillRect(0, 30, SCREEN_W, SCREEN_H - 30)
    leadershipEvents.slice(0, 4).forEach((event, i) => {
      const k = ease((t - i * 0.12) / 0.16)
      if (k <= 0) return
      const col = i % 2
      const row = Math.floor(i / 2)
      const cx = 280 + col * 460
      const cy = 190 + row * 250
      const tilt = [-0.05, 0.04, 0.03, -0.04][i]
      ctx.save()
      ctx.translate(cx, cy - (1 - k) * 30)
      ctx.rotate(tilt)
      ctx.globalAlpha = k
      ctx.fillStyle = '#f2efe8'
      roundRect(ctx, -190, -90, 380, 190, 6)
      ctx.fill()
      ctx.fillStyle = '#111'
      ctx.font = '700 20px Poppins, -apple-system, "Helvetica Neue", sans-serif'
      ctx.textBaseline = 'middle'
      const title = event.title.length > 30 ? `${event.title.slice(0, 28)}…` : event.title
      ctx.fillText(title, -168, -36)
      ctx.font = '500 15px Poppins, -apple-system, "Helvetica Neue", sans-serif'
      ctx.fillStyle = '#555'
      const org = event.org.length > 40 ? `${event.org.slice(0, 38)}…` : event.org
      ctx.fillText(org, -168, 0)
      ctx.fillStyle = ACCENT
      ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace'
      ctx.fillText(event.rolePill.toUpperCase(), -168, 50)
      ctx.font = '700 44px serif'
      ctx.globalAlpha = k * 0.85
      ctx.fillText(event.seal, 120, 40)
      ctx.globalAlpha = k
      // The pin.
      ctx.fillStyle = ACCENT
      ctx.beginPath()
      ctx.arc(0, -90, 10, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    })
    ctx.globalAlpha = 1
    return
  }
  // Then the sign-off: a terminal that opens the ways to get in touch.
  const k = ease((t - 0.62) / 0.25)
  windowFrame(ctx, 'apurva — say hi')
  ctx.font = MONO
  ctx.textBaseline = 'middle'
  ctx.fillStyle = P
  ctx.fillText('$ ', 60, 120)
  ctx.fillStyle = C.txt
  ctx.fillText('open --say-hi', 84, 120)
  ;['github', 'linkedin', 'instagram', 'resume.pdf'].forEach((name, i) => {
    const a = clamp01(k * 4 - i)
    if (a <= 0) return
    ctx.globalAlpha = a
    ctx.fillStyle = 'rgba(255,42,42,0.12)'
    roundRect(ctx, 60, 168 + i * 66, 420, 50, 12)
    ctx.fill()
    ctx.fillStyle = C.txt
    ctx.fillText(`→  ${name}`, 84, 193 + i * 66)
  })
  ctx.globalAlpha = 1
  ctx.font = '700 64px Poppins, -apple-system, "Helvetica Neue", sans-serif'
  ctx.fillStyle = `rgba(245,245,247,${0.9 * k})`
  ctx.fillText('say hi.', 560, 300)
  ctx.font = SANS
  ctx.fillStyle = `rgba(230,237,243,${0.6 * k})`
  ctx.fillText('thanks for scrolling all the way.', 562, 360)
}

export function drawChapter(
  ctx: CanvasRenderingContext2D,
  chapter: number,
  t: number,
  caret: boolean,
  image: HTMLImageElement | null,
) {
  if (chapter === 1) drawIntro(ctx, t, caret)
  else if (chapter === 2) drawAbout(ctx, t, caret)
  else if (chapter === 3) drawToolkit(ctx, t, caret)
  else if (chapter === 4) drawJourney(ctx, t)
  else if (chapter === 5) drawProjects(ctx, t, image)
  else drawWorld(ctx, t)
}
