// Films the site with its sound: steps the page's clock by hand, photographs every frame, and renders
// everything Web Audio was asked to play on that same clock. ARGS: { part, size, theme, still }
import { chromium } from 'playwright'
import fs from 'node:fs'
import { execSync } from 'node:child_process'
const b = await chromium.launch()
const FPS = 30
const A = JSON.parse(process.env.ARGS || '{}')
const PART = A.part
const DIR = A.dir ?? 'out'
const THEME = A.theme ?? 'dark'
const [W, H, SCALE = 1, TOUCH = false] = A.size ?? [1440, 900, 1]
let clip = null
fs.mkdirSync(`${DIR}/frames`, { recursive: true })
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, colorScheme: THEME, hasTouch: TOUCH, isMobile: TOUCH, ignoreHTTPSErrors: true })
await ctx.route((u) => u.hostname !== 'localhost' && !/fonts\.g/.test(u.hostname), (r) => r.abort())
await ctx.addInitScript((theme) => {
  localStorage.setItem('portfolio-theme', theme)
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
  // The sound is drawn on the same clock, as a recording, and laid under the pictures at the end.
  const t0 = () => window.__t0 ?? 0
  const clock = () => (fake === null ? 0 : Math.max(0, (fake - t0()) / 1000))
  const Off = window.OfflineAudioContext
  window.__tapes = []
  window.AudioContext = class extends Off {
    constructor() { super(2, 48000 * 120, 48000); window.__tapes.push(this) }
    get currentTime() { return clock() }
    get state() { return 'running' }
    resume() { return Promise.resolve() }
  }
  for (const K of [AudioBufferSourceNode, OscillatorNode, ConstantSourceNode]) {
    const start = K.prototype.start
    K.prototype.start = function (at = clock(), ...a) { return start.call(this, at || clock(), ...a) }
  }
  // Unplugging something must not take it out of the recording, which is only drawn at the end.
  AudioNode.prototype.disconnect = () => {}
  window.__record = async (seconds) => {
    const n = Math.round(seconds * 48000)
    const mix = [new Float32Array(n), new Float32Array(n)]
    for (const t of window.__tapes) {
      const r = await t.startRendering()
      for (const ch of [0, 1]) { const d = r.getChannelData(ch); for (let i = 0; i < n; i++) mix[ch][i] += d[i] ?? 0 }
    }
    const pcm = new Int16Array(n * 2)
    for (let i = 0; i < n; i++) for (const ch of [0, 1]) pcm[i * 2 + ch] = Math.max(-1, Math.min(1, mix[ch][i])) * 32767
    let s = ''
    const u = new Uint8Array(pcm.buffer)
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768))
    return btoa(s)
  }
  window.__pops = []
  document.addEventListener('click', (e) => { if (e.target.closest?.('a[target=_blank], a[href^=mailto]')) e.preventDefault() }, true)
  const animate = Element.prototype.animate
  Element.prototype.animate = function (...x) {
    if (this.hasAttribute?.('data-cel') && !this.previousElementSibling) window.__pops.push(+clock().toFixed(3))
    return animate.apply(this, x)
  }
  window.__hold = () => {
    fake = real()
    window.__t0 = fake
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
}, THEME)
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
let here = [W * 0.7, H * 0.62]
let y = 0
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
/** Close-ups at the moments worth keeping. */
const kept = {}
const near = async (name, sel, [t, r, bt, l]) => {
  const box = await page.locator(sel).first().boundingBox()
  const x = Math.max(0, box.x - l), yy = Math.max(0, box.y - t)
  await page.screenshot({ path: `${DIR}/${PART}-${name}.png`, clip: { x, y: yy, width: Math.min(W - x, box.x + box.width + r - x), height: Math.min(H - yy, box.y + box.height + bt - yy) } })
}
const look = async () => {
  if (!A.still) return
  const on = await page.evaluate(() => [...document.querySelectorAll('[data-cel]')].findIndex((e) => getComputedStyle(e).opacity === '1'))
  if (on < 0 || (kept[on] ?? 0) > 2) return
  kept[on] = (kept[on] ?? 0) + 1
  await near(`cel${on}-${kept[on]}`, '.st-ride', [40, 20, 60, 260])
}
const frame = async () => {
  await page.evaluate((ms) => { window.__step(ms / 2); window.__step(ms / 2) }, 1000 / FPS)
  await page.screenshot({ path: `${DIR}/frames/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92, ...(clip ? { clip } : {}) })
  await look()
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
const tapAt = async (sel) => { if (!TOUCH) { await go(await mid(sel), 0.5); return click() } await page.locator(sel).first().tap(); await frame() }
/** Starts part of the way down, with everything there already awake, then stops the clock. */
const startAt = async (sel, at) => {
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  if (sel) { y = await topOf(sel, at); await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(3500) }
  await page.mouse.move(...here)
  await page.waitForTimeout(500)
  await page.evaluate(() => window.__hold())
}
const PARTS = {
  bike: async () => {
    await startAt('.st-kerb', TOUCH ? 0.3 : 0.42)
    await hold(1)
    if (A.still) await near('cold', '.st-ride', [40, 20, 60, 60])
    await tapAt('.st-bike')
    if (!TOUCH) await go([W * 0.62, H * 0.82], 0.5)
    await hold(A.seconds ?? 15)
    if (A.still) await near('warm', '.st-ride', [40, 20, 60, 260])
    await tapAt('.st-bike')
    await hold(2.5)
  },
}
PARTS.tour = async () => {
  const to = async (sel, at, s = 1.1) => scroll(await topOf(sel, at), s)
  const hit = async (sel, after = 0.7) => { await tapAt(sel); await hold(after) }
  await startAt(null)
  await hold(0.6)
  await hit('.hb-bulb', 0.7); await hit('.hb-bulb', 0.8)
  if (!TOUCH) { await hit('.hb-radio', 0.8); await hit('.hb-radio', 1) }
  await hit('.hb-figure-btn', 1)
  await hit('.logo-badge', 1.2)
  await to('#projects', 0.05, 1.4); await hold(0.3)
  await to('.ct', 0.35, 0.6); await hit('.ct-drawer >> nth=1', 0.9)
  await to('.rd-knob', 0.5, 0.8); await hit('.rd-knob >> nth=1', 0.6); await hit('.rd-knob >> nth=1', 0.7)
  if (!TOUCH) { await to('[aria-label^="Show the cover"], [aria-label^="Open "]', 0.4, 0.8) }
  if (!TOUCH) await hit('#projects [data-spine-w] >> nth=2', 1); await hit('#projects [data-spine-w] >> nth=2', 2.4); await hit('[aria-label="Close book"]', 1.9)
  await to('.iv-mirror', 0.35, 1.8); await hold(0.3); await hit('.iv-mirror', 1)
  await to('.hr-shelf', 0.45, 1.6); await hit('.hr-thing[aria-pressed]', 0.7); await hit('.hr-thing[aria-pressed]', 0.7)
  await to('.ws-stop', 0.5, 1.8); await hold(0.5); await hit('.ws-stop button', 1.5)
  await to('.of-bay[data-now]', 0.2, 1.5); await hold(0.3); await hit('button.of-knob', 1.3)
  await to('.st-kerb', 0.42, 1.8); await hit('.st-light', 0.6); await hit('.st-light', 0.6); await hit('.st-bike', 4); await hit('.st-bike', 1)
  await scroll(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 2); await hold(0.4)
  await hit('.ft-name', 1.2)
  await hit('[aria-label="Back to top"]', 1.6)
}
PARTS.night = async () => {
  await page.addStyleTag({ content: '#ptr{transition:opacity .3s}' })
  await startAt('.st-kerb', TOUCH ? 0.3 : 0.42)
  await hold(0.8)
  await tapAt('.st-bike')
  if (!TOUCH) await go([W * 0.62, H * 0.86], 0.5)
  await hold(4.2)
  await tapAt('.st-go')
  for (let i = 0; i < 400 && !(await page.locator('.nr[data-ready]').count()); i++) await frame()
  await page.evaluate(() => (document.getElementById('ptr').style.opacity = 0))
  await hold(2.2)
  const key = (k, d) => page.keyboard[d ? 'down' : 'up'](k)
  const grab = async (d) => { if (TOUCH) { await page.mouse.move(W * 0.5, H * 0.45); await page.mouse[d ? 'down' : 'up']() } else await key('ArrowRight', d) }
  await grab(true)
  const at = () => page.evaluate(() => document.querySelector('.nr-slip-time b')?.textContent)
  let t = 0, honk = 0
  for (; t < 80 * FPS; t++) {
    await frame()
    const s = t / FPS
    if (honk === 0 && s > 7) { honk++; if (TOUCH) await page.evaluate(() => document.querySelector('.nr-horn').click()); else await page.keyboard.press('h') }
    if (honk === 1 && s > 17) { honk++; await grab(false) }
    if (honk === 2 && s > 18.2) { honk++; await grab(true) }
    if (honk === 3 && s > 30) { honk++; if (TOUCH) await page.evaluate(() => document.querySelector('.nr-horn').click()); else await page.keyboard.press('h') }
    if (await page.locator('.nr[data-caught]').count()) break
    if (t % 150 === 0) console.log(s.toFixed(0), await at())
  }
  await grab(false)
  await hold(7)
  await page.evaluate(() => (document.getElementById('ptr').style.opacity = 1))
  await tapAt('.nr-hang')
  await hold(4.5)
}
await PARTS[PART]()
const seconds = n / FPS
fs.mkdirSync(`${DIR}/stills`, { recursive: true })
for (let i = 60; i < n; i += 45) fs.copyFileSync(`${DIR}/frames/${String(i).padStart(4, '0')}.jpg`, `${DIR}/stills/${String(i).padStart(4, '0')}.jpg`)
const pcm = Buffer.from(await page.evaluate((s) => window.__record(s), seconds), 'base64')
fs.writeFileSync(`${DIR}/sound.pcm`, pcm)
const pops = await page.evaluate(() => window.__pops)
await b.close()
const name = `${DIR}/${PART}-${W}-${THEME}`
execSync(`ffmpeg -y -loglevel error -f s16le -ar 48000 -ac 2 -i ${DIR}/sound.pcm ${name}.wav`)
execSync(`ffmpeg -y -loglevel error -framerate ${FPS} -i ${DIR}/frames/%04d.jpg -i ${name}.wav -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k -shortest ${name}.mp4`)

fs.rmSync(`${DIR}/sound.pcm`)
// What was played, a tenth of a second at a time, in dB below full.
const x = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2)
const db = (v) => (v > 1e-5 ? Math.round(20 * Math.log10(v)) : -99)
const rows = []
let peak = 0
for (let i = 0; i + 9600 <= x.length; i += 9600) { let s = 0; for (let k = 0; k < 9600; k++) { const v = x[i + k] / 32768; s += v * v; peak = Math.max(peak, Math.abs(v)) } rows.push(db(Math.sqrt(s / 9600))) }
fs.rmSync(`${DIR}/frames`, { recursive: true, force: true })
console.log(name, n, 'frames', seconds.toFixed(1), 's, peak', db(peak), 'dB')
console.log('level each 0.1 s:', rows.join(' '))
// Each pop against the loudest jump near it.
const env = (t) => { const i = Math.round(t * 48000) * 2; let m = 0; for (let k = i; k < i + 960 && k < x.length; k++) m = Math.max(m, Math.abs(x[k] ?? 0)); return m / 32768 }
console.log('pops:', pops.map((t) => { let best = 0, at = 0; for (let d = -0.1; d <= 0.1; d += 0.01) { const j = env(t + d) - env(t + d - 0.02); if (j > best) { best = j; at = d } } return `${t}s (${Math.round(at * 1000)} ms off, ${db(env(t + at))} dB)` }).join(', '))
