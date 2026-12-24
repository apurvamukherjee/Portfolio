// The live site as a visitor gets it: the intro into the board, then the torch, the box, the look-back and a book.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER
const [size, theme] = process.env.SCENES.split(',')
const BASE = 'https://apurva.space/'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const phone = size === 'phone'
const vp = phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const b = await { chromium, firefox, webkit }[NAME].launch()
const open = async (first) => {
  const ctx = await b.newContext({ viewport: vp, colorScheme: theme, deviceScaleFactor: 2, hasTouch: phone, ...(NAME === 'firefox' ? {} : { isMobile: phone }) })
  await ctx.addInitScript(([t, first]) => {
    localStorage.setItem('portfolio-theme', t)
    sessionStorage.setItem('board-rang', '1')
    if (!first) { sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-calm', '0') }
  }, [theme, first])
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
  page.on('response', (r) => { if (r.status() >= 400) console.log('missing', r.status(), r.url().slice(0, 120)) })
  return { ctx, page }
}
const say = (ok, what) => console.log(ok ? 'ok  ' : 'FAIL', what)
const shot = (page, name) => page.screenshot({ path: `out/${name}.jpg`, type: 'jpeg', quality: 88 })
const press = (l) => (phone ? l.tap({ force: true }) : l.click({ force: true }))
{
  const { ctx, page } = await open(true)
  await page.goto(BASE, { waitUntil: 'commit' })
  for (const at of [900, 1500, 1700, 1700]) { await wait(at); await shot(page, `intro-${at}-${Date.now() % 100000}`) }
  await page.waitForFunction(() => { const all = [...document.querySelectorAll('[data-photo]')]; return all.length === 24 && all.every((x) => +getComputedStyle(x).opacity > 0.95) }, null, { timeout: 25000 }).then(() => say(true, 'the intro ends on the board with 24 photos up'), () => say(false, 'the intro never reached the full board'))
  await ctx.close()
}
const { ctx, page } = await open(false)
await page.goto(BASE, { waitUntil: 'load' })
await page.waitForFunction(() => [...document.querySelectorAll('[data-photo]')].length === 24 && [...document.querySelectorAll('[data-photo]')].every((x) => +getComputedStyle(x).opacity > 0.95), null, { timeout: 25000 }).catch(() => say(false, 'photos up'))
await wait(1800)
await shot(page, 'board')
say((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1, 'no sideways scroll')
await press(page.locator('.hb-torch'))
await page.locator('.hb-ink').waitFor({ timeout: 8000 }).then(() => say(true, 'the purple torch shows the ink'), () => say(false, 'the purple torch'))
await wait(700)
await shot(page, 'torch')
await press(page.locator('.hb-torch'))
await wait(700)
for (let i = 0; i < 3; i++) { await press(page.locator('.hb-figure-btn')); await wait(350) }
await wait(1700)
say((await page.locator('.hb-section.is-look').count()) === 1, 'the third press makes him look back')
await shot(page, 'look-back')
await wait(4200)
const photo = page.getByRole('button', { name: phone ? 'Open Frost' : 'Open Parley' })
await press(photo)
await page.getByRole('dialog').first().waitFor({ timeout: 8000 }).then(() => say(true, 'a photo opens its book'), () => say(false, 'a photo opens its book'))
await wait(2300)
await shot(page, 'book')
await page.keyboard.press('Escape')
await page.getByRole('dialog').first().waitFor({ state: 'detached', timeout: 8000 }).then(() => say(true, 'the book closes'), () => say(false, 'the book closes'))
if (phone) await page.evaluate(() => (document.querySelector('.hb-scroller').scrollLeft = 9999))
await wait(500)
await press(page.locator('[data-box]'))
const wheels = page.getByRole('spinbutton')
await wheels.first().waitFor({ timeout: 8000 })
await wait(400)
await shot(page, 'box')
for (let i = 0; i < 4; i++) {
  for (let n = 0; n < 10 && !(await wheels.nth(i).getAttribute('aria-valuetext'))?.includes('lit'); n++) await press(page.getByRole('button', { name: `Wheel ${i + 1} up` }))
}
await page.locator('.hb-verdict').waitFor({ timeout: 25000 }).then(() => say(true, 'the box opens and the photos turn into the picture'), () => say(false, 'the ending'))
await wait(900)
await shot(page, 'ending')
await press(page.getByRole('button', { name: 'Put it all back' }))
await page.locator('.hb-reveal').waitFor({ state: 'detached', timeout: 20000 }).then(() => say(true, 'everything goes back up'), () => say(false, 'everything goes back up'))
await ctx.close()
await b.close()
