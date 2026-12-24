// Scrolls the whole page like a thumb would and times every frame: main (4174) and this branch (4173).
import * as pw from 'playwright'
const ENGINE = process.env.BROWSER || 'chromium'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const A = JSON.parse(process.env.ARGS || '{}')
const [w, h, scale, touch] = A.size ?? [1440, 900, 1, false]
const b = await pw[ENGINE].launch()
for (const round of [1, 2]) for (const [tag, base] of [['before', 'http://localhost:4174/'], ['after', 'http://localhost:4173/']]) for (const rate of A.rates ?? [1, 4]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', deviceScaleFactor: scale, hasTouch: touch, ...(ENGINE === 'firefox' ? {} : { isMobile: touch }) })
  await ctx.addInitScript((theme) => {
    localStorage.setItem('portfolio-theme', theme)
    sessionStorage.setItem('portfolio-intro-seen', '1')
    sessionStorage.setItem('board-rang', '1')
    window.__js = 0
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); window.__js += performance.now() - a })
    window.__cls = 0
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value })).observe({ type: 'layout-shift', buffered: true }) } catch {}
    window.__long = 0
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__long += e.duration })).observe({ type: 'longtask' }) } catch {}
  }, A.theme ?? 'dark')
  const page = await ctx.newPage()
  await page.goto(base, { waitUntil: 'load' })
  await page.waitForTimeout(3500)
  if (ENGINE === 'chromium') await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate })
  const out = await page.evaluate(async (speed) => {
    const spots = [...document.querySelectorAll('main section[id], footer')].filter((e) => !e.parentElement.closest('section[id]')).map((e) => ({ id: e.id || 'contact', y: e.getBoundingClientRect().top + scrollY }))
    const max = document.documentElement.scrollHeight - innerHeight
    const per = {}
    const all = []
    const long = window.__long, js = window.__js
    let last = performance.now()
    const t0 = last
    await new Promise((done) => {
      const tick = (t) => {
        const y = ((t - t0) / 1000) * speed
        const id = [...spots].reverse().find((s) => s.y <= y + innerHeight / 2)?.id ?? 'home'
        if (t - last > 0) { (per[id] ??= []).push(t - last); all.push(t - last) }
        last = t
        scrollTo({ top: y, behavior: 'instant' })
        y < max ? requestAnimationFrame(tick) : done()
      }
      requestAnimationFrame(tick)
    })
    const sum = (g) => { const s = [...g].sort((a, b) => a - b); return { fps: Math.round(1000 / (s.reduce((a, b) => a + b, 0) / s.length)), p95: Math.round(s[Math.floor(s.length * 0.95)]), max: Math.round(s.at(-1)) } }
    return { all: sum(all), js: +((window.__js - js) / all.length).toFixed(1), long: Math.round(window.__long - long), cls: +window.__cls.toFixed(3), per: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, Object.values(sum(v)).join('/')])) }
  }, A.speed ?? 1500)
  console.log(`${round} ${tag.padEnd(6)} ${w}x${h}@${scale} cpu/${rate}: ${out.all.fps} fps, 95% of frames under ${out.all.p95} ms, worst ${out.all.max}, script ${out.js} ms a frame, long tasks ${out.long} ms, shift ${out.cls}  (fps/p95/worst)`, JSON.stringify(out.per))
  // Standing still in each room: what keeps running.
  if (round === 1) {
    const rest = []
    for (const id of ['projects', 'intro', 'about', 'skills', 'experience', 'leadership']) {
      rest.push(id + ' ' + await page.evaluate(async (id) => {
        document.getElementById(id).scrollIntoView({ block: 'start', behavior: 'instant' })
        await new Promise((r) => setTimeout(r, 1500))
        const g = []; let last = performance.now()
        await new Promise((done) => { let n = 0; const k = (t) => { g.push(t - last); last = t; ++n < 60 ? requestAnimationFrame(k) : done() }; requestAnimationFrame(k) })
        const run = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length
        return Math.round(1000 / (g.slice(5).reduce((a, b) => a + b, 0) / (g.length - 5))) + ' fps, ' + run + ' loops'
      }, id))
    }
    console.log('   still:', rest.join(' · '))
  }
  await ctx.close()
}
await b.close()
