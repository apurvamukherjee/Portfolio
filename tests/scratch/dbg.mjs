import { webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const b = await webkit.launch()
for (const [w, h, touch] of [[1440, 900, false], [390, 844, true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, colorScheme: 'dark' })
  await ctx.addInitScript(() => { sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('pageerror', e.message))
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  await page.waitForTimeout(2500)
  await page.evaluate(() => scrollTo({ top: document.querySelector('#projects').getBoundingClientRect().top + scrollY - 40, behavior: 'instant' }))
  await page.waitForTimeout(900)
  const look = () => page.evaluate(() => { const b = document.querySelectorAll('.ct button')[3], r = b.getBoundingClientRect(), at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { y: Math.round(scrollY), box: [r.x, r.y, r.width, r.height].map(Math.round).join(' '), hit: at?.className?.baseVal ?? at?.className, pressed: [...document.querySelectorAll('.ct button[aria-pressed="true"]')].map((x) => x.textContent).join() } })
  console.log(w, 'before', JSON.stringify(await look()))
  const t0 = Date.now()
  try { const l = page.locator('.ct button').nth(3); touch ? await l.tap({ timeout: 8000 }) : await l.click({ timeout: 8000 }); console.log('pressed after', Date.now() - t0) } catch (e) { console.log('press failed', e.message.slice(0, 900)) }
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(400); console.log(Date.now() - t0, JSON.stringify(await look())) }
  await page.screenshot({ path: `out/${w}.jpg`, type: 'jpeg' })
  await ctx.close()
}
await b.close()
