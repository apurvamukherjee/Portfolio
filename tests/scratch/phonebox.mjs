// On a phone, live: does the evidence box open, on a fresh page, after the look-back, and after a book has closed?
import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await { chromium, webkit }[NAME].launch()
for (const before of ['nothing', 'look', 'book-escape', 'book-button', 'torch']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', deviceScaleFactor: 2, hasTouch: true, isMobile: true })
  await ctx.addInitScript(() => { sessionStorage.setItem('board-rang', '1'); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-calm', '0') })
  const page = await ctx.newPage()
  await page.goto('https://apurva.space/', { waitUntil: 'load' })
  await wait(5000)
  if (before === 'look') { for (let i = 0; i < 3; i++) { await page.locator('.hb-figure-btn').tap({ force: true }); await wait(350) } await wait(7000) }
  if (before === 'torch') { await page.locator('.hb-torch').tap(); await wait(700); await page.locator('.hb-torch').tap(); await wait(700) }
  if (before.startsWith('book')) {
    await page.getByRole('button', { name: 'Open Frost' }).tap()
    await page.getByRole('dialog').first().waitFor()
    await wait(2300)
    if (before === 'book-escape') await page.keyboard.press('Escape')
    else await page.getByRole('dialog').getByRole('button', { name: /close/i }).first().tap()
    await page.getByRole('dialog').first().waitFor({ state: 'detached' })
    await wait(1500)
  }
  await page.evaluate(() => (document.querySelector('.hb-scroller').scrollLeft = 9999))
  await wait(700)
  const look = () => page.evaluate(() => {
    const r = document.querySelector('[data-box]').getBoundingClientRect()
    const s = document.querySelector('.hb-scroller')
    const x = r.left + r.width / 2, y = r.top + r.height / 2
    const hit = document.elementFromPoint(x, y)
    return JSON.stringify({ x: Math.round(x), y: Math.round(y), w: Math.round(r.width), h: Math.round(r.height), left: Math.round(s.scrollLeft), max: s.scrollWidth - s.clientWidth, pageY: Math.round(scrollY), hit: hit && (hit.closest('button,a')?.outerHTML.slice(0, 90) ?? hit.className?.baseVal ?? hit.className) })
  })
  console.log(before, await look())
  await page.screenshot({ path: `out/before-${before}.jpg`, type: 'jpeg', quality: 80 })
  const err = await page.locator('[data-box]').tap({ timeout: 6000 }).then(() => '', (e) => e.message.split('\n').slice(0, 12).join(' | '))
  await wait(900)
  console.log(before, (await page.getByRole('spinbutton').count()) === 4 ? 'OPENS' : 'DOES NOT OPEN', err.slice(0, 600), await look())
  await page.screenshot({ path: `out/after-${before}.jpg`, type: 'jpeg', quality: 80 })
  await ctx.close()
}
await b.close()
