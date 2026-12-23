// Steps the page's clock by hand and photographs every frame, so the clip is smooth however slow the runner is.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
const ENGINE = process.env.BROWSER || 'chromium'
const b = await { chromium, firefox, webkit }[ENGINE].launch(ENGINE === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true } } : {})
const FPS = 30
const BASE = process.env.BASE || 'http://localhost:4173/'
const TAG = process.env.TAG || 'new'
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean)
async function clip({ id, w, h, theme, touch, from, drive, seconds, dense, every = 1 }) {
  if (ONLY.length && !ONLY.includes(id)) return
  const dir = `out/${TAG}-${id}`
  fs.mkdirSync(dir, { recursive: true })
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, hasTouch: !!touch, ...(ENGINE === 'firefox' ? {} : { isMobile: !!touch }), deviceScaleFactor: dense })
  await ctx.addInitScript((t) => {
    localStorage.setItem('portfolio-theme', t)
    sessionStorage.setItem('portfolio-intro-seen', '1')
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, opts) {
      if (kind !== 'webgl2') return get.call(this, kind, opts)
      const gl = get.call(this, kind, { ...opts, failIfMajorPerformanceCaveat: false })
      const ask = gl?.getParameter.bind(gl)
      if (gl) gl.getParameter = (what) => (what === gl.RENDERER ? 'test runner' : ask(what))
      return gl
    }
    let seed = 7
    Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    const real = performance.now.bind(performance)
    const raf = window.requestAnimationFrame.bind(window)
    const caf = window.cancelAnimationFrame.bind(window)
    let fake = null
    let q = new Map()
    let id = 1e6
    performance.now = () => (fake === null ? real() : fake)
    window.requestAnimationFrame = (f) => {
      if (fake === null) return raf((t) => (fake === null ? f(t) : q.set(id++, f)))
      q.set(++id, f)
      return id
    }
    window.cancelAnimationFrame = (i) => (q.delete(i), caf(i))
    window.__hold = () => { fake = real() }
    window.__step = (ms) => {
      fake += ms
      const run = [...q.values()]
      q = new Map()
      run.forEach((f) => { try { f(fake) } catch (e) { console.error(e) } })
    }
  }, theme)
  const page = await ctx.newPage()
  await page.goto(BASE, { waitUntil: 'load' })
  await page.waitForTimeout(1200)
  await page.evaluate(() => window.__hold())
  const pass = (ms) => page.evaluate(() => { window.__step(1000 / 60); window.__step(1000 / 60) }).then(() => page.waitForTimeout(ms))
  for (let i = 0; i < 24; i++) { if (i % 4 === 0) await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: 'instant' })); await pass(60) }
  for (let i = 0; i < from / 1000 * FPS; i++) await pass(5)
  const box = await page.locator('.ft-name').boundingBox()
  for (let i = 0; i < seconds * FPS; i++) {
    const at = drive(i / FPS, box)
    if (at && !touch) await page.mouse.move(at[0], at[1])
    if (touch) await page.evaluate(([at, i]) => {
      const el = document.querySelector('.ft-name')
      const was = window.__down
      window.__down = !!at
      if (!at && !was) return
      const type = at ? (was ? 'pointermove' : 'pointerdown') : 'pointerup'
      const [x, y] = at ?? [0, 0]
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 3, clientX: x, clientY: y }))
    }, [at, i])
    await page.evaluate((ms) => { window.__step(ms / 2); window.__step(ms / 2) }, 1000 / FPS)
    if (i % every === 0) await page.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92, clip: { x: 0, y: Math.max(0, box.y - 60), width: w, height: h - Math.max(0, box.y - 60) } })
  }
  console.log(ENGINE, TAG, id, 'painter', await page.evaluate(() => document.querySelector('.ft-name-ink').dataset.painter))
  await ctx.close()
}
const stir = (t, b) => {
  if (t < 0.5) return null
  const p = t - 0.5
  if (p < 1.9) return [b.x + b.width * (0.01 + 0.98 * (p / 1.9)), b.y + b.height * (0.6 + 0.24 * Math.sin(p * 5))]
  if (p < 3.4) return [b.x + b.width * (0.99 - 0.62 * ((p - 1.9) / 1.5)), b.y + b.height * (0.6 + 0.26 * Math.sin(p * 6.5))]
  if (p < 4.6) { const a = (p - 3.4) * 7; return [b.x + b.width * 0.37 + Math.sin(a) * b.height * 0.3, b.y + b.height * 0.6 + Math.sin(p * 6.5) * b.height * 0.2] }
  return null
}
const every = +(process.env.EVERY || 1)
await clip({ id: 'dark', w: 1440, h: 900, theme: 'dark', dense: 2, from: 4500, seconds: 7.5, drive: stir, every })
await clip({ id: 'light', w: 1440, h: 900, theme: 'light', dense: 2, from: 4500, seconds: 5.5, drive: stir, every })
await clip({ id: 'phone', w: 390, h: 844, theme: 'dark', touch: true, dense: 3, from: 4500, seconds: 5.5, drive: stir, every })
await clip({ id: 'phone-light', w: 390, h: 844, theme: 'light', touch: true, dense: 3, from: 4500, seconds: 4, drive: stir, every: 30 })
await b.close()
