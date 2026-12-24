// The bike, its headlight, the mute switch and the header's fit, in a real browser with real sound.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER || 'chromium'
const A = JSON.parse(process.env.ARGS || '{}')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await { chromium, firefox, webkit }[NAME].launch()
let bad = 0
const ok = (what, pass, extra = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${what} ${extra}`) }
for (const [w, h, scale = 1, touch = false, reduced = false] of A.sizes ?? [[1440, 900, 1], [820, 1180, 1, true], [390, 844, 2, true]]) for (const theme of A.themes ?? ['dark', 'light']) {
  const tag = `${w}-${theme}${reduced ? '-still' : ''}`
  console.log('==', NAME, tag)
  const o = { viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference' }
  if (touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
  const ctx = await b.newContext(o)
  await ctx.addInitScript((t) => {
    if (!sessionStorage.getItem('once')) { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('once', '1') }
    sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1')
    // An ear at the way out.
    window.__made = 0
    const C = window.AudioContext
    if (C) window.AudioContext = class extends C { constructor(...a) { super(...a); window.__made++; window.__ctx = this } }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (to, ...a) {
      if (to === this.context.destination && !this.context.__ear) {
        const ear = this.context.createAnalyser(); ear.fftSize = 8192
        this.context.__ear = ear; connect.call(this, ear); window.__ear = ear
      }
      return connect.call(this, to, ...a)
    }
    window.__level = () => { if (!window.__ear) return -1; const d = new Float32Array(8192); window.__ear.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length) }
    window.__pops = 0
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...x) { if (this.hasAttribute?.('data-cel')) window.__pops++; return animate.apply(this, x) }
  }, theme)
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/googletag|404|403|ERR_|Failed to load|NetworkError|CORS|Cross-Origin|access control/i.test(m.text()) && errs.push(m.text().slice(0, 200)))
  const press = (s) => (touch ? page.locator(s).first().tap() : page.locator(s).first().click())
  const level = async () => { let m = 0; for (let i = 0; i < 8; i++) { m = Math.max(m, await page.evaluate(() => window.__level())); await wait(60) } return m }
  const go = async (s, f) => { await page.evaluate(([s, f]) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * f, behavior: 'instant' }) }, [s, f]); await wait(1500) }
  try {
    await page.goto('http://localhost:4173/', { waitUntil: 'load' })
    await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 20000 })
    await wait(1500)
    await page.screenshot({ path: `out/${tag}-hero.jpg`, type: 'jpeg', quality: 86 })
    await go('.st-kerb', touch ? 0.3 : 0.42)
    ok('no sound was made before a press', (await page.evaluate(() => window.__made)) === 0)
    await page.screenshot({ path: `out/${tag}-1-cold.jpg`, type: 'jpeg', quality: 88 })
    await press('.st-bike')
    ok('starts', (await page.locator('.st-ride[data-running]').count()) === 1)
    await wait(2600)
    const state = await page.evaluate(() => window.__ctx?.state)
    const loud = await level()
    ok('engine is heard', state !== 'running' || loud > 0.005, `context ${state}, level ${loud.toFixed(3)}`)
    await page.screenshot({ path: `out/${tag}-2-running.jpg`, type: 'jpeg', quality: 88 })
    await wait(6000)
    const pops = await page.evaluate(() => window.__pops / 3)
    ok(theme === 'dark' && !reduced ? 'it pops' : 'no flames', theme === 'dark' && !reduced ? pops >= 3 : pops === 0, `${pops} pops`)
    const smoke = await page.evaluate(() => [...document.querySelectorAll('.st-puff')].filter((p) => p.checkVisibility?.({ checkOpacity: true }) ?? +getComputedStyle(p).opacity > 0).length)
    ok(theme === 'dark' ? 'it smokes' : 'no smoke by day', theme === 'dark' ? smoke > 0 : smoke === 0, `${smoke} puffs`)
    await page.screenshot({ path: `out/${tag}-3-warm.jpg`, type: 'jpeg', quality: 88 })
    // Mute from the header, or from the menu where the header has no room for it
    const inHeader = await page.locator('.site-toggle .snd').first().isVisible()
    ok('mute is in the header', inHeader || w < 385)
    if (inHeader) {
      const sw = 'button:has(> .snd)'
      await press(sw); await wait(500)
      const quiet = await level()
      ok('mute silences a running engine', quiet < 0.002, `level ${quiet.toFixed(4)}`)
      ok('and is remembered', (await page.evaluate(() => localStorage.getItem('portfolio-sound'))) === 'off')
      const head = await page.locator('.site-header').boundingBox()
      await page.screenshot({ path: `out/${tag}-muted.png`, clip: head })
      await press(sw); await wait(600)
      const back = await level()
      ok('and gives it back', state !== 'running' || back > 0.005, `level ${back.toFixed(3)}`)
      await page.screenshot({ path: `out/${tag}-sound.png`, clip: await page.locator('.site-header').boundingBox() })
    }
    await press('.st-light')
    await wait(600)
    ok('headlight goes out with the engine on', (await page.evaluate(() => getComputedStyle(document.querySelector('.st-beam')).opacity)) === '0' && (await page.locator('.st-ride[data-running]').count()) === 1)
    await press('.st-light')
    await press('.st-bike')
    await wait(2200)
    const off = await level()
    ok('engine stops', off < 0.002 && (await page.locator('.st-ride[data-running]').count()) === 0, `level ${off.toFixed(4)}`)
    await press('.st-bike'); await wait(1500)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(2500)
    const gone = await level()
    ok('scrolling away stops it', gone < 0.002 && (await page.locator('.st-ride[data-running]').count()) === 0, `level ${gone.toFixed(4)}`)
    // By keyboard
    await go('.st-kerb', 0.42)
    await page.locator('.st-bike').focus(); await page.keyboard.press('Enter'); await wait(300)
    ok('starts by keyboard', (await page.locator('.st-ride[data-running]').count()) === 1)
    await page.keyboard.press('Enter')
    ok('no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    // The choice survives a visit
    if (inHeader) {
      await press('button:has(> .snd)'); await page.reload({ waitUntil: 'load' }); await wait(1500)
      ok('still muted after coming back', (await page.locator('.snd[data-muted]').count()) > 0)
    }
  } catch (e) { ok('ran', false, e.message.split('\n')[0]) }
  ok('no errors', !errs.length, [...new Set(errs)].join(' / '))
  await ctx.close()
}
// Does the header fit?
if (A.widths) {
  const page = await b.newPage()
  await page.addInitScript(() => { sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') })
  for (const w of A.widths) {
    await page.setViewportSize({ width: w, height: 800 })
    await page.goto('http://localhost:4173/', { waitUntil: 'load' }); await wait(1800)
    const r = await page.evaluate(() => {
      const head = document.querySelector('.site-header').getBoundingClientRect()
      const kids = [...document.querySelectorAll('.site-header > *, .site-header > :last-child > *')].filter((e) => e.checkVisibility?.() ?? e.offsetParent).map((e) => e.getBoundingClientRect()).filter((x) => x.width)
      const last = kids.at(-1)
      return { spare: Math.round(head.right - Math.max(...kids.map((k) => k.right))), gap: Math.round(document.querySelector('.site-header > :last-child').getBoundingClientRect().left - Math.max(...[...document.querySelectorAll('.site-header > :not(:last-child)')].map((e) => e.getBoundingClientRect().right))), speaker: !!document.querySelector('.site-toggle .snd')?.checkVisibility() }
    })
    ok(`header fits at ${w}`, r.spare >= 8 && r.gap >= 0, JSON.stringify(r))
    await page.screenshot({ path: `out/head-${w}.png`, clip: { x: 0, y: 0, width: w, height: 90 } })
  }
}
await b.close()
console.log(bad ? `${bad} BAD` : 'ALL GOOD')
