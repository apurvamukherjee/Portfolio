// The bike and the badge, close up. ARGS: { sizes, themes }
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER || 'chromium'
const A = JSON.parse(process.env.ARGS || '{}')
const BASE = A.base || 'http://localhost:4173/'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await { chromium, firefox, webkit }[NAME].launch()
let bad = 0
const ok = (what, pass, extra = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${what} ${extra}`) }
for (const [w, h, scale = 2, touch = false, reduced = false] of A.sizes ?? [[1440, 900, 2]]) for (const theme of A.themes ?? ['dark', 'light']) {
  const tag = `${w}-${theme}${reduced ? '-r' : ''}`
  console.log('==', NAME, tag)
  const o = { viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference' }
  if (touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
  const ctx = await b.newContext(o)
  await ctx.addInitScript((t) => { try { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') } catch {} }, theme)
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/googletag|404|403|ERR_|Failed to load|NetworkError|CORS|Cross-Origin|access control/i.test(m.text()) && errs.push(m.text().slice(0, 200)))
  const clip = async (sel, n, [t, r, bt, l]) => {
    const box = await page.locator(sel).first().boundingBox()
    if (!box) return console.log('no', sel)
    const x = Math.max(0, box.x - l), y = Math.max(0, box.y - t)
    await page.screenshot({ path: `out/${tag}-${n}.png`, clip: { x, y, width: Math.min(w - x, box.x + box.width + r - x), height: Math.min(h - y, box.y + box.height + bt - y) } })
  }
  const go = async (sel, off = 0.3) => { await page.evaluate(([s, f]) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * f, behavior: 'instant' }) }, [sel, off]); await wait(1100) }
  try {
    await page.goto(BASE, { waitUntil: 'load' })
    await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 20000 })
    await wait(1800)
    const L = [60, 40, 26, 26]
    await clip('.logo-badge', 'logo-top', L)
    await page.screenshot({ path: `out/${tag}-top.jpg`, type: 'jpeg', quality: 84 })
    if (!touch) { await page.locator('.logo-badge').first().hover(); await wait(900); await clip('.logo-badge', 'logo-hover', L); await page.mouse.move(w / 2, h / 2) }
    // Talk
    touch ? await page.locator('.logo-badge').first().tap() : await page.locator('.logo-badge').first().click()
    await wait(140); await clip('.logo-badge', 'logo-flash', [60, 300, 26, 26])
    await wait(700); await clip('.logo-badge', 'logo-talk', [60, 300, 26, 26])
    ok('he says hello', /Apurva/.test(await page.locator('.logo-badge [role=status]').textContent().catch(() => '')))
    await wait(2600)
    ok('and stops', (await page.locator('.logo-badge [role=status]').count()) === 0)
    // Swing with the scroll
    let most = 0
    for (let i = 0; i < 24; i++) {
      await page.evaluate(() => scrollBy({ top: 90, behavior: 'instant' })); await wait(16)
      if (i === 14) await clip('.logo-badge', 'logo-swing', L)
      most = Math.max(most, await page.evaluate(() => { const m = getComputedStyle(document.querySelector('.lg-hang')).transform.match(/matrix\(([^,]+), ([^,]+)/); return m ? Math.abs(Math.atan2(+m[2], +m[1]) * 57.3) : 0 }))
    }
    ok('the photo swings', reduced ? most < 0.5 : most > 2, `${most.toFixed(1)} deg`)
    await wait(2500)
    ok('and settles', (await page.evaluate(() => { const m = getComputedStyle(document.querySelector('.lg-hang')).transform.match(/matrix\(([^,]+), ([^,]+)/); return m ? Math.abs(Math.atan2(+m[2], +m[1]) * 57.3) : 0 })) < 0.6)
    if (!touch) {
      await page.mouse.move(w - 60, h - 80, { steps: 6 }); await wait(900); await clip('.logo-badge', 'logo-look', L)
      const eye = await page.evaluate(() => getComputedStyle(document.querySelector('.lg-eyes > g')).transform)
      ok('the eyes follow', reduced || /matrix/.test(eye) && Math.abs(+eye.split(',')[4]) > 8, eye)
    }
    await go('.cr', 0.15); await wait(1600); await clip('.cr', 'computer', [6, 6, 6, 6])
    ok('no bar on the old screen', await page.evaluate(() => { const e = document.querySelector('.cr [role=log]'), t = document.querySelector('.cr [role=toolbar]'); return e.offsetWidth === e.clientWidth && t.offsetHeight - t.clientHeight <= 1 }))
    ok('but it still scrolls', await page.evaluate(() => { const e = document.querySelector('.cr [role=log]'); return getComputedStyle(e).overflowY === 'auto' }))
    await go('.hr-shelf', 0.3); await page.screenshot({ path: `out/${tag}-shelf.jpg`, type: 'jpeg', quality: 84 })
    await go('.st-kerb', 0.35); await wait(900)
    await page.screenshot({ path: `out/${tag}-street.jpg`, type: 'jpeg', quality: 86 })
    await clip('.st-bike', 'bike', [30, 40, 70, 30])
    ok('the lamp is at the front of the beam', await page.evaluate(() => { const l = document.querySelector('.bk-lamp').getBoundingClientRect(), k = document.querySelector('.st-beam').getBoundingClientRect(); return k.left > l.left - 4 && k.left < l.right }))
    touch ? await page.locator('.st-bike').tap() : await page.locator('.st-bike').click()
    await wait(600); ok('the headlight goes out', (await page.evaluate(() => getComputedStyle(document.querySelector('.st-beam')).opacity)) == 0)
    await clip('.st-bike', 'bike-off', [30, 40, 70, 30])
    if (await page.locator('.site-menu-btn').isVisible()) { await page.locator('.site-menu-btn').click(); await wait(900); await page.screenshot({ path: `out/${tag}-menu.jpg`, type: 'jpeg', quality: 84 }) }
    ok('no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  } catch (e) { ok(tag, false, e.message.split('\n')[0]) }
  ok('no errors', errs.length === 0, errs.slice(0, 3).join(' | '))
  await ctx.close()
}
await b.close()
console.log(bad ? `${bad} FAILED` : 'all good')
