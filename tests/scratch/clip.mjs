// Steps the page's clock by hand and photographs every frame, so the clip is smooth however slow the runner is.
import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch()
const FPS = 24
const PART = process.env.SCENES
const [W, H] = [1440, 900]
fs.mkdirSync('out/frames', { recursive: true })
const ctx = await b.newContext({ viewport: { width: W, height: H }, colorScheme: 'dark' })
await ctx.addInitScript(() => {
  localStorage.setItem('portfolio-theme', 'dark')
  sessionStorage.setItem('portfolio-intro-seen', '1')
  sessionStorage.setItem('board-rang', '1')
  sessionStorage.setItem('board-calm', '0')
  const real = performance.now.bind(performance)
  const raf = window.requestAnimationFrame.bind(window)
  const caf = window.cancelAnimationFrame.bind(window)
  const later = window.setTimeout.bind(window)
  const never = window.clearTimeout.bind(window)
  let fake = null
  let q = new Map()
  const timers = new Map()
  let id = 1e6
  performance.now = () => (fake === null ? real() : fake)
  window.requestAnimationFrame = (f) => {
    if (fake === null) return raf((t) => (fake === null ? f(t) : q.set(++id, f)))
    q.set(++id, f)
    return id
  }
  window.cancelAnimationFrame = (i) => (q.delete(i), caf(i))
  window.setTimeout = (f, ms = 0, ...a) => {
    if (fake === null || typeof f !== 'function') return later(f, ms, ...a)
    timers.set(++id, { at: fake + ms, f: () => f(...a) })
    return id
  }
  window.clearTimeout = (i) => (timers.delete(i), never(i))
  const mine = new WeakSet()
  window.__hold = () => {
    fake = real()
    for (const a of document.getAnimations()) if (a.timeline === document.timeline) { a.pause(); mine.add(a) }
  }
  window.__step = (ms) => {
    fake += ms
    for (const [i, t] of [...timers].sort((x, y) => x[1].at - y[1].at)) if (t.at <= fake) { timers.delete(i); t.f() }
    const run = [...q.values()]
    q = new Map()
    run.forEach((f) => { try { f(fake) } catch (e) { console.error(e) } })
    for (const a of document.getAnimations()) {
      if (a.playState === 'finished' || a.playState === 'idle' || a.timeline !== document.timeline) continue
      if (a.currentTime !== null && typeof a.currentTime !== 'number') continue
      const back = a.playbackRate < 0
      if (!mine.has(a) || a.playState === 'running') {
        mine.add(a)
        const at = a.currentTime ?? 0
        a.pause()
        a.currentTime = at < 40 && !back ? Math.min(at, 0) : at
      }
      const end = a.effect?.getComputedTiming().endTime ?? Infinity
      const to = (a.currentTime ?? 0) + (back ? -ms : ms)
      if (to >= end || (back && to <= 0)) a.finish()
      else a.currentTime = to
    }
  }
})
const page = await ctx.newPage()
page.on('pageerror', (e) => console.log('pageerror', e.message))
await page.goto('http://localhost:4173/', { waitUntil: 'load' })
await page.waitForTimeout(4500)
// A pointer to follow.
await page.evaluate(() => {
  const el = document.createElement('div')
  el.id = 'ptr'
  el.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M3 2L3 23L9 18L13 27L17 25L13 16.500L21 16Z" fill="#fff" stroke="#111" stroke-width="1.8" stroke-linejoin="round"/></svg>'
  el.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;margin:-2px 0 0 -3px'
  document.body.append(el)
  addEventListener('mousemove', (e) => (el.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`), true)
})
const box = await page.locator('.hb-board').boundingBox()
const at = (x, y) => [box.x + (x / 1600) * box.width, box.y + (y / 1000) * box.height]
const mid = async (sel) => { const r = await page.locator(sel).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2] }
let n = 0
let here = at(1020, 520)
await page.mouse.move(...here)
await page.evaluate(() => window.__hold())
const frame = async () => {
  await page.evaluate((ms) => { window.__step(ms / 2); window.__step(ms / 2) }, 1000 / FPS)
  await page.screenshot({ path: `out/frames/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 })
}
const hold = async (s) => { for (let i = 0; i < s * FPS; i++) await frame() }
const go = async (to, s) => {
  const from = here
  const N = Math.max(1, Math.round(s * FPS))
  for (let i = 1; i <= N; i++) {
    const p = i / N
    const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2
    here = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]
    await page.mouse.move(...here)
    await frame()
  }
}
const click = async () => { await page.mouse.down(); await frame(); await page.mouse.up(); await frame() }
const PARTS = {
  // Brush the strings, pull one, and lightning over the roofs.
  async strings() {
    await hold(0.3)
    await go(at(600, 285), 0.55)
    await go(at(1040, 350), 0.5)
    await go(at(560, 330), 0.5)
    await go(at(1040, 470), 0.5)
    await go(at(700, 252), 0.5)
    await page.mouse.down()
    await go(at(820, 460), 0.6)
    await hold(0.15)
    await page.mouse.up()
    await go(at(1100, 640), 0.35)
    await hold(0.55)
    await go(at(1450, 640), 0.4)
    await page.evaluate(() => (document.querySelector('.hb-section').dataset.strike = ''))
    await hold(1.5)
    await page.evaluate(() => delete document.querySelector('.hb-section').dataset.strike)
    await hold(0.2)
  },
  async glass() {
    await go(await mid('.hb-glass-btn'), 0.8)
    await page.mouse.down()
    await go(at(640, 560), 0.9)
    await hold(0.5)
    await go(at(1230, 560), 1.2)
    await hold(0.5)
    await page.mouse.up()
    await hold(0.5)
  },
  async torch() {
    await go(await mid('.hb-torch'), 0.9)
    await click()
    await go(at(260, 330), 0.8)
    await hold(0.6)
    await go(at(420, 610), 0.8)
    await hold(0.4)
    await go(at(850, 720), 0.9)
    await hold(0.4)
    await go(at(1210, 480), 0.9)
    await hold(0.8)
    await go(await mid('.hb-torch'), 0.8)
    await click()
    await hold(0.3)
  },
  async box() {
    await go(await mid('[data-box]'), 0.8)
    await click()
    await hold(0.4)
    const code = [6, 4, 5, 5]
    for (let i = 0; i < 4; i++) {
      const r = await page.getByRole('button', { name: `Wheel ${i + 1} up` }).boundingBox()
      await go([r.x + r.width / 2, r.y + r.height / 2], 0.25)
      for (let k = 0; k < code[i]; k++) { await click() }
    }
    await go([W * 0.9, H * 0.5], 0.5)
    await hold(6.4)
  },
}
await PARTS[PART]()
await b.close()
console.log(PART, n, 'frames')
const { execSync } = await import('node:child_process')
execSync(`ffmpeg -loglevel error -y -framerate ${FPS} -i out/frames/%04d.jpg -c:v libx264 -crf 19 -pix_fmt yuv420p -movflags +faststart out/${PART}.mp4`)
for (const f of [0.35, 0.6, 0.85]) fs.copyFileSync(`out/frames/${String(Math.floor(n * f)).padStart(4, '0')}.jpg`, `out/${PART}-${f}.jpg`)
fs.rmSync('out/frames', { recursive: true })
