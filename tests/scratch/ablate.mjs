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
  sessionStorage.setItem('board-calm', '1')
})
const page = await ctx.newPage()
await page.goto('http://localhost:4173/', { waitUntil: 'load' })
await page.waitForTimeout(4500)
if (w < 500) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
const none = '{display:none!important}'
const V = {
  everything: '',
  lamp: '.hb-lamp' + none,
  'lamp still': '.hb-lamp{animation:none!important}',
  cone: '.hb-cone' + none,
  figure: '.hb-figure' + none,
  strings: '.hb-strings' + none,
  rain: '.hb-rain' + none,
  bars: '.hb-bars,.hb-sill' + none,
  'all of outside': '.hb-outside,.hb-panes' + none,
  name: '.hb-name' + none,
  'dark sheet': '.hb-dark' + none,
  'look dim': '.hb-look-dim' + none,
  'fig cast and shade': '.hb-fig-cast,.hb-fig-shade' + none,
  'board light': '.hb-board-light' + none,
  room: '.hb-room' + none,
  header: '.site-header-wrap' + none,
  'header still': '.site-header-wrap *,.site-header-wrap *::before,.site-header-wrap *::after{animation:none!important}',
  'stage gone': '.hb-stage>*' + none,
  'nothing moves': '*,*::before,*::after{animation:none!important}',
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
