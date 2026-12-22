// The look-back on the third poke, as a visitor sets it off: three taps on a phone, three mouse
// clicks on a desktop. Checks that both white eyes are open in the middle of the stare, that no
// focus ring shows round the figure, and that no speech line comes back once he turns round.
// Also clicks the light/dark switch with the mouse and checks its icon and ring.
// Runs against a built site served locally (vite preview); writes pictures and a summary to
// visual-out/<browser>/look/, and exits non-zero if a check fails.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'

const ENGINES = { chromium, firefox, webkit }
const NAME = process.env.BROWSER || 'chromium'
const BASE = process.env.BASE || 'http://localhost:4173/'
const OUT = `visual-out/${NAME}/look`
fs.mkdirSync(OUT, { recursive: true })

const LOOK_MS = 4400
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await ENGINES[NAME].launch()
const results = []
let failed = false

const SIZES = [
  { id: 'phone', width: 390, height: 844, touch: true },
  { id: 'desktop', width: 1440, height: 900 },
]

async function open(vp, theme) {
  const opts = { viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, colorScheme: theme }
  if (vp.touch) {
    opts.hasTouch = true
    if (NAME !== 'firefox') opts.isMobile = true
  }
  const ctx = await browser.newContext(opts)
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem('portfolio-theme', t)
      sessionStorage.setItem('portfolio-intro-seen', '1')
    } catch {}
  }, theme)
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(BASE, { waitUntil: 'load', timeout: 45000 })
  await wait(4500)
  return { ctx, page, errors }
}

const ringOn = (page, sel) =>
  page.evaluate((s) => {
    const el = document.querySelector(s)
    if (!el) return null
    const cs = getComputedStyle(el)
    return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0
  }, sel)

const opacity = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s)
  return el ? Number(getComputedStyle(el).opacity) : null
}, sel)

async function shoot(page, file) {
  const box = await page.locator('.hb-figure').boundingBox()
  await page.screenshot({
    path: file,
    clip: { x: Math.max(0, box.x - 40), y: Math.max(0, box.y - 30), width: box.width + 80, height: Math.min(box.height + 30, 900) },
  })
}

for (const theme of ['dark', 'light']) {
  for (const vp of SIZES) {
    const tag = `${theme}-${vp.id}`
    const r = { tag, browser: NAME, fails: [] }
    const { ctx, page, errors } = await open(vp, theme)
    try {
      const fig = page.locator('.hb-figure-btn')
      const press = () => (vp.touch ? fig.tap({ force: true }) : fig.click({ force: true }))
      await press()
      await wait(700)
      await press()
      await wait(700)
      r.bubbleBefore = await page.locator('.hb-bubble').count()
      await press()
      const t0 = Date.now()
      await page.waitForSelector('.hb-section.is-look', { timeout: 2000 })
      // Middle of the stare, then late in it, while the eyes narrow.
      await wait(Math.max(0, 1700 - (Date.now() - t0)))
      r.eyesMid = await opacity(page, '.hb-section.is-look .hb-look-eyes')
      r.faceMid = await opacity(page, '.hb-section.is-look .hb-head-2')
      r.ringMid = await ringOn(page, '.hb-figure-btn')
      r.bubbleMid = await page.locator('.hb-bubble').count()
      await shoot(page, `${OUT}/${tag}-1-stare-mid.png`)
      await wait(Math.max(0, 2900 - (Date.now() - t0)))
      r.eyesLate = await opacity(page, '.hb-section.is-look .hb-look-eyes')
      await shoot(page, `${OUT}/${tag}-2-stare-late.png`)
      // After he turns back, and a while after that.
      await wait(Math.max(0, LOOK_MS + 900 - (Date.now() - t0)))
      r.lookOver = !(await page.locator('.hb-section.is-look').count())
      r.bubbleAfter = await page.locator('.hb-bubble').count()
      r.ringAfter = await ringOn(page, '.hb-figure-btn')
      await shoot(page, `${OUT}/${tag}-3-after.png`)
      await wait(2500)
      r.bubbleLater = await page.locator('.hb-bubble').count()

      if (!(r.eyesMid > 0.95)) r.fails.push(`eyes not open mid-stare (opacity ${r.eyesMid})`)
      if (!(r.eyesLate > 0.95)) r.fails.push(`eyes not open late in the stare (opacity ${r.eyesLate})`)
      if (!(r.faceMid > 0.95)) r.fails.push(`turned face not showing mid-stare (opacity ${r.faceMid})`)
      if (r.ringMid || r.ringAfter) r.fails.push('focus ring round the figure after a tap or click')
      if (r.bubbleMid) r.fails.push('speech line in the DOM during the stare')
      if (!r.lookOver) r.fails.push('stare did not end')
      if (r.bubbleAfter || r.bubbleLater) r.fails.push('speech line came back after the stare')

      // The light/dark switch, clicked or tapped, then looked at once its icon has swapped.
      if (await page.locator('header button[aria-label^="Switch to"]').isVisible().catch(() => false)) {
        await page.evaluate(() => window.scrollTo(0, 0))
        const sw = page.locator('header button[aria-label^="Switch to"]')
        if (vp.touch) await sw.tap()
        else await sw.click()
        await wait(900)
        r.switchRing = await ringOn(page, 'header button[aria-label^="Switch to"]')
        r.switchIcons = await page.evaluate(() => {
          const b = document.querySelector('header button[aria-label^="Switch to"]')
          return [...b.querySelectorAll('svg')].filter((s) => Number(getComputedStyle(s.parentElement).opacity) > 0.9).length
        })
        const box = await sw.boundingBox()
        await page.screenshot({ path: `${OUT}/${tag}-4-switch.png`, clip: { x: box.x - 16, y: box.y - 16, width: box.width + 32, height: box.height + 32 } })
        if (r.switchRing) r.fails.push('focus ring on the light/dark switch after a click or tap')
        if (r.switchIcons !== 1) r.fails.push(`light/dark switch shows ${r.switchIcons} icons`)
      }
    } catch (e) {
      r.fails.push(`error: ${String(e.message).slice(0, 200)}`)
    }
    if (errors.length) r.fails.push(...errors.map((e) => `pageerror: ${e.slice(0, 160)}`))
    if (r.fails.length) failed = true
    results.push(r)
    console.log(JSON.stringify(r))
    await ctx.close()
  }
}

fs.writeFileSync(`${OUT}/summary.json`, JSON.stringify(results, null, 2))
await browser.close()
process.exit(failed ? 1 : 0)
