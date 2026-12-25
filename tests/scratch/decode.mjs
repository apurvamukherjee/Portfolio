// The bike's recording in this browser: how it unpacks, where the cuts land, the seam of the idle, and how soon a press is heard.
import { chromium, firefox, webkit } from 'playwright'
const NAME = process.env.BROWSER || 'chromium'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await { chromium, firefox, webkit }[NAME].launch()
let bad = 0
const ok = (what, pass, extra = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${what} ${extra}`) }
for (const [w, h, touch] of [[1440, 900, false], [820, 1180, true], [390, 844, true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch })
  await ctx.addInitScript(() => {
    sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1')
    window.__starts = []
    const s = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...a) { window.__starts.push([performance.now(), +this.buffer.duration.toFixed(2)]); return s.apply(this, a) }
  })
  const page = await ctx.newPage()
  const fetched = () => page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /\.mp3/.test(n)))
  let got = []
  await page.goto('http://localhost:4173/', { waitUntil: 'load' })
  await wait(2500)
  got = await fetched()
  ok(`${w}: not fetched at the top of the page`, got.length === 0)
  await page.evaluate(() => { const e = document.querySelector('.st-kerb'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * 0.4, behavior: 'instant' }) })
  const seen = () => page.evaluate(() => { const r = document.querySelector('.st-ride').getBoundingClientRect(); return `bike from ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight}, page ${document.documentElement.scrollHeight}, mp3 ${performance.getEntriesByType('resource').filter((e) => /mp3/.test(e.name)).map((e) => Math.round(e.startTime))}, now ${Math.round(performance.now())}` })
  for (const ms of [100, 1000, 1400]) { await wait(ms); console.log(w, await seen()) }
  got = await fetched()
  if (!got.length) { await wait(4000); console.log(w, await seen()); got = await fetched() }
  ok(`${w}: fetched near the bike`, got.length === 1, String(got.length))
  if (w === 1440 && got[0]) {
    const r = await page.evaluate(async (url) => {
      const bytes = await (await fetch(url)).arrayBuffer()
      const t = performance.now(); const d = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes); const ms = performance.now() - t
      const x = d.getChannelData(0), S = d.sampleRate, at = []
      for (const p of [24.578, 25.378, 26.178, 26.978]) { let i = Math.round((p - 0.15) * S); while (Math.abs(x[i]) < 0.12 && i < x.length) i++; at.push(Math.round((i / S - p) * 1000)) }
      const A = Math.round(12.93898 * S), B = Math.round(18.59304 * S), n = Math.round(0.03 * S); let e = 0, s = 0
      for (let i = -n; i < n; i++) { e += (x[A + i] - x[B + i]) ** 2; s += x[A + i] ** 2 }
      return { ms: Math.round(ms), secs: d.duration, S, at, seam: Math.round(10 * Math.log10(e / s)) }
    }, got[0])
    console.log(JSON.stringify(r))
    ok('the cuts land where they should', r.at.every((v) => Math.abs(v) < 60), r.at.join(' ms, ') + ' ms')
    ok('the idle has no seam', r.seam < -15, `${r.seam} dB`)
  }
  const press = () => page.evaluate(() => { window.__starts = []; const t = performance.now(); document.querySelector('.st-bike').click(); return [t, performance.now() - t] })
  const [t0, busy] = await press()
  await wait(700)
  const st = await page.evaluate(() => window.__starts)
  ok(`${w}: the press does not wait`, busy < 30, `${busy.toFixed(1)} ms`)
  ok(`${w}: the starter is asked for at once`, st.length > 0 && st[0][0] - t0 < 60, st.length ? `${(st[0][0] - t0).toFixed(0)} ms` : 'never')
  await ctx.close()
}
await b.close()
console.log(bad ? `${bad} BAD` : 'ALL GOOD')
