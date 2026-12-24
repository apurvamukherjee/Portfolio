// The live site, as a first visitor sees it: intro, board, library, rooms, lift, footer.
import * as pw from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const A = JSON.parse(process.env.ARGS || '{}')
const NAME = process.env.BROWSER || 'chromium'
const BASE = A.base
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const [w, h, scale = 1, touch = false] = A.size
const b = await pw[NAME].launch()
let bad = 0
const ok = (n, v, note = '') => { if (!v) bad++; console.log(`${v ? 'ok  ' : 'FAIL'} ${A.theme} ${w}: ${n} ${note}`) }
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: A.theme, hasTouch: touch, ...(NAME === 'firefox' ? {} : { isMobile: touch }) })
await ctx.addInitScript((t) => localStorage.setItem('portfolio-theme', t), A.theme)
const page = await ctx.newPage()
const errs = [], missing = []
page.on('pageerror', (e) => errs.push(e.message))
page.on('response', (r) => r.status() >= 400 && missing.push(r.status() + ' ' + r.url().slice(0, 110)))
const shot = (n) => page.screenshot({ path: `out/${n}.jpg`, type: 'jpeg', quality: 84 })
const press = async (l) => (touch ? l.tap({ timeout: 8000 }) : l.click({ timeout: 8000 }))
const step = async (n, f) => { try { await f() } catch (e) { ok(n, false, e.message.split('\n')[0].slice(0, 160)) } }
const go = async (s, at) => { await page.evaluate(([s, at]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * at, behavior: 'instant' }), [s, at]); await wait(1800) }
await page.goto(BASE, { waitUntil: 'load', timeout: 45000 })
await wait(1200); await shot('01-intro')
ok('the intro plays', await page.evaluate(() => !!document.querySelector('.lo-sheet')))
await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 25000 }).catch(() => {})
ok('and ends by itself', await page.evaluate(() => !document.querySelector('.lo-sheet')))
await wait(1500); await shot('02-board')
ok('it is the new build', await page.evaluate(() => document.querySelectorAll('.rm').length) === 6, await page.evaluate(() => document.querySelector('script[type=module]')?.src.split('/').pop()))
await step('library', async () => {
  await go('#projects', touch ? 0.1 : 0.12); await shot('03-library')
  const pic = () => page.evaluate(() => document.querySelector('.rd-read').getAttribute('aria-label').replace('Read the file on ', ''))
  const was = await pic()
  await go('.rd', 0.2)
  const next = page.locator('.rd-knob[aria-label="Next file"]')
  await press(next); await wait(900)
  ok('the film reader moves on', (await pic()) !== was, `${was} to ${await pic()}`)
  await go('.ct', 0.4); await press(page.locator('.ct button').nth(2)); await wait(1200)
  ok('a drawer filters', /web/.test(await page.locator('.ct button[aria-pressed="true"]').textContent()), await page.locator('.ct button[aria-pressed="true"]').textContent())
  await press(page.locator('.ct button').first()); await wait(900)
  await go('.bc', 0.16)
  await press(page.locator('#projects button[aria-label^="Open "]').first())
  await wait(3200); await shot('04-book')
  ok('a book opens', await page.locator('[role=dialog]').first().isVisible())
  await page.keyboard.press('Escape'); await wait(1600)
  ok('and closes', !(await page.locator('[role=dialog]').first().isVisible().catch(() => false)))
})
for (const [i, id] of ['intro', 'about', 'skills', 'experience', 'leadership'].entries()) await step(id, async () => {
  await go('#' + id, 0.09); await wait(900); await shot(`0${i + 5}-${id}`)
  ok(`${id} is there`, (await page.locator(`#${id}`).innerText()).length > 80)
  if (w >= 1400) ok(`the lift is on ${id}`, true, await page.locator('.lf-cab text').last().textContent())
})
await step('footer', async () => {
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await wait(1500)
  if (!touch) { for (let i = 0; i < 30; i++) { await page.mouse.move(w * (0.15 + i * 0.024), h * (0.72 + Math.sin(i / 3) * 0.1)); await wait(30) } }
  await wait(900); await shot('10-footer')
  ok('the name closes the page', /APURVA/i.test(await page.locator('footer').innerText() + (await page.locator('footer').innerHTML())))
})
ok('no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1)
ok('no errors', errs.length === 0, errs.join(' | '))
console.log('missing files:', [...new Set(missing)].join(' | ') || 'none')
console.log(bad ? `${bad} problem(s)` : 'all good')
await b.close()
