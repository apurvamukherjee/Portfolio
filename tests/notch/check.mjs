import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
const NAME = process.env.BROWSER
const OUT = `out/${NAME}`; fs.mkdirSync(OUT, { recursive: true })
const BASE = 'http://localhost:4173/'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const lines = []
const ok = (name, pass, extra = '') => { const l = `${pass ? 'pass' : 'FAIL'} ${name} ${extra}`; lines.push(l); console.log(NAME, l); fs.writeFileSync(`${OUT}/result.txt`, lines.join('\n')) }

// A quiet 30 s tone, so the check needs neither Apple's servers nor an AAC decoder.
const rate = 8000, n = rate * 30, wav = Buffer.alloc(44 + n * 2)
wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40)
for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(600 * Math.sin((i / rate) * 440 * 6.283)), 44 + i * 2)

const browser = NAME === 'chrome' ? await chromium.launch({ channel: 'chrome' }) : await { firefox, webkit }[NAME].launch()
async function open({ w, h, touch, theme = 'dark', reduced = false, audio = 'ok', delay = 0 }) {
  const opts = { viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference' }
  if (touch) { opts.hasTouch = true; if (NAME !== 'firefox') opts.isMobile = true }
  const ctx = await browser.newContext(opts)
  await ctx.addInitScript((t) => { try { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('portfolio-intro-seen', '1') } catch {} }, theme)
  const page = await ctx.newPage()
  const state = { audio }
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message)); page.sound = state
  await page.route('https://audio-ssl.itunes.apple.com/**', async (r) => {
    if (delay) await wait(delay)
    if (state.audio === 'dead') return r.fulfill({ status: 404, body: '' })
    const range = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range ?? '')
    if (!range) return r.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body: wav })
    const a = +range[1], b = range[2] ? Math.min(+range[2], wav.length - 1) : wav.length - 1
    return r.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${wav.length}` }, body: wav.subarray(a, b + 1) })
  })
  await page.goto(BASE, { waitUntil: 'load' }); await wait(5000)
  // The runner draws slowly, so judge the notch once it has stopped moving, not after a fixed time.
  page.settle = () => page.evaluate(() => new Promise((done) => {
    let last = '', since = performance.now(); const start = since
    const look = () => { const i = document.querySelector('.island'), now = JSON.stringify([i.getBoundingClientRect(), getComputedStyle(i).visibility, getComputedStyle(i.querySelector('.island-open') ?? i).opacity]), t = performance.now()
      if (now !== last) { last = now; since = t }
      if (t - since > 700 || t - start > 9000) done(); else requestAnimationFrame(look) }
    look()
  }))
  page.shot = async (f, height = 270) => { await page.settle(); return page.screenshot({ path: `${OUT}/${f}.png`, clip: { x: 0, y: 0, width: w, height: Math.min(height, h) } }) }
  page.st = async () => { await page.settle(); return page.evaluate(() => {
    const i = document.querySelector('.island'), r = i.getBoundingClientRect(), cs = getComputedStyle(i)
    return { open: i.classList.contains('is-open'), playing: i.classList.contains('is-playing'), visible: cs.visibility === 'visible', w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top),
      pos: +(document.querySelector('.player-scrub')?.value ?? -1), moving: !!document.querySelector('.island .visualizer:not(.is-paused)'), note: document.querySelector('.player-times [role=status]')?.textContent, focus: document.activeElement?.getAttribute('aria-label') }
  }) }
  return page
}
const j = JSON.stringify
const jobs = []
const part = (name, fn) => { jobs.push(async () => { try { await fn() } catch (e) { ok(name, false, 'threw ' + e.message.split('\n')[0]) } }) }

part('desktop', async () => {
  const p = await open({ w: 1440, h: 900 })
  await p.shot('desktop-1-closed')
  await p.mouse.move(720, 400); await p.mouse.move(720, 16, { steps: 8 }); await wait(900)
  let s = await p.st(); ok('hover opens it', s.open && !s.playing, j(s)); await p.shot('desktop-2-open')
  await p.mouse.click(720, 16); await wait(3000)
  s = await p.st(); ok('a press on the notch plays', s.playing && s.moving && s.pos >= 1, j(s)); await p.shot('desktop-3-playing')
  await p.mouse.move(720, 600, { steps: 5 }); await wait(1200)
  s = await p.st(); ok('leaves, closes, keeps playing', !s.open && s.playing && s.moving, j(s)); await p.shot('desktop-4-closed-playing')
  await p.mouse.move(720, 16, { steps: 5 }); await wait(700); await p.mouse.click(720, 16); await wait(400)
  s = await p.st(); ok('a second press pauses', s.open && !s.playing && !s.moving, j(s))
  ok('no page errors', p.errors.length === 0, p.errors.join(';')); await p.context().close()
})
part('fast press', async () => {
  const p = await open({ w: 1440, h: 900 })
  await p.mouse.move(720, 60); await p.mouse.click(720, 16, { delay: 60 }); await wait(2500)
  const s = await p.st(); ok('move and press in one go plays', s.open && s.playing && s.pos >= 1, j(s)); await p.context().close()
})
part('slow network', async () => {
  const p = await open({ w: 1440, h: 900, delay: 2500 })
  await p.mouse.move(720, 60); await p.mouse.click(720, 16); await wait(200)
  let s = await p.st(); ok('says it is loading', s.note === 'Loading…', j(s)); await p.shot('desktop-5-loading')
  const next = p.getByRole('button', { name: 'Next track' }); await next.click(); await wait(150); await next.click(); await wait(8000)
  s = await p.st(); ok('skipping while it loads keeps the music on', s.playing && s.moving && s.pos >= 1, j(s)); await p.context().close()
})
part('dead song', async () => {
  const p = await open({ w: 1440, h: 900, audio: 'dead' })
  await p.mouse.move(720, 60); await p.mouse.click(720, 16); await wait(1500)
  let s = await p.st(); ok('a song that will not load says so', !s.playing && /try again/.test(s.note), j(s)); await p.shot('desktop-6-failed')
  p.sound.audio = 'ok'; await p.mouse.click(720, 16); await wait(2500)
  s = await p.st(); ok('and the next press plays it', s.playing && s.pos >= 1, j(s)); await p.context().close()
})
part('keyboard', async () => {
  const p = await open({ w: 1440, h: 900, reduced: true })
  await p.locator('.island-hit').focus(); await p.keyboard.press('Enter'); await wait(2000)
  let s = await p.st(); ok('Enter opens, plays and keeps focus', s.open && s.playing && /Pause the music/.test(s.focus), j(s)); await p.shot('desktop-7-keyboard-reduced')
  await p.keyboard.press('Tab'); s = await p.st(); ok('Tab goes into the island', /Home/.test(s.focus ?? ''), s.focus)
  await p.keyboard.press('Escape'); await wait(500); s = await p.st(); ok('Escape closes and gives focus back', !s.open && /notch/.test(s.focus ?? ''), j(s)); await p.context().close()
})
part('light', async () => {
  const p = await open({ w: 1440, h: 900, theme: 'light' })
  await p.shot('desktop-8-light-closed')
  await p.getByRole('button', { name: 'Open the music notch' }).click(); await wait(900)
  const s = await p.st(); ok('the sticky note opens it, light', s.open && !s.playing, j(s)); await p.shot('desktop-9-light-open'); await p.context().close()
})
part('tablet', async () => {
  const p = await open({ w: 820, h: 1180, touch: true })
  await p.touchscreen.tap(410, 16); await wait(2500)
  let s = await p.st(); ok('tablet: one tap opens and plays', s.open && s.playing && s.pos >= 1, j(s)); await p.shot('tablet-playing')
  await p.touchscreen.tap(410, 1100); await wait(700); await p.touchscreen.tap(410, 16); await wait(700)
  s = await p.st(); ok('tablet: tapping it again opens without stopping', s.open && s.playing, j(s)); await p.context().close()
})
for (const [id, w, h] of [['phone-390', 390, 844], ['phone-320', 320, 640], ['phone-375', 375, 812], ['land-844', 844, 390]]) part(id, async () => {
  const p = await open({ w, h, touch: true })
  let s = await p.st(); ok(`${id}: out of the way until asked for`, !s.visible, j(s)); await p.shot(`${id}-1-closed`, 500)
  await p.getByRole('button', { name: 'Open the music notch' }).tap(); await wait(2600)
  s = await p.st(); ok(`${id}: the sticky note opens it`, s.open && s.visible && s.top === 0 && s.w <= w, j(s)); await p.shot(`${id}-2-open`, 500)
  await p.locator('.player').getByRole('button', { name: 'Play' }).tap(); await wait(2600)
  s = await p.st(); ok(`${id}: plays`, s.playing && s.moving !== null && s.pos >= 1, j(s)); await p.shot(`${id}-3-playing`, 500)
  await p.touchscreen.tap(w / 2, h - 12); await wait(900)
  s = await p.st(); ok(`${id}: leaves a slim tab while playing`, !s.open && s.visible && s.h <= 18, j(s)); await p.shot(`${id}-4-tab`, 500)
  const hit = await p.evaluate(() => { const t = document.querySelector('.island').getBoundingClientRect(); return [...document.querySelectorAll('header button, header a')].map((e) => [e.getAttribute('aria-label') ?? e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.right > t.left && r.left < t.right && r.top < t.bottom).map(([n, r]) => `${n}@${Math.round(r.top)}`) })
  ok(`${id}: the tab covers no header button`, hit.length === 0, hit.join(';'))
  await p.touchscreen.tap(w / 2, 8); await wait(700); s = await p.st(); ok(`${id}: the tab opens it, music on`, s.open && s.playing, j(s))
  await p.locator('.player').getByRole('button', { name: 'Pause' }).tap(); await wait(200); await p.touchscreen.tap(w / 2, h - 12); await wait(900)
  s = await p.st(); ok(`${id}: paused and closed, it goes away`, !s.visible, j(s))
  ok(`${id}: no page errors`, p.errors.length === 0, p.errors.join(';')); await p.context().close()
})
if (process.env.GROUP) jobs.splice(0, jobs.length, ...jobs.filter((_, i) => i % 4 === +process.env.GROUP))
await Promise.all((NAME === 'webkit' ? [0] : [0, 1]).map(async () => { while (jobs.length) await jobs.shift()() }))
fs.writeFileSync(`${OUT}/result.txt`, lines.join('\n'))
await browser.close()
