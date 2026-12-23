// Frames a second and script time while the name is stirred, on a full-speed and a slowed-down CPU.
import { chromium } from 'playwright'
const b = await chromium.launch()
for (const [w, h, rate, mode] of [[1440, 900, 1, 'none'], [1440, 900, 1, 'stir'], [1440, 900, 4, 'none'], [1440, 900, 4, 'stir'], [390, 844, 1, 'none'], [390, 844, 1, 'stir'], [390, 844, 4, 'stir']]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', deviceScaleFactor: w < 500 ? 3 : 1 })
  await ctx.addInitScript(() => { window.__js = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); window.__js += performance.now() - a }); localStorage.setItem('portfolio-theme', 'dark'); sessionStorage.setItem('portfolio-intro-seen', '1') })
  const page = await ctx.newPage()
  await page.goto(process.env.BASE || 'http://localhost:4173/', { waitUntil: 'load' })
  await page.waitForTimeout(1200)
  for (let i = 0; i < 6; i++) { await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: 'instant' })); await page.waitForTimeout(200) }
  if (mode === 'none') await page.addStyleTag({ content: '.ft-name-ink, .ft-name-glow { display: none !important }' })
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate })
  const out = await page.evaluate(async () => {
    const el = document.querySelector('.ft-name'), r = el.getBoundingClientRect()
    const gaps = []
    let last = performance.now()
    const t0 = last
    const js = window.__js
    await new Promise((done) => {
      const tick = (t) => {
        gaps.push(t - last); last = t
        const p = (t - t0) / 1000
        el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: r.x + r.width * (0.5 + 0.48 * Math.sin(p * 2)), clientY: r.y + r.height * (0.6 + 0.25 * Math.sin(p * 5)) }))
        p < 6 ? requestAnimationFrame(tick) : done()
      }
      requestAnimationFrame(tick)
    })
    const s = gaps.slice(12).sort((a, b) => a - b)
    const painter = document.querySelector('canvas.ft-name-ink').dataset.painter
    return { fps: Math.round(1000 / (s.reduce((a, b) => a + b, 0) / s.length)), p95: Math.round(s[Math.floor(s.length * 0.95)]), js: +((window.__js - js) / gaps.length).toFixed(1), painter }
  })
  console.log(`${process.env.TAG || 'new'} ${w}x${h} cpu/${rate} ${mode}: ${out.fps} fps, slowest 5% over ${out.p95} ms, script ${out.js} ms a frame, ${out.painter}`)
  await ctx.close()
}
await b.close()
