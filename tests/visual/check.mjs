// Visual and layout check across browsers, themes and screen sizes.
// Runs against a built site served locally (vite preview), writes screenshots and a summary
// to visual-out/<browser>/, and exits non-zero if a page throws or scrolls sideways.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'

const ENGINES = { chromium, firefox, webkit }
const NAME = process.env.BROWSER || 'chromium'
const BASE = process.env.BASE || 'http://localhost:4173/'
const OUT = `visual-out/${NAME}`
fs.mkdirSync(OUT, { recursive: true })

const VIEWPORTS = [
  { id: '320', width: 320, height: 640, touch: true },
  { id: '360', width: 360, height: 760, touch: true },
  { id: '375', width: 375, height: 812, touch: true },
  { id: '414', width: 414, height: 896, touch: true },
  { id: 'land-844', width: 844, height: 390, touch: true },
  { id: '768', width: 768, height: 1024, touch: true },
  { id: '1024', width: 1024, height: 768 },
  { id: '1440', width: 1440, height: 900 },
  { id: '1920', width: 1920, height: 1080 },
]
const THEMES = ['dark', 'light']
const SECTIONS = ['intro', 'about', 'skills', 'experience', 'projects', 'leadership', 'contact']
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
let failed = false

const browser = await ENGINES[NAME].launch()

async function newPage({ vp, theme, reduced = true, introSeen = true, scale = 1 }) {
  const opts = {
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: scale,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    colorScheme: theme,
  }
  if (vp.touch) {
    opts.hasTouch = true
    if (NAME !== 'firefox') opts.isMobile = true
  }
  const ctx = await browser.newContext(opts)
  await ctx.addInitScript(
    ([t, seen]) => {
      try {
        localStorage.setItem('portfolio-theme', t)
        if (seen) sessionStorage.setItem('portfolio-intro-seen', '1')
      } catch {}
    },
    [theme, introSeen],
  )
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(`http ${res.status()}: ${res.url().replace(BASE, '/').slice(0, 120)}`)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 200)}`)
  })
  return { ctx, page, errors }
}

async function clipAround(page, selector, pad, file) {
  const el = page.locator(selector).first()
  const box = await el.boundingBox().catch(() => null)
  if (!box) return false
  await page.screenshot({
    path: file,
    clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.width + pad * 2, height: box.height + pad * 2 },
  })
  return true
}

const CTA = 'header a[href="#contact"]'

for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    const tag = `${theme}-${vp.id}`
    const { ctx, page, errors } = await newPage({ vp, theme })
    const r = { tag, browser: NAME, notes: [] }
    try {
      await page.goto(BASE, { waitUntil: 'load', timeout: 45000 })
      await wait(1500)
      r.overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      await page.screenshot({ path: `${OUT}/${tag}-00-top.jpg`, type: 'jpeg', quality: 72 })
      for (const [i, id] of SECTIONS.entries()) {
        const ok = await page.evaluate((id) => {
          const el = document.getElementById(id)
          if (!el) return false
          el.scrollIntoView({ block: 'start' })
          return true
        }, id)
        if (!ok) { r.notes.push(`no #${id}`); continue }
        await wait(700)
        await page.screenshot({ path: `${OUT}/${tag}-${String(i + 1).padStart(2, '0')}-${id}.jpg`, type: 'jpeg', quality: 72 })
        const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        r.overflow = Math.max(r.overflow, o)
      }
      // Header as the glass pill, with the avatar and the contact button.
      await page.evaluate(() => window.scrollTo(0, 700))
      await wait(500)
      await page.screenshot({ path: `${OUT}/${tag}-20-header-pill.png`, clip: { x: 0, y: 0, width: vp.width, height: Math.min(130, vp.height) } })
      await page.evaluate(() => window.scrollTo(0, 0))
      await wait(500)
      await page.screenshot({ path: `${OUT}/${tag}-21-header-top.png`, clip: { x: 0, y: 0, width: vp.width, height: Math.min(130, vp.height) } })
      // Contact button: at rest, hovered, pressed, focused by keyboard.
      if (await page.locator(CTA).first().isVisible().catch(() => false)) {
        await clipAround(page, CTA, 16, `${OUT}/${tag}-30-cta-rest.png`)
        const box = await page.locator(CTA).first().boundingBox()
        if (!vp.touch) {
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
          await wait(450)
          await clipAround(page, CTA, 16, `${OUT}/${tag}-31-cta-hover.png`)
        }
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        await wait(200)
        await clipAround(page, CTA, 16, `${OUT}/${tag}-32-cta-pressed.png`)
        await page.mouse.move(2, vp.height - 2)
        await page.mouse.up()
        await wait(300)
        r.ctaSize = [Math.round(box.width), Math.round(box.height)]
        if (box.height < 44 && vp.touch) r.notes.push(`contact button only ${Math.round(box.height)} px tall`)
        // Keyboard: start at the skip link, then tab until the contact button has focus.
        await page.keyboard.press('Tab')
        await page.locator('a[href="#main"]').first().focus().catch(() => {})
        let focused = false
        for (let i = 0; i < 25 && !focused; i++) {
          await page.keyboard.press('Tab')
          focused = await page.evaluate((s) => document.activeElement?.matches(s) ?? false, CTA)
        }
        if (focused) await clipAround(page, CTA, 16, `${OUT}/${tag}-33-cta-focus.png`)
        else r.notes.push('could not reach the contact button with Tab')
      } else r.notes.push('contact button not visible in header')
      // Avatar close-up.
      await clipAround(page, '.logo-badge', 14, `${OUT}/${tag}-40-avatar.png`)
      // Menu sheet on narrower screens.
      const menu = page.getByRole('button', { name: 'Open menu' })
      if (await menu.isVisible().catch(() => false)) {
        await menu.click()
        await wait(600)
        await page.screenshot({ path: `${OUT}/${tag}-50-menu.jpg`, type: 'jpeg', quality: 72 })
        await page.keyboard.press('Escape')
        await wait(400)
      }
      // A project book opened from the shelf.
      await page.evaluate(() => document.getElementById('projects')?.scrollIntoView({ block: 'start' }))
      await wait(600)
      const book = page.locator('#projects button[aria-label^="Open "]').first()
      if (await book.isVisible().catch(() => false)) {
        await book.click().catch(() => {})
        await wait(900)
        await page.screenshot({ path: `${OUT}/${tag}-60-book.jpg`, type: 'jpeg', quality: 72 })
        await page.keyboard.press('Escape')
        await wait(500)
      }
    } catch (e) {
      r.notes.push(`error: ${e.message.split('\n')[0]}`)
    }
    r.errors = errors
    if (r.overflow > 1) {
      failed = true
      r.notes.push(`page scrolls sideways by ${r.overflow} px`)
      // Name what sticks out, so the cause can be found from the log alone.
      r.wide = await page
        .evaluate(() => {
          const W = window.innerWidth
          const out = []
          for (const el of document.querySelectorAll('body *')) {
            const b = el.getBoundingClientRect()
            if (b.width === 0 || b.right <= W + 1) continue
            let p = el.parentElement
            let clipped = false
            while (p && p !== document.body) {
              const o = getComputedStyle(p).overflowX
              if (o === 'hidden' || o === 'clip' || o === 'auto' || o === 'scroll') { clipped = true; break }
              p = p.parentElement
            }
            if (!clipped) out.push(`${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(' ').slice(0, 3).join('.')} right=${Math.round(b.right)}`)
          }
          return out.slice(0, 6)
        })
        .catch(() => [])
      r.notes.push(`sticks out: ${r.wide.join(' | ')}`)
    }
    if (errors.some((e) => e.startsWith('pageerror'))) failed = true
    results.push(r)
    await ctx.close()
  }
}

