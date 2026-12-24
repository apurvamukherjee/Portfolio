// Presses everything in the building and checks that it did what it says.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER || 'chromium'
const A = JSON.parse(process.env.ARGS || '{}')
const BASE = JSON.parse(process.env.ARGS || '{}').base || 'http://localhost:4173/'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await { chromium, firefox, webkit }[NAME].launch()
let bad = 0
const ok = (what, pass, extra = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${what} ${extra}`) }
for (const [w, h, scale = 1, touch = false, reduced = false] of A.sizes ?? [[1440, 900]]) {
  const tag = `${NAME} ${w}x${h}${reduced ? ' reduced' : ''}`
  console.log('==', tag)
  const o = { viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: 'dark', reducedMotion: reduced ? 'reduce' : 'no-preference' }
  if (touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
  const ctx = await b.newContext(o)
  await ctx.addInitScript(() => { try { localStorage.setItem('portfolio-theme', 'dark'); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') } catch {} })
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/googletag|404|403|ERR_|Failed to load|NetworkError|CORS|Cross-Origin|access control/i.test(m.text()) && errs.push(m.text().slice(0, 200)))
  const shot = (n) => page.screenshot({ path: `out/${w}-${reduced ? 'r-' : ''}${n}.jpg`, type: 'jpeg', quality: 82 })
  const go = async (sel, off = 0.3) => { await page.evaluate(([s, f]) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * f, behavior: 'instant' }) }, [sel, off]); await wait(900) }
  const css = (sel, p) => page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s))[p], [sel, p])
  const press = async (sel) => { const l = page.locator(sel).first(); touch ? await l.tap({ timeout: 25000 }) : await l.click({ timeout: 25000 }) }
  const step = async (name, f) => { try { await f() } catch (e) { ok(name, false, e.message.split('\n')[0].slice(0, 200)) } }
  await page.goto(BASE, { waitUntil: 'load' })
  await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 20000 })
  await wait(1500)

  await step('archive', async () => {
    await go('#projects', 0.05)
    const target = await page.evaluate(() => { const e = document.querySelector('#projects .ct button:nth-of-type(4), #projects [class*="ct-"] button:nth-of-type(4)'); const r = e.getBoundingClientRect(); const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return `${e.textContent} at ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}, on top: ${at?.tagName}.${at?.className?.baseVal ?? at?.className}` })
    console.log('    drawer:', target)
    await press('#projects .ct button:nth-of-type(4), #projects [class*="ct-"] button:nth-of-type(4)').catch((e) => console.log('    press failed:', e.message.split('\n').slice(0, 12).join(' / ')))
    await page.waitForFunction(() => /games/.test(document.querySelector('.ct button[aria-pressed="true"]').textContent), null, { timeout: 6000 }).catch(() => {})
    const pressed = await page.evaluate(() => [...document.querySelectorAll('#projects button[aria-pressed="true"], #projects [aria-checked="true"]')].map((x) => x.textContent).join('|'))
    ok('a card drawer filters the shelves', /games|web|mac|mobile|lab|offline/.test(pressed), pressed)
    await shot('archive-filtered')
    await page.evaluate(() => [...document.querySelectorAll('#projects button')].find((x) => /^all/.test(x.textContent.trim()))?.click())
    await wait(600)
    await go('.bc-cat', 0.5)
    await press('.bc-cat button'); await wait(500)
    ok('the cat answers', await page.locator('.ks-quip').first().isVisible()); await shot('cat')
    const first = page.locator('#projects button[aria-label^="Open "]').first()
    await first.scrollIntoViewIfNeeded(); await wait(400)
    touch ? await first.tap() : await first.click(); await wait(500)
    if (!(await page.locator('[role="dialog"]').count())) { touch ? await first.tap() : await first.click() }
    await wait(900); await shot('book-mid'); await wait(1600)
    ok('a book opens', (await page.locator('[role="dialog"]').count()) > 0); await shot('book-open')
    await page.keyboard.press('Escape'); await wait(1500)
    ok('and closes', (await page.locator('[role="dialog"]').count()) === 0)
  })
  await step('interview room', async () => {
    await go('.fo', 0.35); await shot('folder-mid'); await wait(1700)
    ok('the folder is open', (await page.evaluate(() => { const f = document.querySelector('.fo-flap'); const c = getComputedStyle(f); return c.visibility === 'hidden' || c.display === 'none' })))
    const readable = () => page.evaluate(() => [...document.querySelectorAll('.fo-sheet > *')].filter((e) => !e.matches('.fo-print')).every((e) => +getComputedStyle(e).opacity > 0.99))
    for (let i = 0; i < 20 && !(await readable()); i++) await wait(400)
    ok('and can be read', await readable())
    await go('.iv-mirror', 0.3); await press('.iv-mirror'); await wait(700)
    ok('the duck is behind the mirror', (await css('.iv-behind', 'opacity')) > 0.9 && (await page.locator('.iv-said').textContent()).includes('duck')); await shot('duck')
    await go('.cr', 0.2)
    await page.evaluate(() => [...document.querySelectorAll('.cr button')].find((x) => /skills/.test(x.textContent))?.click()); await wait(1800)
    ok('the terminal answers', /React/.test(await page.locator('.cr-screen').textContent())); await shot('terminal')
    await page.locator('.cr button[aria-label="Minimize window"]').click(); await wait(900)
    ok('and folds to its bar', (await page.evaluate(() => document.querySelector('.cr .hero-window').offsetHeight)) < 70); await shot('terminal-min')
    await page.locator('.cr button[aria-label="Minimize window"]').click(); await wait(600)
    ok('nothing pokes out of the monitor', await page.evaluate(() => document.querySelector('.cr .hero-window').getBoundingClientRect().right <= document.querySelector('.cr-screen').getBoundingClientRect().right))
  })
  await step('his room', async () => {
    await go('.hr-shelf', 0.6); await press('.hr-thing[aria-pressed]'); await wait(700)
    ok('the visor lifts', (await css('.hr-eyes', 'opacity')) == 1); await shot('visor')
    await go('.hr-frame', 0.1); await wait(1800); await press('.hr-frame [role="button"]'); await wait(400); await shot('lanterns')
    await go('.tg-line', 0.4); await wait(2300)
    ok('the tags count up', /550\+/.test(await page.locator('.tg-row').textContent().catch(() => '')), (await page.locator('.tg-num').allTextContents().catch(() => [])).join(' ')); await shot('tags')
    await go('.nb', 0.3); await wait(1500)
    ok('the marker is drawn', await page.evaluate(() => [...document.querySelectorAll('.nb-mark')].every((e) => getComputedStyle(e).backgroundSize.startsWith('100%'))))
  })
  await step('workshop', async () => {
    for (let i = 1; i <= 4; i++) { await page.evaluate((i) => { const e = document.querySelectorAll('.dr')[i]; scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * 0.4, behavior: 'instant' }) }, i - 1); await wait(1000) }
    await page.waitForFunction(() => [...document.querySelectorAll('.dr-lid')].every((e) => { const c = getComputedStyle(e); return c.visibility === 'hidden' || c.display === 'none' }), null, { timeout: 8000 }).catch(() => {})
    ok('all four drawers are open', await page.evaluate(() => [...document.querySelectorAll('.dr-lid')].every((e) => { const c = getComputedStyle(e); return c.visibility === 'hidden' || c.display === 'none' })))
    ok('44 tools', (await page.locator('.dr-slots li').count()) === 44)
    await go('.ws-stop', 0.6); await press('.ws-stop button'); await wait(300); await shot('jump-mid'); await wait(500)
    ok('the red button answers', /jumped/.test(await page.locator('.ws-stop p').textContent()))
    await go('.dr', 0.2)
    await press('.dr button[aria-label^="React.js"]'); await wait(2600)
    ok('a tool filters the archive', await page.evaluate(() => { const r = document.querySelector('#projects').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && /React/.test(document.querySelector('#projects').textContent) }), await page.evaluate(() => location.hash)); await shot('tech-filter')
  })
  await step('office', async () => {
    await go('.of-bay[data-now]', 0.15); await press('button.of-knob'); await wait(700)
    ok('knocking gets a note', /shipping/.test(await page.locator('.of-slip').textContent())); 
    await go('.of-slip', 0.7); await shot('knock')
  })
  await step('street', async () => {
    await go('.st-wall', 0.25); await wait(1800)
    ok('four posters, all stamped', await page.evaluate(() => document.querySelectorAll('.po').length === 4 && [...document.querySelectorAll('.po-seal')].every((e) => +getComputedStyle(e).opacity === 1))); await shot('posters')
    await go('.st-kerb', 0.4); await shot('bike'); await press('.st-bike'); await wait(500)
    ok('the headlight goes out', (await css('.st-beam', 'opacity')) == 0); await shot('bike-dark'); await press('.st-bike')
  })
  await step('the way down', async () => {
    await go('#intro .cn', 0.4); await press('#intro .cn-card'); await wait(2600)
    const top = await page.evaluate(() => document.querySelector('#about h2').getBoundingClientRect().top)
    ok('a note leads to the next floor', top > 0 && top < h * 0.6, `heading at ${Math.round(top)}`)
  })
  if (w >= 1400 && h >= 640) await step('lift', async () => {
    const seen = []
    for (const id of ['projects', 'intro', 'about', 'skills', 'experience', 'leadership']) { await go('#' + id, 0.1); seen.push(await page.locator('.lf-cab text').last().textContent()) }
    ok('the dial follows', seen.join('') === '54321G', seen.join(' '))
    const cab = await page.evaluate(() => { const r = document.querySelector('.lf-cab').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)] })
    ok('the cab is on screen', cab[0] > 0 && cab[1] < h, cab.join(' '))
    await go('footer', 0.42); await wait(700)
    ok('and he has got out at the bottom', (await css('.lf-me', 'opacity')) == 0); await shot('lift-empty')
    await press('.lf-btn[href="#skills"]'); await wait(2600)
    ok('a floor button goes there', await page.evaluate(() => Math.abs(document.querySelector('#skills').getBoundingClientRect().top) < innerHeight * 0.4))
    await go('footer', 0.42); await wait(500)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(900)
    for (let i = 0; i < 6; i++) { console.log('    lift me', await css('.lf-me', 'opacity'), 'dial', await page.locator('.lf-cab text').last().textContent()); if ((await css('.lf-me', 'opacity')) == 1) break; await wait(700) }
    ok('and he is back in it after a jump to the top', (await css('.lf-me', 'opacity')) == 1 && (await page.locator('.lf-cab text').last().textContent()) === '6', await page.locator('.lf-cab text').last().textContent())
  })
  await step('konami', async () => {
    if (touch) return
    for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k)
    await wait(1500)
    ok('the code makes it rain in front', reduced || (await page.evaluate(() => !!document.querySelector('canvas.fixed.z-40')))); await shot('matrix')
  })
  ok('no errors', errs.length === 0, errs.slice(0, 3).join(' | '))
  ok('no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  await ctx.close()
  // Straight to a section.
  for (const [url, id] of [['#experience', 'experience'], ['#leadership', 'leadership'], ['library/', 'projects']]) {
    const c2 = await b.newContext(o); const p2 = await c2.newPage()
    await p2.goto(BASE + url, { waitUntil: 'load' }); await wait(2600)
    const y = await p2.evaluate((id) => Math.round((document.querySelector(`#${id} h2`) ?? document.querySelector('#' + id)).getBoundingClientRect().top), id)
    ok(`link to ${url}`, y > 0 && y < h * 0.6, `heading at ${y}`)
    await c2.close()
  }
}
await b.close()
console.log(bad ? `${bad} FAILED` : 'all good')
