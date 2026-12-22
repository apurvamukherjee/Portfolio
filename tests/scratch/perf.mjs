// Frames a second and script time while the name is stirred, on a full-speed and a slowed-down CPU.
import { chromium } from 'playwright'
const b = await chromium.launch()
for (const [w, h, rate] of [[1440, 900, 1], [1440, 900, 4], [1440, 900, 6], [390, 844, 4]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark' })
  await ctx.addInitScript(() => { localStorage.setItem('portfolio-theme', 'dark'); sessionStorage.setItem('portfolio-intro-seen', '1') })
  const page = await ctx.newPage()
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  await page.waitForTimeout(1200)
  for (let i = 0; i < 6; i++) { await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: 'instant' })); await page.waitForTimeout(200) }
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate })
  const out = await page.evaluate(async () => {
    const el = document.querySelector('.ft-name'), r = el.getBoundingClientRect()
    const gaps = []
    let last = performance.now()
    const t0 = last
    await new Promise((done) => {
      const tick = (t) => {
        gaps.push(t - last); last = t
        const p = (t - t0) / 1000
        el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: r.x + r.width * (0.5 + 0.48 * Math.sin(p * 2)), clientY: r.y + r.height * (0.6 + 0.25 * Math.sin(p * 5)) }))
        p < 6 ? requestAnimationFrame(tick) : done()
      }
      requestAnimationFrame(tick)
    })
    const s = gaps.slice(120).sort((a, b) => a - b)
    const paper = document.querySelector('canvas.ft-name-ink')
    return { fps: Math.round(1000 / (s.reduce((a, b) => a + b, 0) / s.length)), p95: Math.round(s[Math.floor(s.length * 0.95)]), canvas: paper.width }
  })
  console.log(`perf ${w}x${h} cpu/${rate}: ${out.fps} fps, slowest 5% over ${out.p95} ms, canvas ${out.canvas}`)
  await ctx.close()
}
await b.close()
