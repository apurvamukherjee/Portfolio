// What each part of the room costs: frames a second with it hidden, on one page.
import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const b = await chromium.launch()
const [w, h] = (process.env.SIZE || '1440x900').split('x').map(Number)
const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', deviceScaleFactor: w < 500 ? 2 : 1, hasTouch: w < 500, isMobile: w < 500 })
await ctx.addInitScript(() => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })
  localStorage.setItem('portfolio-theme', 'dark')
  sessionStorage.setItem('portfolio-intro-seen', '1')
  sessionStorage.setItem('board-rang', '1')
})
const page = await ctx.newPage()
await page.goto('http://localhost:4173/', { waitUntil: 'load' })
await page.waitForTimeout(4500)
if (w < 500) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
const none = '{display:none!important}'
const V = {
  everything: '',
  rain: '.hb-rain' + none,
  lightning: '.hb-flash,.hb-bolt,.hb-roof-figure,.hb-board-flash' + none,
  'board flash only': '.hb-board-flash' + none,
  train: '.hb-train' + none,
  shade: '.hb-fig-shade' + none,
  'shade still': '.hb-fig-shade{animation:none!important}',
  bars: '.hb-bars,.hb-sill' + none,
  caution: '.hb-caution' + none,
  torch: '.hb-torch' + none,
  floor: '.hb-thing,.hb-phone' + none,
  clock: '.hb-clock' + none,
  steam: '.hb-steam' + none,
  halftone: '.hb-board-light::after' + none,
  cone: '.hb-cone' + none,
  'dust, moth, lamp': '.hb-dust,.hb-lamp' + none,
  strings: '.hb-strings' + none,
  sway: '.hb-sway{animation:none!important}',
  figure: '.hb-figure' + none,
  'city svg': '.hb-city-svg' + none,
  'all of outside': '.hb-outside,.hb-panes' + none,
  name: '.hb-name' + none,
  'still room': '.hb-stage *,.hb-stage *::before,.hb-stage *::after{animation:none!important}.hb-rain{display:none!important}',
  'everything again': '',
}
for (const [name, css] of Object.entries(V)) {
  const fps = await page.evaluate(async (css) => {
    let s = document.getElementById('ablate') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'ablate' }))
    s.textContent = css
    await new Promise((r) => setTimeout(r, 350))
    let n = 0
    const t0 = performance.now()
    await new Promise((done) => {
      const tick = () => { n++; if (performance.now() - t0 < 2200) requestAnimationFrame(tick); else done() }
      requestAnimationFrame(tick)
    })
    return n / ((performance.now() - t0) / 1000)
  }, css)
  console.log(`without ${name.padEnd(20)} ${fps.toFixed(1)} fps`)
}
await b.close()
