// Frames a second and time to the first full board, in any engine, before and after.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER
const b = await { chromium, firefox, webkit }[NAME].launch()
for (const [tag, base, calm] of [['before', 'http://localhost:4174/', ''], ['after full', 'http://localhost:4173/', '0'], ['after calm', 'http://localhost:4173/', '1'], ['before', 'http://localhost:4174/', ''], ['after full', 'http://localhost:4173/', '0']]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
  await ctx.addInitScript((calm) => {
    localStorage.setItem('portfolio-theme', 'dark')
    sessionStorage.setItem('portfolio-intro-seen', '1')
    sessionStorage.setItem('board-rang', '1')
    if (calm) sessionStorage.setItem('board-calm', calm)
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })
    window.__marks = []
    let n = 0
    const tick = () => { n++; requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
    let was = 0
    setInterval(() => {
      const all = [...document.querySelectorAll('.hb-board button')].filter((x) => /^Open /.test(x.getAttribute('aria-label')) && !/palette|terminal|notch/.test(x.getAttribute('aria-label')))
      window.__marks.push([Math.round(performance.now()), n - was, all.filter((x) => +getComputedStyle(x).opacity > 0.9).length])
      was = n
    }, 1000)
  }, calm)
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('pageerror', e.message))
  await page.goto(base, { waitUntil: 'commit' })
  await new Promise((r) => setTimeout(r, 9000))
  const m = await Promise.race([page.evaluate(() => window.__marks), new Promise((r) => setTimeout(() => r('no answer'), 8000))])
  console.log(tag.padEnd(11), JSON.stringify(m), '(ms, frames in that second, photos up)')
  await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 4000))])
}
process.exit(0)
