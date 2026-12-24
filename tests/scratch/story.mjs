// Walks down the page and photographs it. ARGS: JSON { sizes: [[w,h,scale,touch]], themes, only: [ids], step, extra }
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
const NAME = process.env.BROWSER || 'chromium'
const BASE = process.env.BASE || 'http://localhost:4173/'
const A = JSON.parse(process.env.ARGS || '{}')
fs.mkdirSync('out', { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await { chromium, firefox, webkit }[NAME].launch()
const errors = []
for (const [w, h, scale = 1, touch = false] of A.sizes ?? [[1440, 900]]) for (const theme of A.themes ?? ['dark']) {
  const tag = `${w}x${h}-${theme}`
  try {
    const o = { viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: theme, reducedMotion: A.reduced ? 'reduce' : 'no-preference' }
    if (touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
    const ctx = await browser.newContext(o)
    await ctx.addInitScript((t) => {
      try {
        localStorage.setItem('portfolio-theme', t)
        sessionStorage.setItem('portfolio-intro-seen', '1')
        sessionStorage.setItem('board-rang', '1')
        sessionStorage.setItem('board-calm', '0')
      } catch {}
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })
    }, theme)
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(`${tag} pageerror ${e.message}`))
    page.on('console', (m) => m.type() === 'error' && !/googletag|404|ERR_|Failed to load/.test(m.text()) && errors.push(`${tag} console ${m.text().slice(0, 300)}`))
    await page.goto(BASE + (A.q ?? ''), { waitUntil: 'load', timeout: 45000 })
    await wait(2500)
    const secs = await page.evaluate(() => [...document.querySelectorAll('main section[id], footer')].filter((e) => !e.parentElement.closest('section[id]')).map((e) => ({ id: e.id || 'footer', y: Math.round(e.getBoundingClientRect().top + scrollY), h: e.offsetHeight })))
    console.log(tag, JSON.stringify(secs), 'page', await page.evaluate(() => document.documentElement.scrollHeight))
    for (const s of secs) {
      if (A.only && !A.only.includes(s.id)) continue
      const step = Math.round(h * (A.step ?? 0.86))
      const lead = A.lead ?? 0
      const from = Math.max(0, await page.evaluate((id) => Math.round((document.getElementById(id) ?? document.querySelector('footer')).getBoundingClientRect().top + scrollY), s.id) - lead)
      const tall = await page.evaluate((id) => (document.getElementById(id) ?? document.querySelector('footer')).offsetHeight, s.id)
      let n = 0
      for (let y = from; y < from + tall + lead - h * 0.12 || n === 0; y += step) {
        await page.evaluate(async (to) => {
          const a = scrollY, d = to - a
          for (let i = 1; i <= 14; i++) { scrollTo({ top: a + (d * i) / 14, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 28)) }
        }, y)
        await wait(A.settle ?? 1500)
        await page.screenshot({ path: `out/${tag}-${s.id}-${n++}.jpg`, type: 'jpeg', quality: 84 })
        if (n > 9) break
      }
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (wide > 1) errors.push(`${tag} scrolls sideways by ${wide}`)
    await ctx.close()
  } catch (e) { errors.push(`${tag}: ${e.message.split('\n').slice(0, 3).join(' ')}`) }
}
await browser.close()
fs.writeFileSync('out/errors.txt', errors.join('\n') + '\n')
console.log('errors:', errors.length, '\n' + errors.join('\n'))
