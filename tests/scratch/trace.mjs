// Where the time goes while each room scrolls past, on a slowed-down laptop.
import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const A = JSON.parse(process.env.ARGS || '{}')
const b = await chromium.launch()
const [w, h, scale, touch] = A.size ?? [1440, 900, 1, false]
for (const variant of A.variants ?? ['']) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', deviceScaleFactor: scale, hasTouch: touch, isMobile: touch })
  await ctx.addInitScript(() => { localStorage.setItem('portfolio-theme', 'dark'); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') })
  const page = await ctx.newPage()
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  if (variant) await page.addStyleTag({ content: variant })
  await page.waitForTimeout(3000)
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: A.rate ?? 4 })
  console.log('== ' + (variant || 'as built'))
  for (const id of A.ids ?? ['projects', 'intro', 'about', 'skills', 'experience', 'leadership']) {
    const events = []
    cdp.removeAllListeners('Tracing.dataCollected')
    cdp.on('Tracing.dataCollected', (d) => events.push(...d.value))
    await cdp.send('Tracing.start', { transferMode: 'ReportEvents', categories: 'devtools.timeline,cc' })
    const r = await page.evaluate(async (id) => {
      const el = document.getElementById(id), top = el.getBoundingClientRect().top + scrollY - innerHeight, end = top + el.offsetHeight + innerHeight * 0.4
      const g = []; let last = performance.now(); const t0 = last
      await new Promise((done) => { const k = (t) => { g.push(t - last); last = t; const y = top + ((t - t0) / 1000) * 1500; scrollTo({ top: y, behavior: 'instant' }); y < end ? requestAnimationFrame(k) : done() }; requestAnimationFrame(k) })
      g.shift(); return { n: g.length, ms: Math.round(last - t0), worst: Math.round(Math.max(...g)) }
    }, id)
    const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res))
    await cdp.send('Tracing.end'); await done
    const sum = {}, cnt = {}
    for (const e of events) if (e.ph === 'X' && e.dur) { sum[e.name] = (sum[e.name] ?? 0) + e.dur / 1000; cnt[e.name] = (cnt[e.name] ?? 0) + 1 }
    const top = Object.entries(sum).filter(([k]) => !/RunTask|ThreadControllerImpl|Program|EvaluateScript|v8\./.test(k)).sort((a, b) => b[1] - a[1]).filter(([k]) => /Layerize|Paint$|PrePaint|FunctionCall|UpdateLayoutTree|^Layout$|^RasterTask/.test(k)).map(([k, v]) => `${k} ${Math.round(v)}/${cnt[k]}`)
    console.log(`${id}: ${Math.round((1000 * r.n) / r.ms)} fps, worst ${r.worst}, ${r.ms} ms | ${top.join(', ')}`)
  }
  await ctx.close()
}
await b.close()
