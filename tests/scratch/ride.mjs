// The night ride, from the bike on the street to the print in the darkroom, in a real browser with real sound.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER || 'chromium'
const A = JSON.parse(process.env.ARGS || '{}')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await { chromium, firefox, webkit }[NAME].launch()
let bad = 0
const ok = (what, pass, extra = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${what} ${extra}`) }
for (const [w, h, scale = 1, touch = false, reduced = false, theme = 'dark', whole = false] of A.sizes) {
  const tag = `${w}x${h}-${theme}${reduced ? '-still' : ''}`
  console.log('==', NAME, tag)
  const o = { viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference' }
  if (touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
  const ctx = await b.newContext(o)
  await ctx.addInitScript((t) => {
    if (!sessionStorage.getItem('once')) { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('once', '1') }
    sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1')
    const C = window.AudioContext
    if (C) window.AudioContext = class extends C { constructor(...a) { super(...a); window.__ctx = this } }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (to, ...a) {
      if (to === this.context.destination && !this.context.__ear) {
        const ear = this.context.createAnalyser(); ear.fftSize = 8192
        this.context.__ear = ear; connect.call(this, ear); window.__ear = ear
      }
      return connect.call(this, to, ...a)
    }
    window.__level = () => { if (!window.__ear) return -1; const d = new Float32Array(8192); window.__ear.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length) }
  }, theme)
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/googletag|404|403|ERR_|Failed to load|NetworkError|CORS|Cross-Origin|access control/i.test(m.text()) && errs.push(m.text().slice(0, 200)))
  const press = (s) => (touch ? page.locator(s).first().tap() : page.locator(s).first().click())
  const level = async () => { let m = 0; for (let i = 0; i < 8; i++) { m = Math.max(m, await page.evaluate(() => window.__level())); await wait(60) } return m }
  const shot = (n) => page.screenshot({ path: `out/${tag}-${n}.jpg`, type: 'jpeg', quality: 86 })
  const kmh = () => page.evaluate(() => +document.querySelector('.nr-clock-speed')?.textContent)
  const fps = (ms) => page.evaluate((ms) => new Promise((done) => { const g = []; let last = performance.now(); const t0 = last; const k = (t) => { if (t > last) g.push(t - last); last = t; t - t0 < ms ? requestAnimationFrame(k) : (g.sort((a, b) => a - b), done(`${Math.round(1000 / (g.reduce((a, b) => a + b, 0) / g.length))} fps, worst ${Math.round(g.at(-1))} ms`)) }; requestAnimationFrame(k) }), ms)
  const size = () => page.evaluate(() => { const c = document.querySelector('.nr-road'); return `${c.width}x${c.height}` })
  const hold = async (on) => {
    if (!touch) return page.keyboard[on ? 'down' : 'up']('ArrowRight')
    await page.mouse.move(w * 0.5, h * 0.5)
    await page.mouse[on ? 'down' : 'up']()
  }
  const street = async () => {
    await page.evaluate((f) => { const e = document.querySelector('.st-kerb'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * f, behavior: 'instant' }) }, touch ? 0.35 : 0.42)
    await wait(1500)
  }
  const start = async () => {
    await press('.st-bike')
    await page.waitForSelector('.st-go', { timeout: 5000 }); await wait(1900)
  }
  try {
    await page.goto('http://localhost:4173/', { waitUntil: 'load' })
    await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 20000 })
    await wait(1500)
    await street()
    ok('no ride before the bike runs', (await page.locator('.st-go').count()) === 0)
    await start()
    const tagBox = await page.locator('.st-go').boundingBox()
    ok('the tag is on the screen', tagBox.x >= 0 && tagBox.x + tagBox.width <= w && tagBox.height >= 44, JSON.stringify(tagBox))
    await shot('1-street')
    const y0 = await page.evaluate(() => scrollY)
    const t0 = Date.now()
    await press('.st-go')
    await page.waitForSelector('.nr[data-ready]', { timeout: 30000 })
    console.log('     ready after', Date.now() - t0, 'ms')
    await wait(1300)
    ok('the page rests behind it', await page.evaluate(() => 'riding' in document.documentElement.dataset && document.querySelector('.nr').contains(document.activeElement)))
    await shot('2-start')
    if (reduced) {
      ok('stops, not a ride', (await page.locator('.nr-stops button').count()) === 1 && (await page.locator('.nr-clock').count()) === 0)
      for (let i = 0; i < 5; i++) { await press('.nr-stops button'); await wait(400); if (i % 2) await shot(`3-stop${i}`) }
      await press('.nr-stops button')
    } else {
      const state = await page.evaluate(() => window.__ctx?.state)
      const idle = await level()
      ok('the engine idles', state !== 'running' || idle > 0.004, `context ${state}, level ${idle.toFixed(3)}`)
      ok('he waits', (await kmh()) === 0)
      await hold(true); await wait(3500)
      const fast = await kmh(); const loud = await level()
      ok('hold to ride', fast > 25, `${fast} km/h`)
      ok('and it is louder', state !== 'running' || loud > idle, `level ${loud.toFixed(3)}`)
      console.log('     frames:', await fps(3000), 'canvas', await size())
      await shot('3-riding')
      if (touch) { await page.mouse.move(w * 0.5, h * 0.5 - 60, { steps: 4 }) } else { await page.keyboard.press('ArrowUp'); await page.keyboard.press('h') }
      await wait(700)
      await hold(false); await wait(2600)
      const rolling = await kmh()
      ok('let go and he slows', rolling < fast + 40 && rolling < 86, `${rolling} km/h`)
      if (touch) {
        const box = await page.locator('.nr-brake').boundingBox()
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await wait(1800); await page.mouse.up()
      } else { await page.keyboard.down('ArrowLeft'); await wait(1800); await page.keyboard.up('ArrowLeft') }
      ok('the brake stops him', (await kmh()) < 6, `${await kmh()} km/h`)
      await press('.nr-light')
      ok('headlight off', (await page.locator('.nr-light').getAttribute('aria-pressed')) === 'false')
      await wait(300); await shot('4-dark'); await press('.nr-light')
      await press('.nr .snd-switch'); await wait(500)
      const quiet = await level()
      ok('mute works on the way', quiet < 0.002 && (await page.evaluate(() => localStorage.getItem('portfolio-sound'))) === 'off', `level ${quiet.toFixed(4)}`)
      await press('.nr .snd-switch'); await wait(700)
      ok('and gives it back', state !== 'running' || (await level()) > 0.004, `level ${(await level()).toFixed(3)}`)
      const over = await page.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); const hit = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; return [hit(r('.nr-top .nr-tag'), r('.nr-tools')) && 'tag/switches', hit(r('.nr-map'), r('.nr-pedals')) && 'map/pedals', hit(r('.nr-clock'), r('.nr-pedals')) && 'clock/pedals', [...document.querySelectorAll('.nr button')].some((e) => { const x = e.getBoundingClientRect(); return x.width && (x.left < 0 || x.right > innerWidth || x.bottom > innerHeight) }) && 'off the edge', [...document.querySelectorAll('.nr button')].some((e) => { const k = e.getBoundingClientRect().height; return k && k < 43 }) && 'small button'].filter(Boolean).join(', ') })
      ok('nothing lies on anything else', !over, over)
      if (!whole) {
        if (touch) await press('.nr-top .nr-tag'); else await page.keyboard.press('Escape')
      } else {
        await press('.nr-cruise')
        await page.waitForSelector('.nr[data-caught]', { timeout: 260000 })
        console.log('     at the end: canvas', await size())
      }
    }
    if (whole || reduced) {
      await page.waitForSelector('.nr[data-caught]', { timeout: 9000 }); await wait(5500)
      await shot('5-caught')
      const fits = await page.evaluate(() => [...document.querySelectorAll('.nr-shot, .nr-after button')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= -8 && r.right <= innerWidth + 8 && r.top >= 0 && r.bottom <= innerHeight }))
      ok('the photo and its buttons fit', fits)
      await page.locator('.nr-after button').nth(1).click(); await wait(900)
      ok('ride again', (await page.locator('.nr[data-caught]').count()) === 0 && (reduced || (await kmh()) === 0))
      if (reduced) for (let i = 0; i < 6; i++) { await press('.nr-stops button'); await wait(200) }
      else await page.keyboard.press('Escape')
      if (reduced) { await wait(500); await press('.nr-hang'); await wait(3500); await shot('6-darkroom'); ok('it hangs in the darkroom', (await page.locator('.ft-ridden img').count()) === 1); await page.locator('.ft-ridden').click(); await page.waitForSelector('.nr[data-ready]', { timeout: 20000 }); await page.keyboard.press('Escape') }
    }
    await page.waitForSelector('.nr', { state: 'detached', timeout: 5000 }); await wait(1200)
    const home = await page.evaluate(() => ({ y: scrollY, focus: document.activeElement?.className, riding: 'riding' in document.documentElement.dataset, lock: document.body.style.overflow, held: document.getElementById('root').style.height }))
    ok('home again', !home.riding && !home.lock && !home.held && (reduced || Math.abs(home.y - y0) < 3), JSON.stringify({ y0, ...home }))
    if (!reduced) {
      ok('the bike is off', (await page.locator('.st-ride[data-running]').count()) === 0)
      const off = await level(); ok('and quiet', off < 0.002, `level ${off.toFixed(4)}`)
      await press('.st-bike'); await wait(400)
      ok('and starts again', (await page.locator('.st-ride[data-running]').count()) === 1)
      await press('.st-bike'); await shot('7-home')
    }
    ok('no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  } catch (e) { ok('ran', false, e.message.split('\n').slice(0, 3).join(' | ')); await shot('x-failed').catch(() => {}) }
  ok('no errors', !errs.length, [...new Set(errs)].join(' / '))
  await ctx.close()
}
await b.close()
console.log(bad ? `${bad} BAD` : 'ALL GOOD')
