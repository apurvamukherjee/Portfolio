// film or measure the ride. Everything comes from the environment: MODE, BROWSER, W, H, DPR, TOUCH, FPS, FROM, TO, PLAN, QUERY
import { mkdirSync, writeFileSync } from 'node:fs'
import * as pw from 'playwright'
const E = process.env, n = (k, d) => +(E[k] || d)
const kind = E.BROWSER || 'chrome'
const engine = kind === 'chrome' ? pw.chromium : pw[kind]
const b = await engine.launch(kind === 'chrome' ? { channel: 'chrome', headless: !E.HEADED, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] } : {})
const [w, h, dpr] = [n('W', 1280), n('H', 720), n('DPR', 1)]
const touch = !!E.TOUCH
const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, ...(kind === 'firefox' ? {} : { hasTouch: touch, isMobile: touch }) })
const p = await c.newPage(); p.setDefaultTimeout(120000)
const said = []
p.on('pageerror', (e) => said.push('ERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' || /flat|THREE/.test(m.text())) said.push(m.text().slice(0, 1500)) })
const out = 'out'; mkdirSync(out, { recursive: true })
if (E.MODE === 'film') {
  await p.addInitScript(() => {
    let seed = 7; Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0), seed / 4294967296)
    const raf = window.requestAnimationFrame.bind(window), real = performance.now.bind(performance)
    let own = false, t = 0, list = [], id = 0, timers = []
    const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window)
    const pend = new Map()
  window.__take = () => { t = real(); own = true; pend.forEach((f, i) => list.push([i, f])); pend.clear() }
    window.requestAnimationFrame = (f) => { const i = ++id + 1e6; if (own) list.push([i, f]); else { pend.set(i, f); raf((n) => { if (pend.delete(i)) f(n) }) } return i }
    const caf = window.cancelAnimationFrame.bind(window)
    window.cancelAnimationFrame = (i) => { pend.delete(i); list = list.filter((l) => l[0] !== i); if (i < 1e6) caf(i) }
    performance.now = () => own ? t : real()
    window.setTimeout = (f, ms = 0, ...a) => own && ms > 40 ? (timers.push({ id: ++id + 1e6, at: t + ms, f: () => f(...a) }), id + 1e6) : st(f, ms, ...a)
    window.clearTimeout = (i) => i > 1e6 ? (timers = timers.filter((x) => x.id !== i)) : ct(i)
    window.__step = (ms) => { t += ms; const due = timers.filter((x) => x.at <= t); timers = timers.filter((x) => x.at > t); due.forEach((x) => x.f()); const l = list; list = []; l.forEach(([, f]) => f(t)) }
  })
  await p.goto(`http://localhost:5173/lab6.html?ride=behind${E.QUERY || ''}`)
  await p.waitForSelector('.nr[data-ready]'); await p.waitForTimeout(1500)
  const plan = JSON.parse(E.PLAN), fps = n('FPS', 30), to = Math.round(n('TO', 68) * fps), from = Math.round(n('FROM', 0) * fps)
  await p.evaluate(() => window.__take())
  const held = new Set(); let was = null
  const began = Date.now(); let slowest = 0
  for (let k = 0; k < to; k++) {
    let want = []; for (const [at, keys] of plan) if (k / fps >= at) want = keys
    for (const q of [...held]) if (!want.includes(q)) { held.delete(q); await p.keyboard.up(q) }
    for (const q of want) if (!held.has(q)) { held.add(q); await p.keyboard.down(q) }
    if (want.join() !== was) { was = want.join(); await p.waitForTimeout(30) }
    const a = Date.now()
    await p.evaluate((ms) => window.__step(ms), 1000 / fps)
    if (k >= from) await p.screenshot({ path: `${out}/f${String(k - from).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93, animations: 'allow', caret: 'initial' })
    slowest = Math.max(slowest, Date.now() - a)
    if (k % 300 === 0) console.log(k, ((Date.now() - began) / 1000).toFixed(0) + 's')
  }
  console.log('frames', to, 'slowest', slowest, said.join('\n'))
} else {
  // in real time, as anybody would ride it
  await p.addInitScript(() => {
    window.__d = []; let last = 0
    const go = (t) => { if (last) window.__d.push([+t.toFixed(1), +(t - last).toFixed(2)]); last = t; requestAnimationFrame(go) }
    requestAnimationFrame(go)
    window.__p = []; const from = performance.now(); let was = ''
    const look = () => { const e = document.querySelector('.nr-wait span'); const v = document.querySelector('.nr[data-ready]') ? 'ready' : e ? e.style.scale : ''; if (v !== was) window.__p.push([(was = v), Math.round(performance.now() - from)]); if (v !== 'ready') setTimeout(look, 4) }
    look()
    if (window.PerformanceObserver) try { window.__l = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__l.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }) } catch {}
  })
  // COST=1: each shader by itself, one after another, to see which are slow
  if (E.COST) await p.addInitScript(() => {
    window.__c = []; const G = WebGL2RenderingContext.prototype, link = G.linkProgram, src = G.shaderSource
    G.shaderSource = function (s, t) { s.__t = t; return src.call(this, s, t) }
    G.linkProgram = function (pr) { const t = performance.now(); link.call(this, pr); this.getProgramParameter(pr, this.LINK_STATUS); const f = this.getAttachedShaders(pr).map((s) => s.__t || '').sort((a, b) => b.length - a.length)[0]; const defs = [...f.matchAll(/#define (LAMPS|TRAFFIC|BONED|MIRROR|MIRRORED|SHADOW|RINGS|SEE|GLASS|TAPS|DEEP|WIDE|SPAN|OVER) ?([\w.]*)/g)].map((m) => m[1] + m[2]).join(','); window.__c.push([Math.round(performance.now() - t), f.length, defs, f.replace(/\s+/g, ' ').slice(-70)].join(' ')) }
  })
  const began = Date.now()
  await p.goto(`http://localhost:5173/lab6.html${E.QUERY || ''}`)
  const gpu = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const x = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? (x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)) : 'no webgl2' })
  await p.waitForSelector('.nr[data-ready]')
  const ready = Date.now() - began
  if (E.COST) { const c = await p.evaluate(() => window.__c); console.log('ready ' + ready + '\n' + c.join('\n')); await b.close(); process.exit(0) }
  await p.waitForTimeout(1500)
  await p.screenshot({ path: `${out}/start.png` })
  const size = () => p.evaluate(() => { const c = document.querySelector('.nr-road canvas'); return [c.width, c.height] })
  const first = await size()
  await p.evaluate(() => (window.__d.length = 0))
  await p.keyboard.press('c')
  const shots = []
  for (let i = 0; i < 14; i++) { await p.waitForTimeout(5000); shots.push((await size()).join('x')); if (i === 2 || i === 6 || i === 9) await p.screenshot({ path: `${out}/at${(i + 1) * 5}.png` }); if (await p.$('.nr-caught')) break }
  await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/end.png` })
  const d = (await p.evaluate(() => window.__d)).map((x) => x[1]).filter((v) => v < 2000)
  const s = [...d].sort((a, b) => a - b), q = (x) => s[Math.floor(x * (s.length - 1))]
  const parts = []; for (let i = 0; i < d.length; i += Math.ceil(d.length / 8)) { const a = d.slice(i, i + Math.ceil(d.length / 8)); parts.push((1000 / (a.reduce((x, y) => x + y, 0) / a.length)).toFixed(0)) }
  const text = { progress: await p.evaluate(() => window.__p.map((x) => x.join(' ')).join(' | ')), tasks: await p.evaluate(() => (window.__l || []).slice(0, 30).map((x) => x.join('+')).join(' ')), kind, w, h, dpr, touch, gpu, ready, first, sizes: shots, frames: d.length, fps: +(1000 / (d.reduce((a, b) => a + b, 0) / d.length)).toFixed(1), median: q(0.5), p95: q(0.95), p99: q(0.99), worst: s.at(-1), long: d.filter((v) => v > 50).length, parts, view: await p.evaluate(() => document.querySelector('.nr-hint')?.textContent?.slice(0, 40)), said }
  console.log(JSON.stringify(text, null, 1)); writeFileSync(`${out}/perf.json`, JSON.stringify(text, null, 1))
}
await b.close()
