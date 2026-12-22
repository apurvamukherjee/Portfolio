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
      // The stare's own timeline, read with the animations paused at set moments, so a slow
      // machine can't skew it: both eyes and the turned face must be fully showing at each.
      r.timeline = await page.evaluate((times) => {
        const eyes = document.querySelector('.hb-section.is-look .hb-look-eyes')
        const face = document.querySelector('.hb-section.is-look .hb-head-2')
        const anims = [...eyes.getAnimations(), ...face.getAnimations()]
        const saved = anims.map((a) => a.currentTime)
        const out = {}
        for (const t of times) {
          for (const a of anims) {
            a.pause()
            a.currentTime = t
          }
          out[t] = [Number(getComputedStyle(eyes).opacity), Number(getComputedStyle(face).opacity)]
        }
        anims.forEach((a, i) => {
          a.currentTime = saved[i]
          a.play()
        })
        return out
      }, [1300, 2000, 2700, 3150])
      for (const [t, [e, f]] of Object.entries(r.timeline)) {
        if (!(e > 0.95 && f > 0.95)) r.fails.push(`at ${t} ms into the stare the eyes (${e}) or face (${f}) are not fully showing`)
      }
      // Then watch the rest of it in real time, for the ring and the speech line. No pictures here:
      // a picture can take seconds in a slow browser and would eat the stare.
      let open = 0
      while (Date.now() - t0 < LOOK_MS - 200) {
        const eyes = await opacity(page, '.hb-section.is-look .hb-look-eyes')
        const face = await opacity(page, '.hb-section.is-look .hb-head-2')
        if (eyes > 0.95 && face > 0.95) {
          open += 1
          const now = Date.now() - t0
          r.eyesFrom ??= now
          r.eyesTo = now
          if (open === 2) {
            r.ringMid = await ringOn(page, '.hb-figure-btn')
            r.bubbleMid = await page.locator('.hb-bubble').count()
          }
        }
        await wait(100)
      }
      r.eyesOpenSamples = open
      r.eyesOpenMs = open ? r.eyesTo - r.eyesFrom : 0
      // After he turns back, and a while after that.
      await wait(Math.max(0, LOOK_MS + 900 - (Date.now() - t0)))
      r.lookOver = !(await page.locator('.hb-section.is-look').count())
      r.bubbleAfter = await page.locator('.hb-bubble').count()
      r.ringAfter = await ringOn(page, '.hb-figure-btn')
      await shoot(page, `${OUT}/${tag}-3-after.png`)
      await wait(2500)
      r.bubbleLater = await page.locator('.hb-bubble').count()

      // A second stare, three more pokes, for the picture: taken once both eyes are open.
      await press()
      await wait(700)
      await press()
      await wait(700)
      await press()
      const t1 = Date.now()
      while (Date.now() - t1 < 3500) {
        const eyes = await opacity(page, '.hb-section.is-look .hb-look-eyes')
        if (eyes > 0.95) {
          await shoot(page, `${OUT}/${tag}-1-stare.png`)
          r.pictured = true
          break
        }
        await wait(100)
      }
      if (!r.pictured) r.fails.push('second stare: eyes never open for the picture')
      await wait(LOOK_MS + 600)

      // Real-time open span, for the record only: a slow test machine starts the animation late.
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
        // The page's circle reveal (0.6 s) runs first, then the icon swaps; a slow browser gets up to 5 s.
        const icons = () =>
          page.evaluate(() => {
            const b = document.querySelector('header button[aria-label^="Switch to"]')
            return [...b.querySelectorAll('svg')].filter((s) => Number(getComputedStyle(s.parentElement).opacity) > 0.9).length
          })
        const s0 = Date.now()
        r.switchIcons = await icons()
        while (r.switchIcons !== 1 && Date.now() - s0 < 5000) {
          await wait(200)
          r.switchIcons = await icons()
        }
        r.switchMs = Date.now() - s0
        r.switchRing = await ringOn(page, 'header button[aria-label^="Switch to"]')
        const box = await sw.boundingBox()
        await page.screenshot({ path: `${OUT}/${tag}-4-switch.png`, clip: { x: box.x - 16, y: box.y - 16, width: box.width + 32, height: box.height + 32 } })
        if (r.switchRing) r.fails.push('focus ring on the light/dark switch after a click or tap')
        if (r.switchIcons !== 1) r.fails.push(`light/dark switch shows ${r.switchIcons} icons`)
      }
    } catch (e) {
      r.fails.push(`error: ${String(e.message).slice(0, 200)}`)
    }
    // A slow test machine can time out the light/dark switch's circle reveal; the theme still
    // changes. Kept as a note, not a failure.
    const vt = errors.filter((e) => /Transition was aborted because of timeout/.test(e))
    if (vt.length) r.notes = ['circle reveal timed out on this machine; theme still changed']
    const rest = errors.filter((e) => !vt.includes(e))
    if (rest.length) r.fails.push(...rest.map((e) => `pageerror: ${e.slice(0, 160)}`))
    if (r.fails.length) failed = true
    results.push(r)
    console.log(JSON.stringify(r))
    await ctx.close()
  }
}

fs.writeFileSync(`${OUT}/summary.json`, JSON.stringify(results, null, 2))
await browser.close()
process.exit(failed ? 1 : 0)
