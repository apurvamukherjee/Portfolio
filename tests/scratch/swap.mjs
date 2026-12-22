// With motion on: does each picture take over when it is chosen, at a normal pace and in a hurry?
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
const NAME = process.env.BROWSER
fs.mkdirSync(`shots/${NAME}`, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await { chromium, firefox, webkit }[NAME].launch()
let bad = 0
for (const vp of [{ id: 1440, w: 1440, h: 900 }, { id: 390, w: 390, h: 844, touch: true }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: !!vp.touch, reducedMotion: 'no-preference' })
  await ctx.addInitScript(() => sessionStorage.setItem('portfolio-intro-seen', '1'))
  const page = await ctx.newPage()
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  await wait(3000)
  await page.locator('button[aria-label="Open Bezel"]').first().dispatchEvent('click')
  await page.waitForFunction(() => document.querySelector('.ob-overlay') && !document.querySelector('.is-moving'), null, { timeout: 30000 })
  const state = () => page.evaluate(() => [...document.querySelectorAll('.ob-photo .aspect-video > div > img')].map((i) => `${i.src.split('/').pop()}@${(+getComputedStyle(i).opacity).toFixed(2)}`))
  for (let i = 2; i <= 7; i++) {
    await page.keyboard.press('ArrowRight')
    await wait(2500)
    const s = await state()
    const ok = s.length === 1 && s[0].endsWith('@1.00')
    if (!ok) bad++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${NAME} ${vp.id} picture ${i}: ${s.join(' ')}`)
    if (i === 2) await page.screenshot({ path: `shots/${NAME}/swap-${vp.id}.jpg`, type: 'jpeg', quality: 80 })
  }
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
  await wait(3000)
  const s = await state()
  if (s.length !== 1) bad++
  console.log(`${s.length === 1 ? 'ok  ' : 'FAIL'} ${NAME} ${vp.id} three quick presses: ${s.join(' ')}`)
  await ctx.close()
}
await browser.close()
console.log(bad ? `${bad} problem(s)` : 'all fine')
