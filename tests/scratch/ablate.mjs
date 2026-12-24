// What each part of the room costs: frames a second with it hidden, on one page.
import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const b = await chromium.launch()
const [w, h] = (process.env.SIZE || '1440x900').split('x').map(Number)
const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', deviceScaleFactor: w < 500 ? 2 : 1, hasTouch: w < 500, isMobile: w < 500 })
await ctx.addInitScript((calm) => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })
  localStorage.setItem('portfolio-theme', 'dark')
  sessionStorage.setItem('portfolio-intro-seen', '1')
  sessionStorage.setItem('board-rang', '1')
  sessionStorage.setItem('board-calm', calm)
}, process.env.SCENES)
const page = await ctx.newPage()
await page.goto('http://localhost:4173/', { waitUntil: 'load' })
await page.waitForTimeout(4500)
if (w < 500) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
const none = '{display:none!important}'
const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.timeline === document.timeline).map((a) => {
  const t = a.effect.target, r = t.getBoundingClientRect(), c = String(t.className.baseVal ?? t.className).slice(0, 44)
  return r.bottom < 0 || r.top > innerHeight ? 'below: ' + (a.animationName || 'waapi') : `${a.animationName || 'waapi'} ${a.effect.pseudoElement || ''} ${t.localName}.${c} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`
}))
const count = {}
for (const r of running) count[r] = (count[r] ?? 0) + 1
console.log(Object.entries(count).map(([k, n]) => `${n} ${k}`).join('\n'))
const still = (sel) => `${sel}{animation:none!important}`
const flat = (sel) => `${sel}{filter:none!important}`
const V = {
  everything: '',
  'no filters': flat('.hb-stage *'),
  'no filters on the papers': flat('.hb-items *'),
  'none on the map': flat('.hb-board>svg *'),
  'none on the name': flat('.hb-name *'),
  'none on the figure': flat('.hb-figure *'),
  'none on the floor': flat('.hb-room>:not(.hb-frame),.hb-room>:not(.hb-frame) *'),
  'none in the glass': flat('.hb-over *'),
  'none outside': flat('.hb-outside *,.hb-panes *'),
  'none on photos': flat('.hb-items img'),
  'none on drawings': flat('.hb-items svg'),
  'none on divs': flat('.hb-items div'),
  'none on the bulb': flat('.hb-lamp *,.hb-cone,.hb-dust *'),
  'none in the header': flat('.site-header-wrap *'),
  'cue arrow': still('.ws-cue-arrow'),
  'no sway': still('.hb-sway'),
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
