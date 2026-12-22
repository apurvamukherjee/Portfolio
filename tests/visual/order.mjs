// Checks the page order with the project shelf right after the hero:
// - a link straight to /#projects (and /library/) lands on the shelf on a first visit, with the
//   title clear of the header, on a phone and a desktop, with and without reduced motion;
// - the sections come in the menu's order;
// - the hero does not jump while the page loads (Chromium reports layout shifts);
// - the joins from the board room into the shelf, and from the shelf into About, are photographed
//   in both themes.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'

const ENGINES = { chromium, firefox, webkit }
const NAME = process.env.BROWSER || 'chromium'
const BASE = process.env.BASE || 'http://localhost:4173/'
const OUT = `visual-out/order-${NAME}`
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const VPS = [
  { id: 'phone', width: 390, height: 844, touch: true },
  { id: 'desktop', width: 1440, height: 900 },
]
const lines = []
let failed = false
const fail = (msg) => {
  failed = true
  lines.push(`FAIL ${msg}`)
}
const browser = await ENGINES[NAME].launch()

async function open(vp, theme, { reduced = false, seen = false } = {}) {
  const opts = {
    viewport: { width: vp.width, height: vp.height },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    colorScheme: theme,
  }
  if (vp.touch) {
    opts.hasTouch = true
    if (NAME !== 'firefox') opts.isMobile = true
  }
  const ctx = await browser.newContext(opts)
  await ctx.addInitScript(
    ([t, s]) => {
      try {
        localStorage.setItem('portfolio-theme', t)
        if (s) sessionStorage.setItem('portfolio-intro-seen', '1')
      } catch {}
    },
    [theme, seen],
  )
  const page = await ctx.newPage()
  page.on('pageerror', (e) => fail(`${vp.id} ${theme}: pageerror ${e.message}`))
  return { ctx, page }
}

const titleTop = (page) =>
  page.evaluate(() => {
    const h = document.querySelector('#projects h2')
    const header = document.querySelector('.site-header-wrap, header')
    return {
      top: h ? Math.round(h.getBoundingClientRect().top) : null,
      headerBottom: header ? Math.round(header.getBoundingClientRect().bottom) : 0,
      y: Math.round(scrollY),
    }
  })

for (const vp of VPS) {
  for (const theme of ['dark', 'light']) {
    // 1. Deep links on a first visit (intro not seen), with motion on and off.
    for (const [label, path] of [['#projects', '#projects'], ['/library/', 'library/']]) {
      for (const reduced of [false, true]) {
        const { ctx, page } = await open(vp, theme, { reduced })
        await page.goto(BASE + path, { waitUntil: 'load', timeout: 45000 })
        await wait(2500)
        const t = await titleTop(page)
        const tag = `${vp.id} ${theme} ${label}${reduced ? ' reduced' : ''}`
        const ok = t.top !== null && t.top >= t.headerBottom - 4 && t.top < vp.height * 0.5
        lines.push(`${ok ? 'ok  ' : ''}${tag}: shelf title at ${t.top}px, header ends ${t.headerBottom}px, scrolled ${t.y}px`)
        if (!ok) fail(`${tag}: link did not land on the shelf`)
        if (!reduced && label === '#projects') await page.screenshot({ path: `${OUT}/${vp.id}-${theme}-deeplink.png` })
        await ctx.close()
      }
    }

    // 2. Order, layout shift and the two joins (intro already seen, so the page is settled).
    const { ctx, page } = await open(vp, theme, { seen: true })
    await page.addInitScript(() => {
      window.__shift = 0
      try {
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shift += e.value
        }).observe({ type: 'layout-shift', buffered: true })
      } catch {}
    })
    await page.goto(BASE, { waitUntil: 'load', timeout: 45000 })
    await wait(1500)
    const info = await page.evaluate(() => ({
      order: [...document.querySelectorAll('main > section, main > * > section, main section[id]')]
        .map((s) => s.id)
        .filter((id, i, a) => id && a.indexOf(id) === i),
      nav: [...document.querySelectorAll('header nav a')].map((a) => a.getAttribute('href')),
      shift: Math.round((window.__shift || 0) * 1000) / 1000,
      lazy: [...document.querySelectorAll('#projects img')].filter((i) => i.loading === 'lazy').length,
      eager: [...document.querySelectorAll('#projects img')].filter((i) => i.loading !== 'lazy').length,
    }))
    const tag = `${vp.id} ${theme}`
    lines.push(`${tag}: sections ${info.order.join(' > ')}; layout shift ${NAME === 'chromium' ? info.shift : 'n/a'}; shelf images lazy ${info.lazy}, eager ${info.eager}`)
    const want = ['home', 'projects', 'intro', 'about']
    if (want.join() !== info.order.slice(0, 4).join()) fail(`${tag}: order is ${info.order.join(' > ')}`)
    if (NAME === 'chromium' && info.shift > 0.1) fail(`${tag}: layout shift ${info.shift}`)
    // The joins: the shelf's top edge, then its bottom edge, in the middle of the screen.
    for (const [name, sel, edge] of [['intro-to-shelf', '#projects', 'top'], ['shelf-to-about', '#about', 'top']]) {
      await page.evaluate(
        ([s, e]) => {
          const r = document.querySelector(s).getBoundingClientRect()
          scrollTo(0, scrollY + r[e] - innerHeight / 2)
        },
        [sel, edge],
      )
      await wait(900)
      await page.screenshot({ path: `${OUT}/${vp.id}-${theme}-${name}.png` })
    }
    // From the board straight down to the shelf: the full stretch, as one tall picture.
    const box = await page.evaluate(() => {
      const a = document.querySelector('#home').getBoundingClientRect()
      const b = document.querySelector('#projects').getBoundingClientRect()
      return { y: Math.max(0, a.bottom + scrollY - 200), h: b.top + scrollY + 500 - Math.max(0, a.bottom + scrollY - 200) }
    })
    await page.screenshot({ path: `${OUT}/${vp.id}-${theme}-board-to-shelf.png`, fullPage: true, clip: { x: 0, y: box.y, width: vp.width, height: box.h } })
    await ctx.close()
  }
}

await browser.close()
fs.writeFileSync(`${OUT}/summary.txt`, lines.join('\n') + '\n')
for (const l of lines) console.log(`${NAME} ${l}`)
process.exit(failed ? 1 : 0)
