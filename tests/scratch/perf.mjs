// Frames a second and script time on the board, before (main, 4174) and after (this branch, 4173).
import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const b = await chromium.launch()
const NEW = 'http://localhost:4173/'
const OLD = 'http://localhost:4174/'
const calmAt = process.env.SCENES === 'phone' ? [[390, 844, 1, 8], [390, 844, 4, 8], [390, 844, 4, 4]] : [[1440, 900, 1, 8]]
for (const round of [1, 2])
for (const [w, h, rate, cores] of calmAt) {
  for (const [tag, base, calm] of [['before', OLD, ''], ['after, full', NEW, '0'], ['after, calm', NEW, '1'], ...(process.env.SCENES === 'desk' ? [] : [['after, as it decides', NEW, '']])]) {
    if (cores === 4 && calm) continue
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', deviceScaleFactor: w < 500 ? 2 : 1, hasTouch: w < 500, isMobile: w < 500 })
    await ctx.addInitScript(([cores, calm]) => {
      window.__js = 0
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); window.__js += performance.now() - a })
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => cores })
      localStorage.setItem('portfolio-theme', 'dark')
      sessionStorage.setItem('portfolio-intro-seen', '1')
      sessionStorage.setItem('board-rang', '1')
      if (calm) sessionStorage.setItem('board-calm', calm)
    }, [cores, calm])
    const page = await ctx.newPage()
    await page.goto(base, { waitUntil: 'load' })
    await page.waitForTimeout(calm === '' && base === NEW && cores > 4 ? 12000 : 4500)
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    for (const mode of ['still', 'moving']) {
      const out = await page.evaluate(async (mode) => {
        const el = document.querySelector('.hb-board'), r = el.getBoundingClientRect()
        const gaps = []
        let last = performance.now()
        const t0 = last
        const js = window.__js
        await new Promise((done) => {
          const tick = (t) => {
            gaps.push(t - last); last = t
            const p = (t - t0) / 1000
            if (mode === 'moving') {
              const x = r.x + r.width * (0.5 + 0.46 * Math.sin(p * 2)), y = r.y + r.height * (0.4 + 0.3 * Math.sin(p * 5))
              const at = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(2, x)), y) || el
              at.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: x, clientY: y }))
            }
            p < 2.5 ? requestAnimationFrame(tick) : done()
          }
          requestAnimationFrame(tick)
        })
        const s = gaps.slice(10).sort((a, b) => a - b)
        return { fps: Math.round(1000 / (s.reduce((a, b) => a + b, 0) / s.length)), p95: Math.round(s[Math.floor(s.length * 0.95)]), js: +((window.__js - js) / gaps.length).toFixed(1) }
      }, mode)
      console.log(`${round} ${tag.padEnd(20)} ${w}x${h} cpu/${rate} cores ${cores} ${mode}: ${out.fps} fps, slowest 5% over ${out.p95} ms, script ${out.js} ms a frame`)
    }
    await ctx.close()
  }
}
await b.close()
