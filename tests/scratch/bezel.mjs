import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
const NAME = process.env.BROWSER
const BASE = 'http://localhost:4173/'
const OUT = `shots/${NAME}`
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const VPS = [
  { id: '320', w: 320, h: 640, touch: true },
  { id: '390', w: 390, h: 844, touch: true, keep: true },
  { id: '430', w: 430, h: 932, touch: true },
  { id: 'land', w: 844, h: 390, touch: true },
  { id: '768', w: 768, h: 1024, touch: true },
  { id: '1024', w: 1024, h: 768 },
  { id: '1440', w: 1440, h: 900, keep: true },
  { id: '1920', w: 1920, h: 1080 },
]
const browser = await { chromium, firefox, webkit }[NAME].launch()
let bad = 0
const say = (tag, ok, msg) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${NAME} ${tag} ${msg}`) }

async function open(vp, theme, reduced, path = '') {
  const o = { viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.keep ? 2 : 1, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference' }
  if (vp.touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
  const ctx = await browser.newContext(o)
  await ctx.addInitScript((t) => { try { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('portfolio-intro-seen', '1') } catch {} }, theme)
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) errors.push(`${r.status()} ${r.url()}`) })
  await page.goto(BASE + path, { waitUntil: 'load', timeout: 60000 })
  await wait(1500)
  return { ctx, page, errors }
}
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 82 })

const PART = process.env.PART
for (const theme of ['dark', 'light'].filter((t) => t === PART)) for (const vp of [VPS[6], VPS[1], VPS[0], VPS[4], VPS[7], VPS[3], VPS[2], VPS[5]]) {
  const tag = `${theme}-${vp.id}`
  try {
    const { ctx, page, errors } = await open(vp, theme, true)
    page.setDefaultTimeout(10000)
    const spine = page.locator('#projects button[aria-label="Show the cover of Bezel"], #projects button[aria-label="Open Bezel"]').first()
    await spine.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'center' }))
    await wait(900)
    if ((await spine.getAttribute('aria-label')).startsWith('Show')) { await spine.evaluate((el) => el.click()); await wait(900) }
    say(tag, (await spine.getAttribute('aria-label')) === 'Open Bezel', 'first press turns the cover out')
    if (vp.keep) { await wait(2500); await shot(page, `${tag}-shelf`) }
    await spine.evaluate((el) => el.click())
    await page.locator('[role=dialog]').waitFor()
    await wait(900)
    const thumbs = page.locator('[role=dialog] button[aria-label^="Show screen"]')
    const n = await thumbs.count()
    say(tag, n === 7, `${n} thumbnails`)
    if (vp.keep || vp.id === '320' || vp.id === '768' || vp.id === '1920') await shot(page, `${tag}-book-top`)
    for (let i = 0; i < n; i++) {
      await thumbs.nth(i).click()
      await wait(750)
      const m = await page.evaluate(() => {
        const photo = document.querySelector('.ob-photo'), cap = document.querySelector('.ob-caption')
        const img = [...document.querySelectorAll('.ob-photo .aspect-video img')].filter((x) => !x.closest('button')).at(-1)
        const p = photo.getBoundingClientRect(), c = cap?.getBoundingClientRect(), b = img.getBoundingClientRect()
        const pages = document.querySelector('.ob-pages')
        return { src: img.getAttribute('src').split('/').pop(), alt: img.alt, nat: img.naturalWidth, ratio: +(b.width / b.height).toFixed(2), w: Math.round(b.width), text: cap?.textContent, lines: c ? Math.round(c.height / parseFloat(getComputedStyle(cap).lineHeight)) : 0, inside: c ? c.left >= p.left && c.right <= p.right + 1 : false, side: pages.scrollWidth - pages.clientWidth, doc: document.documentElement.scrollWidth - innerWidth }
      })
      say(tag, m.nat > 0 && m.inside && !!m.text && m.side <= 1 && m.doc <= 1, `${m.src} ${m.nat}px shown ${m.w}w ratio ${m.ratio} "${m.text}" ${m.lines} line(s) side ${m.side}/${m.doc}`)
      if (vp.keep && NAME !== 'firefox') {
        const box = await page.locator('.ob-photo').boundingBox()
        if (box) await page.screenshot({ path: `${OUT}/${tag}-photo-${i + 1}.jpg`, type: 'jpeg', quality: 80, clip: { x: Math.max(0, box.x - 12), y: Math.max(0, box.y - 12), width: Math.min(vp.w, box.width + 24), height: Math.min(vp.h - Math.max(0, box.y - 12), box.height + 24) } })
      }
    }
    if (vp.keep || vp.id === 'land') {
      await thumbs.nth(1).click(); await wait(700)
      await page.locator('[role=dialog] button[aria-label^="View "]').click(); await wait(700)
      await shot(page, `${tag}-enlarged`)
      await page.keyboard.press('Escape'); await wait(400)
      say(tag, await page.locator('.ob-photo').isVisible(), 'book still open after closing the enlarged picture')
    }
    if (vp.keep) {
      await page.evaluate(() => { for (const s of ['.ob-pages', '.ob-page-right', '.ob-page-left']) { const e = document.querySelector(s); if (e) e.scrollTop = e.scrollHeight } })
      await wait(300); await shot(page, `${tag}-book-end`)
    }
    if (vp.id === '320') { await page.evaluate(() => { document.querySelector('.ob-pages').scrollTop = 0 }); await wait(1500); await shot(page, `${tag}-book-late`) }
    say(tag, errors.length === 0, `errors: ${errors.join(' | ') || 'none'}`)
    await ctx.close()
  } catch (e) { say(tag, false, e.message.split('\n')[0]) }
}

// The board photo, and the book opening from it with motion on.
if (PART === 'board') for (const vp of [VPS[1], VPS[6]]) for (const theme of ['dark', 'light']) {
  const tag = `${theme}-${vp.id}-board`
  try {
    const { ctx, page, errors } = await open(vp, theme, false, '?book=slow,full')
    await wait(4500)
    const photo = page.locator('button[aria-label="Open Bezel"]').first()
    await photo.scrollIntoViewIfNeeded(); await wait(500)
    await shot(page, `${tag}`)
    if (theme === 'dark') {
      await photo.dispatchEvent('click')
      for (let i = 0; i < 9; i++) { await wait(900); await shot(page, `${tag}-open-${i}`) }
    }
    say(tag, errors.length === 0, `errors: ${errors.join(' | ') || 'none'}`)
    await ctx.close()
  } catch (e) { say(tag, false, e.message.split('\n')[0]) }
}
await browser.close()
console.log(bad ? `${bad} problem(s)` : 'all fine')
