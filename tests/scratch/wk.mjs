// Where the time goes in Safari's engine: the picture itself, or what lies over it.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const b = await { chromium, firefox, webkit }[process.env.BROWSER].launch()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
await p.setContent('<canvas id=c width=1440 height=900></canvas>')
console.log('sources:', await p.evaluate(async () => {
  const c = document.getElementById('c').getContext('2d')
  const make = () => { const s = document.createElement('canvas'); s.width = 560; s.height = 720; const k = s.getContext('2d'); for (let i = 0; i < 60; i++) { k.fillStyle = `hsl(${i * 6} 60% 50%)`; k.fillRect((i * 37) % 500, (i * 91) % 660, 60, 60) } return s }
  const sheets = Array.from({ length: 40 }, make)
  const maps = await Promise.all(sheets.map((s) => createImageBitmap(s)))
  const urls = await Promise.all(sheets.map(async (s) => { const i = new Image(); i.src = s.toDataURL(); await i.decode(); return i }))
  const run = (from, scale) => { const t = performance.now(); let n = 0; while (performance.now() - t < 1200) { for (let i = 0; i < 40; i++) c.drawImage(from[i], (i * 97) % 1300 - 100, (i * 53) % 500 - 50, 560 * scale, 720 * scale); c.getImageData(0, 0, 1, 1); n++ } return ((performance.now() - t) / n).toFixed(1) + ' ms' }
  const out = []
  for (const scale of [1, 0.45]) for (const [k, v] of [['canvas', sheets], ['bitmap', maps], ['image', urls]]) out.push(`${k} x${scale} ${run(v, scale)}`)
  return out.join(', ')
}))
await p.close()
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
await ctx.addInitScript(() => { localStorage.setItem('portfolio-theme', 'dark'); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') })
const page = await ctx.newPage()
await page.goto('http://localhost:4173/', { waitUntil: 'load' }); await wait(3000)
const fps = (ms = 2500) => page.evaluate((ms) => new Promise((done) => { let n = 0; const t0 = performance.now(); const k = (t) => { n++; t - t0 < ms ? requestAnimationFrame(k) : done(Math.round(n * 1000 / (t - t0))) }; requestAnimationFrame(k) }), ms)
await page.evaluate(() => { const e = document.querySelector('.st-kerb'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * 0.42, behavior: 'instant' }) }); await wait(2000)
console.log('street', await fps())
await page.evaluate(() => document.querySelector('.st-bike').click()); await wait(1500); console.log('bike on', await fps())
await page.evaluate(() => document.querySelector('.st-go').click()); await page.waitForSelector('.nr[data-ready]', { timeout: 30000 }); await wait(1500)
await page.evaluate(() => document.querySelector('.nr-cruise').click()); await wait(4000)
const size = () => page.evaluate(() => { const c = document.querySelector('.nr-road'); return `${c.width}x${c.height}` })
console.log('ride', await fps(), await size())
for (const css of ['.nr-edge{display:none}', '.nr-dash{display:none}', '.nr-edge,.nr-dash,.nr-top,.nr-slip-spot{display:none}', '.nr-road{visibility:hidden}', '.nr-needle{will-change:auto!important;transform:none!important}']) {
  await page.evaluate((css) => { (document.getElementById('try') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'try' }))).textContent = css }, css)
  await wait(500); console.log(css, await fps(), await size())
}
await b.close()
