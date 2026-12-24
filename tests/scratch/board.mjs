import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
const NAME = process.env.BROWSER || 'chromium'
const BASE = process.env.BASE || 'http://localhost:4173/'
const ONLY = (process.env.SCENES || '').split(',').filter(Boolean)
const OUT = 'out'
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await { chromium, firefox, webkit }[NAME].launch()
const errors = []
async function open({ w, h, theme = 'dark', touch = false, scale = 1, store = {}, q = '', reduced = false, settle = 4200 }) {
  const o = { viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference' }
  if (touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
  const ctx = await browser.newContext(o)
  await ctx.addInitScript(([t, s]) => {
    try {
      localStorage.setItem('portfolio-theme', t)
      sessionStorage.setItem('portfolio-intro-seen', '1')
      sessionStorage.setItem('board-rang', s.ring ? '' : '1')
      for (const [k, v] of Object.entries(s)) if (k !== 'ring') localStorage.setItem(k, v)
    } catch {}
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })
  }, [theme, store])
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`${w}x${h} ${theme} pageerror ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && !/googletag|404/.test(m.text()) && errors.push(`${w}x${h} console ${m.text().slice(0, 300)}`))
  await page.goto(BASE + q, { waitUntil: 'load', timeout: 45000 })
  await wait(settle)
  return { ctx, page }
}
const shot = (page, name, opts = {}) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 88, ...opts }).then(() => console.log('shot', name))
const clip = async (page, sel, name, pad = 10) => {
  const b = await page.locator(sel).first().boundingBox()
  if (!b) return console.log('no box for', sel)
  const v = page.viewportSize()
  const x = Math.max(0, b.x - pad), y = Math.max(0, b.y - pad)
  await shot(page, name, { clip: { x, y, width: Math.min(v.width - x, b.width + pad * 2), height: Math.min(v.height - y, b.height + pad * 2) } })
}
const DESK = { w: 1440, h: 900 }
const PHONE = { w: 390, h: 844, touch: true, scale: 2 }
// Freezes the slow lightning at its brightest.
const strike = (page) => page.evaluate(() => {
  for (const a of document.getAnimations()) if (/lightning|bolt/.test(a.animationName || '')) { a.pause(); a.currentTime = 23000 * 0.948 }
})
const solve = async (page) => {
  await page.locator('[data-box]').click()
  await wait(500)
  const code = [6, 4, 5, 5]
  for (let i = 0; i < 4; i++) for (let n = 0; n < code[i]; n++) await page.getByRole('button', { name: `Wheel ${i + 1} up` }).click()
}
const S = {
  async desk() {
    const { ctx, page } = await open({ ...DESK, scale: 2 })
    await shot(page, 'desk')
    await clip(page, '.hb-recorder', 'desk-floor-left', 90)
    await clip(page, '.hb-box', 'desk-floor-right', 110)
    await ctx.close()
  },
  async 'desk-light'() {
    const { ctx, page } = await open({ ...DESK, theme: 'light' })
    await shot(page, 'desk-light')
    await ctx.close()
  },
  async wide() {
    const { ctx, page } = await open({ w: 1920, h: 1000 })
    await shot(page, 'wide')
    await ctx.close()
  },
  async 1024() {
    const { ctx, page } = await open({ w: 1024, h: 768 })
    await shot(page, '1024')
    await ctx.close()
  },
  async small() {
    for (const [w, h, touch] of [[1280, 720], [768, 1024, true], [844, 390, true], [320, 640, true]]) {
      const { ctx, page } = await open({ w, h, touch })
      await shot(page, `small-${w}x${h}`)
      await ctx.close()
    }
  },
  async phone() {
    const { ctx, page } = await open(PHONE)
    await shot(page, 'phone')
    await page.evaluate(() => (document.querySelector('.hb-scroller').scrollLeft = 0))
    await wait(500)
    await shot(page, 'phone-left')
    await page.evaluate(() => (document.querySelector('.hb-scroller').scrollLeft = 9999))
    await wait(500)
    await shot(page, 'phone-right')
    await ctx.close()
  },
  async 'phone-light'() {
    const { ctx, page } = await open({ ...PHONE, theme: 'light' })
    await shot(page, 'phone-light')
    await ctx.close()
  },
  async 'phone-uv'() {
    const { ctx, page } = await open(PHONE)
    await page.locator('.hb-torch').tap()
    await wait(700)
    await shot(page, 'phone-uv')
    await ctx.close()
  },
  async uv() {
    const { ctx, page } = await open(DESK)
    await page.locator('.hb-torch').click()
    await wait(600)
    await shot(page, 'uv-start')
    const b = await page.locator('.hb-board').boundingBox()
    await page.mouse.move(b.x + b.width * 0.8, b.y + b.height * 0.5, { steps: 6 })
    await wait(300)
    await shot(page, 'uv-games')
    await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.72, { steps: 6 })
    await wait(300)
    await shot(page, 'uv-figure')
    await page.locator('.hb-bulb').click()
    await wait(300)
    await page.locator('.hb-bulb').click()
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.4, { steps: 6 })
    await wait(1200)
    await shot(page, 'dark-torch')
    await ctx.close()
  },
  async box() {
    const { ctx, page } = await open({ ...DESK, store: { ring: true } })
    await page.locator('.hb-phone button').click()
    await wait(700)
    await clip(page, '.hb-phone', 'call', 150)
    await page.locator('[data-box]').click()
    await wait(700)
    for (let n = 0; n < 6; n++) await page.getByRole('button', { name: 'Wheel 1 up' }).click()
    await wait(400)
    await shot(page, 'box')
    await ctx.close()
    const p = await open(PHONE)
    await p.page.evaluate(() => (document.querySelector('.hb-scroller').scrollLeft = 9999))
    await wait(400)
    await p.page.locator('[data-box]').tap()
    await wait(700)
    await shot(p.page, 'phone-box')
    await p.ctx.close()
  },
  async glass() {
    const { ctx, page } = await open(DESK)
    const g = await page.locator('.hb-glass-btn').boundingBox()
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2)
    await wait(500)
    await page.mouse.down()
    const b = await page.locator('.hb-board').boundingBox()
    const at = (x, y) => [b.x + (x / 1600) * b.width, b.y + (y / 1000) * b.height]
    await page.mouse.move(...at(630, 370), { steps: 8 })
    await wait(700)
    await shot(page, 'glass-clip')
    await page.mouse.move(...at(1230, 820), { steps: 8 })
    await wait(500)
    await clip(page, '.hb-frame', 'glass-micro')
    await page.mouse.up()
    // Pull a string.
    await page.mouse.move(...at(800, 640))
    await ctx.close()
  },
  async flash() {
    const { ctx, page } = await open(DESK)
    await strike(page)
    await wait(200)
    await shot(page, 'flash')
    await ctx.close()
  },
  async reveal() {
    const { ctx, page } = await open(DESK)
    await solve(page)
    await wait(1300)
    for (const t of [500, 500, 500, 500, 1900]) { await wait(t); await shot(page, `reveal-${Date.now() % 1000000}`) }
    await wait(800)
    await shot(page, 'reveal-end')
    await page.getByRole('button', { name: 'Put it all back' }).click()
    await wait(700)
    await shot(page, 'reveal-back-1')
    await wait(4200)
    await shot(page, 'reveal-back-2')
    await ctx.close()
  },
  async 'phone-reveal'() {
    const { ctx, page } = await open({ ...PHONE, q: '?case=closed', settle: 9500 })
    await shot(page, 'phone-reveal')
    await ctx.close()
  },
}
for (const [name, run] of Object.entries(S)) {
  if (ONLY.length && !ONLY.includes(name)) continue
  try { await run() } catch (e) { errors.push(`${name}: ${e.message.split('\n').slice(0, 3).join(' ')}`) }
}
await browser.close()
fs.writeFileSync(`${OUT}/errors.txt`, errors.join('\n') + '\n')
console.log('errors:', errors.length, '\n' + errors.join('\n'))
