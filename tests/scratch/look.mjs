// The radio on the floor and the speaker in the header, on and off, in both modes, at every shape of screen.
import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await chromium.launch()
for (const [w, h, s] of [[1440, 900, 2], [1180, 820, 1], [1024, 768, 1], [1920, 1080, 1], [844, 390, 2], [1366, 768, 1], [820, 1180, 1], [390, 844, 1]]) for (const theme of ['dark', 'light']) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: s, colorScheme: theme })
  await ctx.addInitScript((t) => { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1') }, theme)
  const page = await ctx.newPage()
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 20000 })
  await wait(2500)
  await page.screenshot({ path: `out/${w}-${theme}-on.png` })
  const box = async (sel, pad) => { const r = await page.locator(sel).first().boundingBox().catch(() => null); return r && { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: Math.min(w - Math.max(0, r.x - pad), r.width + pad * 2), height: Math.min(h - Math.max(0, r.y - pad), r.height + pad * 2) } }
  const seen = await page.locator('.hb-radio').first().isVisible().catch(() => false)
  if (seen) {
    const r = await page.locator('.hb-radio').boundingBox()
    const near = await page.evaluate(() => { const q = (s) => document.querySelector(s)?.getBoundingClientRect(); const a = q('.hb-radio'); return Object.fromEntries(['.hb-recorder', '.hb-mug', '.hb-clock', '.hb-figure-btn', '.hb-cue', '[aria-label="Open resume PDF"]'].map((s) => { const c = q(s); return [s, c && c.width && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom ? 'OVERLAPS' : 'clear'] })) })
    console.log(w, h, theme, 'radio', Math.round(r.width), 'x', Math.round(r.height), JSON.stringify(near))
    const hits = await page.evaluate(() => { const r = document.querySelector('.hb-radio').getBoundingClientRect(); return [[.5,.6],[.08,.6],[.92,.6],[.5,.92],[.5,.12]].map(([x,y]) => { const e = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return e?.closest('.hb-radio') ? 'radio' : (e?.closest('button,a')?.className || 'nothing') }) })
    console.log('   pressing it at the middle, left, right, foot, handle hits', hits.join(', '))
    await page.mouse.move(w / 2, 5)
    if (w === 1440) for (const on of ['on', 'off']) {
      if (on === 'off') { await page.locator('.hb-radio').click(); await page.mouse.move(w / 2, h * 0.3); await wait(1200) }
      await page.screenshot({ path: `out/radio-${theme}-${on}.png`, clip: await box('.hb-radio', 60) })
      await page.screenshot({ path: `out/speaker-${theme}-${on}.png`, clip: await box('.site-toggle .snd-switch', 46) })
    }
  } else console.log(w, h, theme, 'no radio; header speaker', JSON.stringify(await page.locator('.site-toggle .snd-switch').boundingBox()))
  await ctx.close()
}
await b.close()
