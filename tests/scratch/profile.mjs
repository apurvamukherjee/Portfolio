// What the page spends its time on at the very bottom, with and without the name.
import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch()
for (const mode of ['none', 'idle', 'stir']) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
  await ctx.addInitScript(() => { localStorage.setItem('portfolio-theme', 'dark'); sessionStorage.setItem('portfolio-intro-seen', '1') })
  const page = await ctx.newPage()
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  for (let i = 0; i < 6; i++) { await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: 'instant' })); await page.waitForTimeout(200) }
  if (mode === 'none') await page.addStyleTag({ content: '.ft-name-ink, .ft-name-glow { display: none !important }' })
  await page.waitForTimeout(800)
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 })
  await cdp.send('Performance.enable')
  const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  await cdp.send('Profiler.start')
  const box = await page.locator('.ft-name').boundingBox()
  const t0 = Date.now()
  while (Date.now() - t0 < 5000) {
    const p = (Date.now() - t0) / 1000
    if (mode === 'stir') await page.mouse.move(box.x + box.width * (0.5 + 0.48 * Math.sin(p * 2)), box.y + box.height * (0.6 + 0.25 * Math.sin(p * 5)))
    await page.waitForTimeout(16)
  }
  const { profile } = await cdp.send('Profiler.stop')
  const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const self = new Map()
  const byId = new Map(profile.nodes.map((n) => [n.id, n]))
  profile.samples.forEach((id, i) => {
    const f = byId.get(id).callFrame
    const key = `${f.functionName || '(anonymous)'} ${f.url.split('/').pop()}:${f.lineNumber}:${f.columnNumber}`
    self.set(key, (self.get(key) ?? 0) + profile.timeDeltas[i])
  })
  const d = (k) => (((m1[k] - m0[k]) / 5) * 100).toFixed(0) + '%'
  console.log(`prof ${mode}: script ${d('ScriptDuration')}, layout ${d('LayoutDuration')}, style ${d('RecalcStyleDuration')}, all main-thread tasks ${d('TaskDuration')}, frames ${m1.Frames - m0.Frames}`)
  for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 9)) console.log(`prof   ${(v / 50000).toFixed(1)}% ${k}`)
  await ctx.close()
}
await b.close()
fs.readdirSync('dist/assets').filter((f) => f.endsWith('.js')).forEach((f) => fs.copyFileSync(`dist/assets/${f}`, `out/${f}`))
