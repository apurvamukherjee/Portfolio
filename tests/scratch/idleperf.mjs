// How it runs with the bike running: main (4174, headlight only) and this branch (4173), slowed down.
import * as pw from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const A = JSON.parse(process.env.ARGS || '{}')
const [w, h, scale, touch] = A.size ?? [1440, 900, 1, false]
const b = await pw.chromium.launch()
const CSS = { after: '', 'no shake': '.st-bike > svg { animation: none !important }', 'no smoke': '.st-puff { display: none !important }', 'no light': '[data-lit], [data-flame] { display: none !important }', 'no beam': '.st-beam { animation: none !important }' }
const RUNS = [['before', 'http://localhost:4174/'], ...Object.keys(CSS).slice(0, A.parts ? 9 : 1).map((k) => [k, 'http://localhost:4173/'])]
for (const round of [1, 2, 3]) for (const [tag, base] of RUNS) for (const rate of A.rates ?? [1, 4]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', deviceScaleFactor: scale, hasTouch: touch, isMobile: touch })
  await ctx.addInitScript(() => { localStorage.setItem('portfolio-theme', 'dark'); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1'); window.__long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ type: 'longtask' }) })
  const page = await ctx.newPage()
  await page.goto(base, { waitUntil: 'load' })
  await page.waitForTimeout(3000)
  if (CSS[tag]) await page.addStyleTag({ content: CSS[tag] })
  await page.evaluate((f) => { const e = document.querySelector('.st-kerb'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * f, behavior: 'instant' }) }, touch ? 0.3 : 0.42)
  await page.waitForTimeout(2500)
  await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate })
  await page.waitForTimeout(500)
  const out = await page.evaluate(async () => {
    const frames = async (ms) => { const g = []; let last = performance.now(); const t0 = last; await new Promise((d) => { const k = (t) => { if (t > last) g.push(t - last); last = t; t - t0 < ms ? requestAnimationFrame(k) : d() }; requestAnimationFrame(k) }); g.sort((a, b) => a - b); return `${Math.round(1000 / (g.reduce((a, b) => a + b, 0) / g.length))} fps, 95% under ${Math.round(g[Math.floor(g.length * 0.95)])} ms, worst ${Math.round(g.at(-1))}` }
    const still = await frames(3000)
    window.__long.length = 0
    const t = performance.now(); document.querySelector('.st-bike').click(); const press = Math.round(performance.now() - t)
    const first = await frames(3000)
    const on = await frames(9000)
    return { still, press, first, on, long: window.__long.join(',') }
  })
  console.log(`${round} ${tag.padEnd(9)} ${w}@${scale} cpu/${rate}: still ${out.still} | press ${out.press} ms | first 3 s ${out.first} | then ${out.on} | long tasks ${out.long || 'none'}`)
  await ctx.close()
}
await b.close()
