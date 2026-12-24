// Finds everything on the page that can be pressed, floor by floor and in every overlay, and asks which
// sound it makes. Then presses one of each kind and listens that something was really played.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const NAME = process.env.BROWSER || 'chromium'
const A = JSON.parse(process.env.ARGS || '{}')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const table = fs.readFileSync(new URL('./table.js', import.meta.url), 'utf8')
const b = await { chromium, firefox, webkit }[NAME].launch()
let bad = 0
const ok = (what, pass, extra = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${what} ${extra}`) }
const all = new Map()
for (const [w, h, scale = 1, touch = false, theme = 'dark'] of A.sizes ?? [[1440, 900, 1], [820, 1180, 1, true, 'light'], [390, 844, 2, true]]) {
  console.log('==', NAME, w, theme)
  const o = { viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: theme }
  if (touch) { o.hasTouch = true; if (NAME !== 'firefox') o.isMobile = true }
  const ctx = await b.newContext(o)
  await ctx.addInitScript(table)
  await ctx.addInitScript((t) => {
    if (!sessionStorage.getItem('once')) { localStorage.setItem('portfolio-theme', t); sessionStorage.setItem('once', '1') }
    sessionStorage.setItem('portfolio-intro-seen', '1'); sessionStorage.setItem('board-rang', '1')
    window.__played = 0
    for (const K of [window.AudioBufferSourceNode, window.OscillatorNode]) { if (!K) continue; const s = K.prototype.start; K.prototype.start = function (...a) { window.__played++; return s.apply(this, a) } }
    window.__made = 0
    const C = window.AudioContext; if (C) window.AudioContext = class extends C { constructor(...a) { super(...a); window.__made++ } }
    window.__cost = []
    window.open = () => null
  }, theme)
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(e.message))
  ctx.on('page', (p) => p !== page && p.close().catch(() => {}))
  const list = (where) => page.evaluate((where) => [...document.querySelectorAll('button, a[href], [role="button"], [role="option"], [role="tab"], summary')].map((e) => {
    const s = window.__soundOf(e)
    const cls = String(e.className?.baseVal ?? e.className).split(' ').filter((c) => !/[[:/]/.test(c)).slice(0, 2).join('.')
    return { where: e.closest('section[id]')?.id || (e.closest('footer') ? 'footer' : e.closest('dialog, [role=dialog]') ? 'overlay' : 'over the page'), what: (e.getAttribute('aria-label') || e.textContent.trim()).replace(/\s+/g, ' ').slice(0, 60), cls, sound: s ? s.sound ?? 'its own' : undefined, tune: s?.tune }
  }), where).then((l) => l.forEach((x) => all.set(`${x.where}|${x.what}`, x)))
  const press = (s) => (touch ? page.locator(s).first().tap({ timeout: 6000 }) : page.locator(s).first().click({ timeout: 6000 }))
  const go = async (s, f = 0.4) => { await page.evaluate(([s, f]) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * f, behavior: 'instant' }) }, [s, f]); await wait(1300) }
  // What sways never holds still long enough for a careful press, so those are pressed from inside.
  const poke = (s) => page.evaluate((s) => document.querySelector(s).click(), s)
  const heard = async (what, s, settle = 700, by = press) => {
    try {
      const was = await page.evaluate(() => window.__played)
      await by(s)
      const n = (await page.evaluate(() => window.__played)) - was
      ok(`${what} is heard`, n > 0, `${n} grains`)
      await wait(settle)
    } catch (e) { ok(what, false, e.message.split('\n')[0]) }
  }
  try {
    await page.goto('http://localhost:4173/', { waitUntil: 'load' })
    await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 20000 })
    await wait(2500)
    ok('silent until a press', (await page.evaluate(() => window.__made)) === 0)
    await page.screenshot({ path: `out/${w}-${theme}-hero.png` })
    await list()
    // The board
    await heard('the bulb', '.hb-bulb', 700, poke); await heard('the bulb again', '.hb-bulb', 700, poke)
    await heard('poking me', '.hb-figure-btn', 4200)
    if (await page.locator('.hb-radio').first().isVisible().catch(() => false)) {
      await press('.hb-radio'); await wait(500)
      await page.screenshot({ path: `out/${w}-${theme}-hero-muted.png` })
      const was = await page.evaluate(() => window.__played)
      await poke('.hb-bulb'); await poke('.hb-bulb')
      ok('muted from the radio, nothing is played', (await page.evaluate(() => window.__played)) === was)
      ok('and the header agrees', (await page.locator('.site-toggle .snd[data-muted]').count()) === 1)
      await heard('the radio coming back', '.hb-radio')
    }
    await page.evaluate(() => document.querySelector('[role=grid] button').click()); await wait(200)
    ok('noughts and crosses', true)
    await page.evaluate(() => document.querySelector('[data-photo]').click()); await wait(2600)
    await list(); await heard('closing a book', '[aria-label="Close book"]', 2000)
    await heard('the badge', '.logo-badge', 3000)
    // Archive
    await go('#projects', 0.05); await list()
    await go('.ct', 0.4); await heard('a catalogue drawer', '.ct-drawer >> nth=1')
    if (await page.locator('.ar-clear').count()) await list()
    await go('.rd-knob', 0.5); await heard('the film reader', '.rd-knob >> nth=1')
    await go('.ks-thing', 0.5); await heard('a keepsake', '.ks-thing')
    // Interview room, his room, workshop, office
    await go('.iv-mirror', 0.4); await heard('the mirror', '.iv-mirror'); await list()
    await go('.hr-shelf', 0.5); await heard('the helmet', '.hr-thing[aria-pressed]')
    await heard('the lanterns', '[aria-label^="Graduation portrait"]', 900)
    await go('.dr', 0.4); await page.evaluate(() => document.querySelector('.dr-slots button')?.scrollIntoView({ block: 'center' })); await wait(1500)
    await go('.ws-stop', 0.5); await heard('do not press', '.ws-stop button', 1600)
    await go('.of-bay[data-now]', 0.2); await heard('knocking', 'button.of-knob'); await list()
    // The street
    await go('.st-kerb', 0.4); await heard('the headlight', '.st-light'); await heard('the bike', '.st-bike', 1500); await press('.st-bike'); await wait(1300)
    await go('footer', 0.1); await list()
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await wait(1500)
    await heard('the name', '.ft-name')
    await list()
    // What opens over the page
    if (w < 998) { await heard('the menu', '[aria-label="Open menu"]', 900); await page.screenshot({ path: `out/${w}-${theme}-menu.png` }); await list(); await heard('closing it', '[aria-label="Close menu"]', 900) }
    await page.evaluate(() => [...document.querySelectorAll('.foot-secret')][0]?.click()); await wait(900); await list(); await page.keyboard.press('Escape'); await wait(500)
    await page.evaluate(() => [...document.querySelectorAll('.foot-secret')][1]?.click()); await wait(1200); await list(); await page.keyboard.press('Escape'); await wait(500)
    // How long a press is held up by its sound
    const cost = await page.evaluate(() => { const t = []; const el = document.querySelector('.ft-name'); for (let i = 0; i < 40; i++) { const a = performance.now(); el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); t.push(performance.now() - a) } t.sort((a, b) => a - b); return `${t[20].toFixed(2)} ms usual, ${t[38].toFixed(2)} ms worst` })
    console.log('     a press takes', cost)
  } catch (e) { ok('walked', false, e.message.split('\n')[0]) }
  ok('no errors', !errs.length, [...new Set(errs)].join(' / '))
  await ctx.close()
}
await b.close()
const rows = [...all.values()]
const none = rows.filter((r) => r.sound === undefined)
ok('nothing that can be pressed is left without a sound', !none.length, none.map((r) => `${r.where}: ${r.what} (${r.cls})`).join(' ; '))
fs.writeFileSync('out/list.json', JSON.stringify(rows, null, 1))
console.log(rows.length, 'things to press')
const by = {}
for (const r of rows) ((by[r.where] ??= {})[r.sound] ??= []).push(r.what)
for (const [where, s] of Object.entries(by)) { console.log('##', where); for (const [k, v] of Object.entries(s)) console.log(`   ${k}: ${v.slice(0, 7).join(' | ')}${v.length > 7 ? ` and ${v.length - 7} more` : ''}`) }
console.log(bad ? `${bad} BAD` : 'ALL GOOD')
