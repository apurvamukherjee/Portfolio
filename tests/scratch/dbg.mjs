import { webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const b = await webkit.launch()
await Promise.all([['as is', ''], ['no scene', '.rm-scene{display:none!important}'], ['no anim', '*,*::before,*::after{animation:none!important}'], ['no after', '.rm::after{display:none!important}'], ['no cv', '.rm,.hb-section{content-visibility:visible!important}'], ['hidden clip', '.rm{overflow:hidden!important}'], ['no lift', '.lf{display:none!important}']].map(async ([name, css]) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
  await ctx.addInitScript(() => { sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') })
  const page = await ctx.newPage()
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  if (css) await page.addStyleTag({ content: css })
  await page.waitForTimeout(2500)
  await page.evaluate(() => scrollTo({ top: document.querySelector('#projects').getBoundingClientRect().top + scrollY - 40, behavior: 'instant' }))
  const out = []
  const t0 = Date.now()
  for (let i = 0; i < 14; i++) {
    const r = await page.evaluate(() => { const b = document.querySelectorAll('.ct button')[3], r = b.getBoundingClientRect(); const at = (x, y) => document.elementsFromPoint(x, y).slice(0, 2).map((e) => (e.className?.baseVal ?? e.className ?? '') || e.tagName).join('<'); return at(r.x + r.width / 2, r.y + r.height / 2) + ' | ' + at(200, 300) + ' | ' + at(700, 700) })
    out.push(`${Date.now() - t0}ms ${r}`)
    await page.waitForTimeout(500)
  }
  console.log('== ' + name + '\n' + out.filter((l, i) => i === 0 || l.split('ms ')[1] !== out[i - 1].split('ms ')[1]).join('\n'))
  await ctx.close()
}))
await b.close()
