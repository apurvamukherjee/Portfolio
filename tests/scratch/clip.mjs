// Steps the page's clock by hand and photographs every frame, so the clip is smooth however slow the runner is.
import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch()
const FPS = 24
const A = JSON.parse(process.env.ARGS || '{}')
const PART = A.part
const [W, H] = [1440, 900]
const Z = PART === 'l'
let clip = null
fs.mkdirSync('out/frames', { recursive: true })
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Z ? 3 : 1, colorScheme: 'dark' })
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

const mid = async (sel) => { const r = await page.locator(sel).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2] }
const topOf = (sel, at = 0) => page.evaluate(([s, at]) => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * at), [sel, at])
let n = 0
let here = [980, 560]
let y = 0
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const frame = async () => {
  await page.evaluate((ms) => { window.__step(ms / 2); window.__step(ms / 2) }, 1000 / FPS)
  await page.screenshot({ path: `out/frames/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92, ...(clip ? { clip } : {}) })
}
const hold = async (s) => { for (let i = 0; i < s * FPS; i++) await frame() }
const go = async (to, s) => {
  const from = here
  for (let i = 1; i <= s * FPS; i++) {
    const k = ease(i / (s * FPS))
    here = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]
    await page.mouse.move(...here)
    await frame()
  }
}
const scroll = async (to, s) => {
  const from = y
  for (let i = 1; i <= s * FPS; i++) {
    y = from + (to - from) * ease(i / (s * FPS))
    await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y)
    await frame()
  }
}
const click = async () => { await page.mouse.down(); await frame(); await page.mouse.up(); await frame() }
/** Starts part of the way down, with everything there already awake, then stops the clock. */
const startAt = async (sel, at) => {
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  if (sel) { y = await topOf(sel, at); await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(3500) }
  await page.mouse.move(...here)
  await page.waitForTimeout(500)
  await page.evaluate(() => window.__hold())
}
const PARTS = {
  // The badge up close, then the bike.
  l: async () => {
    clip = { x: 40, y: 0, width: 480, height: 270 }
    here = [430, 230]
    await startAt(null)
    await hold(0.5)
    await go(await mid('.logo-badge'), 0.6); await hold(0.8)
    await click(); await hold(1.7)
    await go([430, 230], 0.5); await hold(0.4)
    await scroll(await topOf('#projects', 0.09), 1.3); await hold(1.1)
    await go([80, 250], 0.7); await go([500, 60], 0.8); await hold(0.4)
    await scroll(y + 900, 0.8); await hold(1.1)
    clip = { x: 0, y: 90, width: 1440, height: 810 }
    here = [980, 640]
    await scroll(await topOf('.st-kerb', 0.4), 0.1)
    for (let i = 0; i < 30; i++) await page.evaluate(() => window.__step(40))
    await hold(0.9)
    await go(await mid('.st-bike'), 0.6); await click(); await hold(0.9); await click(); await hold(1.3)
  },
  a: async () => {
    await startAt(null)
    await hold(0.9)
    await scroll(await topOf('#projects', 0.09), 2)
    await hold(0.4)
    await go(await mid('.bk-spine >> nth=2'), 0.7); await hold(0.9)
    await go(await mid('.bk-spine >> nth=6'), 0.6); await hold(0.9)
    await go(await mid('.ct-drawer >> nth=3'), 0.7); await click(); await hold(1)
    await go(await mid('.ct-drawer >> nth=0'), 0.6); await click(); await hold(0.6)
    await scroll(await topOf('#projects', -0.8), 1.6); await hold(0.3)
  },
  b: async () => {
    await startAt('#projects', -0.8)
    await scroll(await topOf('#intro', 0.08), 1.9)
    await hold(1.4)
    await go(await mid('.iv-mirror'), 0.6); await click(); await hold(1.2)
    await scroll(await topOf('#about', 0.08), 2)
    await hold(1)
    await scroll(await topOf('.hr-shelf', 0.45), 1); await go(await mid('.hr-thing'), 0.5); await click(); await hold(1.4)
  },
  c: async () => {
    await startAt('.hr-shelf', 0.45)
    await scroll(await topOf('#skills', 0.08), 2.4); await hold(0.6)
    await scroll(await topOf('.ws-stop', 0.62), 1.8); await go(await mid('.ws-stop button'), 0.5); await click(); await hold(1.5)
    await scroll(await topOf('#experience', 0.08), 1.7); await hold(0.7)
    await scroll(await topOf('.of-hall', -0.45), 1.3); await hold(0.7)
  },
  d: async () => {
    await startAt('.of-hall', -0.45)
    await scroll(await topOf('#leadership', 0.08), 1.8); await hold(1)
    await scroll(await topOf('.st-kerb', 0.4), 1.2); await go(await mid('.st-bike'), 0.4); await click(); await hold(0.6); await click(); await hold(0.7)
    await scroll(await topOf('footer', 0.12), 1.8); await hold(0.6)
    await scroll(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 1.5)
    await go([240, 700], 0.5); await go([1180, 720], 1.5); await hold(1)
  },
}
await PARTS[PART]()
await b.close()
const { execSync } = await import('node:child_process')
execSync(`ffmpeg -y -loglevel error -framerate ${FPS} -i out/frames/%04d.jpg -vf scale=1440:-2:flags=lanczos -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p out/${PART}.mp4`)
fs.rmSync('out/frames', { recursive: true })
console.log(PART, n, 'frames')