// Motion: the avatar frame over time, the intro and the moth scene, with motion on.
for (const theme of THEMES) {
  for (const vp of [VIEWPORTS[1], VIEWPORTS[6]]) {
    const tag = `${theme}-${vp.id}`
    const { ctx, page } = await newPage({ vp, theme, reduced: false, scale: 2 })
    try {
      await page.goto(BASE, { waitUntil: 'load', timeout: 45000 })
      await wait(3500)
      for (let i = 0; i < 4; i++) {
        await clipAround(page, '.logo-badge', 14, `${OUT}/${tag}-70-avatar-motion-${i}.png`)
        await wait(900)
      }
    } catch (e) {
      results.push({ tag, browser: NAME, notes: [`motion error: ${e.message.split('\n')[0]}`] })
    }
    await ctx.close()
    if (NAME !== 'chromium') continue
    for (const [mode, times] of [['intro=slow', [3, 9, 17, 26, 34]], ['moths=slow', [5, 13, 21, 30, 40]]]) {
      const { ctx: c2, page: p2 } = await newPage({ vp, theme, reduced: false, introSeen: mode !== 'intro=slow' })
      try {
        await p2.goto(`${BASE}?${mode}`, { waitUntil: 'load', timeout: 45000 })
        let t0 = 0
        for (const t of times) {
          await wait((t - t0) * 1000)
          t0 = t
          await p2.screenshot({ path: `${OUT}/${tag}-80-${mode.replace('=slow', '')}-${String(t).padStart(2, '0')}s.jpg`, type: 'jpeg', quality: 70 })
        }
      } catch (e) {
        results.push({ tag, browser: NAME, notes: [`${mode} error: ${e.message.split('\n')[0]}`] })
      }
      await c2.close()
    }
  }
}

await browser.close()
fs.writeFileSync(`${OUT}/summary.json`, JSON.stringify(results, null, 2))
const lines = results.map((r) => `${r.browser} ${r.tag}: overflow ${r.overflow ?? '?'} px, contact ${r.ctaSize ? r.ctaSize.join('x') : '-'}${r.notes?.length ? ' | ' + r.notes.join('; ') : ''}${r.errors?.length ? ` | ${r.errors.length} error(s): ${[...new Set(r.errors)].slice(0, 3).join(' / ')}` : ''}`)
fs.writeFileSync(`${OUT}/summary.txt`, lines.join('\n') + '\n')
console.log(lines.join('\n'))
process.exit(failed ? 1 : 0)
