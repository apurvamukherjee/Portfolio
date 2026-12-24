// The tank up close and the bike on its street. ARGS: { sizes, themes }
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const A = JSON.parse(process.env.ARGS || '{}'), NAME = process.env.BROWSER || 'chromium'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await { chromium, firefox, webkit }[NAME].launch()
for (const [w, h, scale = 2, touch = false] of A.sizes) for (const theme of A.themes ?? ['dark', 'light']) {
  const o = { viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: theme }
  if (touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
  const ctx = await b.newContext(o)
  await ctx.addInitScript((t) => { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') }, theme)
  const page = await ctx.newPage(); const errs = []
  page.on('pageerror', (e) => errs.push(e.message))
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 30000 }); await wait(1500)
  await page.evaluate(() => { const e = document.querySelector('.st-kerb'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * 0.35, behavior: 'instant' }) }); await wait(2200)
  const tag = `${NAME}-${w}-${theme}`
  await page.screenshot({ path: `out/${tag}-street.png` })
  const k = await page.locator('.st-bike').boundingBox()
  await page.screenshot({ path: `out/${tag}-tank.png`, clip: { x: k.x + k.width * 0.36, y: k.y + k.height * 0.08, width: k.width * 0.36, height: k.height * 0.32 } })
  console.log(tag, Math.round(k.width), 'px wide,', errs.length, 'errors', errs[0] ?? '')
  await ctx.close()
}
await b.close()
