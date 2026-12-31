// Frames: the street with the bike running on main (4174) and here (4173), and the ride itself, at full speed and slowed down.
import * as pw from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const A = JSON.parse(process.env.ARGS || '{}')
const [w, h, scale, touch] = A.size
const b = await pw.chromium.launch()
const frames = (page, ms) => page.evaluate((ms) => new Promise((done) => { const g = []; let last = performance.now(); const t0 = last; const k = (t) => { if (t > last) g.push(t - last); last = t; t - t0 < ms ? requestAnimationFrame(k) : (g.sort((a, b) => a - b), done(`${Math.round(1000 / (g.reduce((a, b) => a + b, 0) / g.length))} fps, 95% under ${Math.round(g[Math.floor(g.length * 0.95)])} ms, worst ${Math.round(g.at(-1))}`)) }; requestAnimationFrame(k) }), ms)
for (const round of [1, 2]) for (const [tag, base] of [['main', 'http://localhost:4174/'], ['here', 'http://localhost:4173/']]) for (const rate of [1, 4]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', deviceScaleFactor: scale, hasTouch: touch, isMobile: touch })
  await ctx.addInitScript(() => { localStorage.setItem('portfolio-theme', 'dark'); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') })
  const page = await ctx.newPage()
  let bytes = 0
  page.on('response', async (r) => { if (r.url().startsWith(base)) bytes += +(r.headers()['content-length'] ?? 0) || (await r.body().catch(() => '')).length })
  const t = Date.now()
  await page.goto(base, { waitUntil: 'load' })
  const load = Date.now() - t
  await page.waitForTimeout(3000)
  const first = bytes
  await page.evaluate((f) => { const e = document.querySelector('.st-kerb'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * f, behavior: 'instant' }) }, touch ? 0.3 : 0.42)
  await page.waitForTimeout(2500)
  await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate })
  await page.waitForTimeout(500)
  const still = await frames(page, 3000)
  await page.evaluate(() => document.querySelector('.st-bike').click())
  await page.waitForTimeout(2500)
  const on = await frames(page, 5000)
  let ride = ''
  if (tag === 'here') {
    const t = Date.now()
    await page.evaluate(() => document.querySelector('.st-go').click())
    await page.waitForSelector('.nr[data-ready]', { timeout: 60000 })
    const ready = Date.now() - t
    await page.waitForTimeout(1500)
    await page.evaluate(() => document.querySelector('.nr-cruise').click())
    const a = await frames(page, 5000); const c = await frames(page, 8000)
    ride = ` | ride ready in ${ready} ms, first 5 s ${a}, then ${c}, canvas ${await page.evaluate(() => { const c = document.querySelector('.nr-road'); return `${c.width}x${c.height}` })}`
  }
  console.log(`${round} ${tag} ${w}@${scale} cpu/${rate}: loaded in ${load} ms, ${Math.round(first / 1024)} KB | street ${still} | bike on ${on}${ride}`)
  await ctx.close()
}
await b.close()
