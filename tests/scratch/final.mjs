// The pictures to hand over.
import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const A = JSON.parse(process.env.ARGS || '{}')
const b = await chromium.launch()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const open = async (w, h, scale, theme, touch) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: theme, hasTouch: !!touch, isMobile: !!touch })
  await ctx.addInitScript((t) => { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1'); sessionStorage.setItem('board-calm', '0') }, theme)
  const page = await ctx.newPage()
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  await wait(3500)
  if (!touch) await page.mouse.move(4, 500)
  const to = async (sel, at, settle = 2600) => {
    await page.evaluate(async ([s, at]) => {
      const y = document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * at, a = scrollY
      for (let i = 1; i <= 16; i++) { scrollTo({ top: a + ((y - a) * i) / 16, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 25)) }
    }, [sel, at])
    await wait(settle)
  }
  const shot = (name, o = {}) => page.screenshot({ path: `out/${name}.jpg`, type: 'jpeg', quality: 86, ...o })
  return { ctx, page, to, shot }
}
const SETS = {
  library: async () => {
    const { ctx, page, to, shot } = await open(1440, 900, 2, 'dark')
    await to('#projects', 0.12); await shot('library-night')
    await to('.bc', 0.14); await shot('library-shelves')
    await page.locator('.bk-spine').nth(10).hover(); await wait(1500); await shot('library-spine-turned')
    await page.mouse.move(4, 500)
    await to('#projects', 0.12, 700)
    await page.locator('.ct-drawer').nth(3).click(); await page.mouse.move(4, 500); await wait(2000); await shot('library-games-drawer')
    await page.locator('.ct-drawer').first().click(); await wait(900)
    const book = page.locator('#projects button[aria-label^="Open "]').first()
    await book.scrollIntoViewIfNeeded(); await book.click()
    await wait(520); await shot('book-opening-1', { scale: 'css' }); await wait(200); await shot('book-opening-2', { scale: 'css' }); await wait(2200); await page.mouse.move(4, 500); await shot('book-open')
    await ctx.close()
  },
  rooms: async () => {
    const { ctx, page, to, shot } = await open(1440, 900, 2, 'dark')
    await to('#intro', 0.09); await page.locator('.iv-mirror').click(); await page.mouse.move(4, 500); await wait(1200); await shot('interview-room')
    await to('#about', 0.09); await shot('his-room')
    await to('.hr-shelf', 0.35, 1200); await page.locator('.hr-thing').first().click(); await page.mouse.move(4, 500); await wait(2600); await shot('his-room-shelf')
    await to('#skills', 0.09); await shot('workshop')
    await to('.dr:nth-of-type(4)', 0.1); await shot('workshop-drawers')
    await to('#experience', 0.09); await shot('office')
    await ctx.close()
  },
  street: async () => {
    const { ctx, page, to, shot } = await open(1440, 900, 2, 'dark')
    await to('.of-hall', -0.45); await shot('office-floor')
    await to('#leadership', 0.09); await shot('street')
    await to('.st-kerb', 0.42); await shot('street-bike')
    await to('.sb-about', 0.42); await shot('between-two-floors')
    await to('footer', 0.4); await shot('the-way-down')
    await ctx.close()
  },
  day: async () => {
    const { ctx, to, shot } = await open(1440, 900, 2, 'light')
    await to('#projects', 0.12); await shot('library-day')
    await to('#intro', 0.09); await shot('interview-day')
    await to('#about', 0.09); await shot('his-room-day')
    await to('#skills', 0.09); await shot('workshop-day')
    await to('#experience', 0.09); await shot('office-day')
    await to('#leadership', 0.09); await shot('street-day')
    await ctx.close()
  },
  whole: async () => {
    for (const theme of ['dark', 'light']) {
      const { ctx, page, to, shot } = await open(1440, 900, 1, theme)
      for (const s of ['#projects', '.bc', '#intro', '.iv-table', '#about', '.hr-shelf', '.tg-line', '#skills', '.dr:nth-of-type(3)', '.dr:nth-of-type(4)', '.dr:nth-of-type(5)', '#experience', '.of-hall', '#leadership', '.st-kerb', 'footer']) await to(s, 0.3, 700)
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await wait(2500)
      await page.addStyleTag({ content: '.rm,.hb-section{content-visibility:visible!important}.site-header-wrap,header,[class*=notch],.corner-float,.film-grain{display:none!important}' })
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(3000)
      await shot(`whole-${theme}`, { fullPage: true })
      await ctx.close()
    }
  },
  phone: async () => {
    for (const theme of ['dark', 'light']) {
      const { ctx, to, shot } = await open(390, 844, 2, theme, true)
      for (const [s, at, n] of [['#projects', 0.1, 'archive'], ['.bc', 0.12, 'shelves'], ['.iv-mirror', 0.2, 'interview'], ['#about', 0.1, 'room'], ['.ws-chest', 0.16, 'workshop'], ['.of-bay:nth-child(3)', 0.12, 'office'], ['#leadership', 0.1, 'street'], ['.st-kerb', 0.35, 'bike']]) { await to(s, at, 2000); await shot(`phone-${theme}-${n}`) }
      await ctx.close()
    }
  },
}
await SETS[A.set]()
await b.close()
