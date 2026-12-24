// How long after arriving every photo is up, before and after; and the falling code on the way down.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER
const b = await { chromium, firefox, webkit }[NAME].launch()
for (const round of [1, 2]) for (const [tag, base] of [['before', 'http://localhost:4174/'], ['after', 'http://localhost:4173/']]) for (const scale of [1, 2]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark', deviceScaleFactor: scale })
  await ctx.addInitScript(() => {
    localStorage.setItem('portfolio-theme', 'dark')
    sessionStorage.setItem('portfolio-intro-seen', '1')
    sessionStorage.setItem('board-rang', '1')
  })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('pageerror', e.message))
  const t0 = Date.now()
  await page.goto(base, { waitUntil: 'commit' })
  const up = await page.waitForFunction(() => {
    const all = [...document.querySelectorAll('.hb-board button[aria-label^="Open "]')].filter((x) => !/palette|terminal|notch/.test(x.getAttribute('aria-label')))
    return all.length >= 24 && all.every((x) => +getComputedStyle(x).opacity > 0.95) ? Math.round(performance.now()) : 0
  }, null, { timeout: 30000, polling: 100 }).then((h) => h.jsonValue()).catch(() => 'never')
  console.log(`${round} ${NAME} ${tag.padEnd(6)} x${scale}: every photo up at ${up} ms (${Date.now() - t0} ms by the clock)`)
  if (round === 1 && scale === 1) {
    await page.waitForTimeout(1500)
    await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }))
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `out/scroll-${tag}.jpg`, type: 'jpeg', quality: 85 })
  }
  await ctx.close()
}
await b.close()
