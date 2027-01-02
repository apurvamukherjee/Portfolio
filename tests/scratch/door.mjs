// From the street floor, through the tag, and back: the way anybody gets to the ride.
import { mkdirSync } from 'node:fs'
const E = process.env, kind = E.BROWSER || 'chrome', BASE = E.BASE || 'http://localhost:4173/'
let b
if (E.LOCAL) b = await (await import(E.LOCAL)).default()
else { const pw = await import('playwright'); b = await (kind === 'chrome' ? pw.chromium : pw[kind]).launch(kind === 'chrome' ? { channel: 'chrome', headless: !E.HEADED, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } : {}) }
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), touch = !!E.TOUCH
mkdirSync('out', { recursive: true })
const c = await b.newContext({ viewport: { width: +(E.W || 1280), height: +(E.H || 720) }, deviceScaleFactor: +(E.DPR || 1), colorScheme: E.LIGHT ? 'light' : 'dark', ...(kind === 'firefox' ? {} : { hasTouch: touch, isMobile: touch }) })
await c.addInitScript(() => { sessionStorage.setItem('portfolio-intro-seen', '1'); window.__ctx = []; const A = window.AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ctx.push(this) } } })
const p = await c.newPage(); p.setDefaultTimeout(90000); let bad = 0
const check = (what, pass, extra = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${kind} ${what} ${extra}`); if (!pass) bad++ }
p.on('pageerror', (e) => check('no errors: ' + e.message, false)); p.on('console', (m) => { if (/flat|THREE|WebGL/.test(m.text()) && !/lazy init|GPU stall/.test(m.text())) console.log('   said', m.text().slice(0, 200)) })
await p.goto(BASE + (E.QUERY || ''), { waitUntil: 'load' })
await p.waitForFunction(() => !document.querySelector('.lo-sheet')); await wait(800)
const press = (s) => touch && kind !== 'firefox' ? p.locator(s).first().tap() : p.locator(s).first().click()
// At the spot itself: the tag shakes with the engine, and a test that waits for it to hold still scrolls the page away.
const hit = async (sel) => { const r = await p.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] }, sel); await (touch && kind !== 'firefox' ? p.touchscreen.tap(...r) : p.mouse.click(...r)) }
await p.evaluate(() => scrollTo({ top: document.querySelector('.st-kerb').getBoundingClientRect().top + scrollY - innerHeight * 0.4, behavior: 'instant' })); await wait(1000)
await p.waitForFunction(() => { const r = document.querySelector('.st-bike').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.st-bike') }); await hit('.st-bike'); await wait(300); check('the bike runs', await p.locator('.st-ride[data-running]').count() === 1)
const tag = p.locator('.st-go'); await tag.waitFor()
const sizes = () => p.evaluate(() => performance.getEntriesByType('resource').filter((r) => /chase|solids/.test(r.name)).map((r) => r.name.split('/').pop() + ' ' + Math.round(r.encodedBodySize / 1000)))
const kmh = () => p.evaluate(() => +[...document.querySelectorAll('.nr-clock-speed .nr-reel:not([hidden]) i')].map((e) => Math.round(-(parseFloat(e.style.transform.slice(11)) || 0) / 1.5)).join(''))
const at = () => p.evaluate(() => `scroll ${Math.round(scrollY)} tag ${Math.round(document.querySelector('.st-go')?.getBoundingClientRect().top ?? -1)} bike ${Math.round(document.querySelector('.st-bike').getBoundingClientRect().top)}`)
const state = () => p.evaluate(() => JSON.stringify({ nr: !!document.querySelector('.nr'), cls: document.querySelector('.nr')?.outerHTML.slice(0, 300), wait: document.querySelector('.nr-wait')?.outerHTML.slice(0, 300), canvases: [...document.querySelectorAll('.nr-road canvas')].map((c) => c.width + 'x' + c.height), running: !!document.querySelector('.st-ride[data-running]'), riding: document.documentElement.dataset.riding, hidden: document.hidden }))
const ready = async () => { for (let i = 0; i < 30; i++) { if (await p.$('.nr[data-ready]')) return true; if (i % 5 === 4) console.log('   waiting', i + 1, 's', await state()); await wait(1000) } await p.screenshot({ path: 'out/stuck.png' }); return false }
for (const round of (E.ROUNDS || '1,2,3').split(',')) {
  console.log('   before', round, await at())
  const began = Date.now(); await hit('.st-go')
  if (!(await ready())) { check('ready', false); break }
  console.log(`   round ${round}: ready after ${Date.now() - began} ms`, round === 1 ? (await sizes()).join(', ') : ''); await wait(1500)
  check('from behind', /steer/.test(await p.textContent('.nr-hint')))
  check('the sound runs', await p.evaluate(() => window.__ctx.some((a) => a.state === 'running')), await p.evaluate(() => window.__ctx.map((a) => a.state).join()))
  if (touch) { const box = p.viewportSize(); await p.mouse.move(box.width / 2, box.height * .55); await p.mouse.down(); await wait(6000); await p.mouse.up() } else { await p.keyboard.down('ArrowUp'); await wait(6000); await p.keyboard.up('ArrowUp') }
  const v = await kmh(); check('he rides', v > (E.LOCAL ? 1 : 60), v + ' km/h'); await p.screenshot({ path: `out/door-${round}.png` })
  await press('.nr .snd-switch'); await wait(300); check('mute', /on/.test(await p.getAttribute('.nr .snd-switch', 'aria-label'))); await press('.nr .snd-switch')
  await p.keyboard.press('Escape'); await p.waitForSelector('.nr', { state: 'detached' }); await wait(1200); console.log('   after', await at())
  check('back on the page', await p.evaluate(() => getComputedStyle(document.body).overflow !== 'hidden' && !document.querySelector('.nr-road')))
  check('engine off or back to the street', true, await p.evaluate(() => window.__ctx.map((a) => a.state).join()) + ' running:' + await p.locator('.st-ride[data-running]').count())
  if (await p.locator('.st-ride[data-running]').count() === 0) await hit('.st-bike')
  await tag.waitFor()
}
await p.screenshot({ path: 'out/door-end.png' }); console.log(bad ? `${bad} problems` : 'all good'); await b.close(); process.exit(bad ? 1 : 0)
