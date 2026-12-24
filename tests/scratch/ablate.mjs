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
const V = {
  everything: '',
  'cue arrow': still('.ws-cue-arrow'),
  'cue and lamp': still('.ws-cue-arrow,.hb-lamp'),
  'cue, lamp, header': still('.ws-cue-arrow,.hb-lamp,.site-header-wrap *,.site-header-wrap *::before,.site-header-wrap *::after'),
  'all but the header and lamp': still('.hb-room *,.hb-figure *,.hb-figure-btn,.ws-cue-arrow'),
  'all in the stage but lamp': still('.hb-stage *:not(.hb-lamp),.hb-stage *::before,.hb-stage *::after'),
  'all in the stage': still('.hb-stage *,.hb-stage *::before,.hb-stage *::after'),
  'all outside the stage': still('body *:not(.hb-stage):not(.hb-stage *)'),
  'nothing moves': still('*,*::before,*::after'),
  'no filters': '.hb-stage *{filter:none!important}',
  'no masks': '.hb-stage *,.hb-stage *::after{mask:none!important;-webkit-mask:none!important}',
  'no blends': '*{mix-blend-mode:normal!important}',
  'no shadows': '.hb-stage *{box-shadow:none!important}',
  'no sway': still('.hb-sway'),
  'no rain, no sway': still('.hb-sway') + '.hb-rain' + none,
  'no rain, no dust, no sway': still('.hb-sway') + '.hb-rain,.hb-dust' + none,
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
