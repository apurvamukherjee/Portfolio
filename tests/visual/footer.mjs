// Checks the footer in one browser: the name fills the width without being cut off or covered, ink
// follows the mouse, a finger and the arrow keys, nothing animates off screen, and reduced motion
// gets still letters. The ink is painted by WebGL; that it carries on without is checked too.
// Pictures go to visual-out/footer-<browser>/.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'

const ENGINES = { chromium, firefox, webkit }
const NAME = process.env.BROWSER || 'chromium'
const BASE = process.env.BASE || 'http://localhost:4173/'
const THEMES = process.env.THEME ? [process.env.THEME] : ['dark', 'light']
const OUT = `visual-out/footer-${NAME}`
fs.mkdirSync(OUT, { recursive: true })

const VIEWPORTS = [
  { id: '320', width: 320, height: 640, touch: true },
  { id: '390', width: 390, height: 844, touch: true, dense: 3 },
  { id: '430', width: 430, height: 932, touch: true },
  { id: 'land-844', width: 844, height: 390, touch: true },
  { id: '768', width: 768, height: 1024, touch: true },
  { id: '1024', width: 1024, height: 768 },
  { id: '1440', width: 1440, height: 900 },
  { id: '1920', width: 1920, height: 1080 },
]
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const lines = []
let failed = false
const browser = await ENGINES[NAME].launch(NAME === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true } } : {})

// Some browsers have no WebGL at all on a machine without a graphics chip.
const probe = await browser.newPage()
const HAS_WEBGL = await probe.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
await probe.close()
if (!HAS_WEBGL) console.log(`no WebGL in this ${NAME}, so only the soft painter gets checked`)

async function open({ vp, theme, reduced = false, webgl = true }) {
  const opts = {
    viewport: { width: vp.width, height: vp.height },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    colorScheme: theme,
    hasTouch: !!vp.touch,
    deviceScaleFactor: vp.dense ?? 1,
  }
  if (vp.touch && NAME !== 'firefox') opts.isMobile = true
  const ctx = await browser.newContext(opts)
  await ctx.addInitScript(([t, webgl]) => {
    localStorage.setItem('portfolio-theme', t)
    sessionStorage.setItem('portfolio-intro-seen', '1')
    window.__draws = 0
    const put = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (...a) {
      if (this.canvas.className === 'ft-name-ink') window.__draws++
      return put.apply(this, a)
    }
    // Runners have no graphics chip, and the site won't use WebGL without one unless told it's fine.
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, opts) {
      if (!kind.startsWith('webgl')) return get.call(this, kind, opts)
      if (!webgl) return null
      const gl = get.call(this, kind, { ...opts, failIfMajorPerformanceCaveat: false })
      if (!gl || !opts?.failIfMajorPerformanceCaveat) return gl
      const ask = gl.getParameter.bind(gl)
      gl.getParameter = (what) => (what === gl.RENDERER ? 'test runner' : ask(what))
      return (window.__inkGl = gl)
    }
    // A runner is slow enough at WebGL for the site to change painter midway, so note each one used.
    window.__painters = []
    new MutationObserver((list) => {
      for (const m of list) window.__painters.push(m.target.dataset.painter)
    }).observe(document, { subtree: true, attributeFilter: ['data-painter'] })
    // A drop lives for about a second, which a slow browser can miss, so count them as they are added.
    window.__drops = 0
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) if (n.className === 'ft-drop') window.__drops++
    }).observe(document, { childList: true, subtree: true })
  }, [theme, webgl])
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(BASE, { waitUntil: 'load', timeout: 45000 })
  await page.waitForSelector('.ft-name', { state: 'attached' })
  await wait(900)
  return { ctx, page, errors }
}

/** Scrolls to the very end, again until lazy content above has stopped growing the page. */
async function toEnd(page) {
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await wait(250)
  }
}

/** Where the letters start and stop in the canvas, and how much of them is ink rather than letter. */
const readName = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('canvas.ft-name-ink')
    const { width: w, height: h } = c
    const d = c.getContext('2d').getImageData(0, 0, w, h).data
    const k = c.clientWidth / w
    let left = w, right = 0, top = h, bottom = 0, solid = 0, ink = 0
    const thirds = [0, 0, 0]
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const p = (y * w + x) * 4
        if (d[p + 3] < 128) continue
        solid++
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
        // The dry letter is a dark red: anything with real green or blue, or a bright red, is ink.
        if (d[p + 1] > 45 || d[p + 2] > 60 || d[p] > 190) {
          ink++
          thirds[Math.min(2, Math.floor((x / w) * 3))]++
        }
      }
    }
    return { left: Math.round(left * k), right: Math.round((w - right) * k), top: Math.round(top * k), bottom: Math.round((h - bottom) * k), ink: Math.round((ink / solid) * 100), thirds }
  })

/** Names what sticks out of the page on the right. */
const widest = () => {
  const out = []
  for (const el of document.querySelectorAll('body *')) {
    const b = el.getBoundingClientRect()
    if (!b.width || b.right <= window.innerWidth + 1) continue
    let p = el.parentElement
    while (p && p !== document.body && getComputedStyle(p).overflowX === 'visible') p = p.parentElement
    if (p === document.body) out.push(`${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).slice(0, 50)} right=${Math.round(b.right)}`)
  }
  return out.slice(0, 6).join(' | ')
}

const paintersOf = (page) => page.evaluate(() => window.__painters)
const nameBox = (page) => page.locator('.ft-name').boundingBox()
const shot = (page, file) => page.screenshot({ path: `${OUT}/${file}.jpg`, type: 'jpeg', quality: 84 })
/** The canvas pixels are read as soon as possible; the screenshot follows. */
async function sweep(page, box, touch) {
  const at = (p) => [box.x + box.width * p, box.y + box.height * (0.58 + 0.26 * Math.sin(p * 9))]
  if (!touch) {
    await page.mouse.move(...at(0.01))
    for (let i = 1; i <= 34; i++) {
      await page.mouse.move(...at(0.01 + (i / 34) * 0.97))
      await wait(22)
    }
    return
  }
  // A finger dragged sideways, as the pointer events a phone sends.
  await page.evaluate(async ([box]) => {
    const el = document.querySelector('.ft-name')
    const send = (type, p) =>
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 5, isPrimary: true, clientX: box.x + box.width * p, clientY: box.y + box.height * (0.58 + 0.26 * Math.sin(p * 9)) }))
    send('pointerdown', 0.02)
    for (let i = 1; i <= 34; i++) {
      send('pointermove', 0.02 + (i / 34) * 0.96)
      await new Promise((r) => setTimeout(r, 22))
    }
    send('pointerup', 0.98)
  }, [box])
}

for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    const tag = `${theme}-${vp.id}`
    const bad = []
    let note = ''
    const { ctx, page, errors } = await open({ vp, theme })
    try {
      const before = await page.evaluate(() => window.__draws)
      await page.evaluate(() => document.getElementById('contact').scrollIntoView({ block: 'start', behavior: 'instant' }))
      await wait(2300)
      await shot(page, `${tag}-1-top`)
      // Where the page hands over to the footer, in the middle of the screen.
      await page.evaluate(() => window.scrollBy({ top: -window.innerHeight * 0.5, behavior: 'instant' }))
      await wait(900)
      await shot(page, `${tag}-0-join`)
      await toEnd(page)
      await wait(700)
      await shot(page, `${tag}-2-arrival`)
      await wait(6500)
      const rest = await readName(page)
      await shot(page, `${tag}-3-rest`)
      const box = await nameBox(page)
      const edge = Math.max(7, vp.width * 0.011)
      if (Math.abs(rest.left - edge) > 3 || Math.abs(rest.right - edge) > 3) bad.push(`letters stop ${rest.left}/${rest.right} px from the edges, want ${Math.round(edge)}`)
      if (rest.bottom < 3 || rest.top < 0) bad.push('letters cut off')
      if (Math.abs(box.y + box.height - vp.height) > 2) bad.push(`name ends ${Math.round(vp.height - box.y - box.height)} px from the bottom of the page`)
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      if (over > 1) bad.push(`page scrolls sideways by ${over} px: ${await page.evaluate(widest)}`)
      const covered = await page.evaluate((b) => {
        const out = []
        for (const fx of [0.02, 0.06, 0.5, 0.94, 0.98]) for (const fy of [0.35, 0.7, 0.96]) {
          const el = document.elementFromPoint(b.x + b.width * fx, b.y + b.height * fy)
          if (!el?.closest('.ft-name')) out.push(`${el?.tagName}.${String(el?.className?.baseVal ?? el?.className).slice(0, 40)}`)
        }
        return [...new Set(out)]
      }, box)
      if (covered.length) bad.push(`covered by ${covered.join(', ')}`)

      await sweep(page, box, vp.touch)
      const stirred = await readName(page)
      await shot(page, `${tag}-4-stirred`)
      if (stirred.ink < 25) bad.push(`only ${stirred.ink}% inked after a sweep`)
      await wait(700)
      const closed = await page.locator('.ft-stamp[data-closed]').count()
      if (!closed) bad.push('case not closed after all six letters')
      await shot(page, `${tag}-5-closed`)
      const painters = await paintersOf(page)
      if (painters[0] !== (HAS_WEBGL ? 'sharp' : 'soft')) bad.push('WebGL never painted')
      note = `ink ${rest.ink}% at rest, ${stirred.ink}% stirred, ${painters.join(' then ')}`

      // Off screen: no more painting.
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await wait(700)
      const a = await page.evaluate(() => window.__draws)
      await wait(900)
      const b = await page.evaluate(() => window.__draws)
      if (b !== a) bad.push(`still painting off screen (${b - a})`)
      if (a === before) bad.push('never painted')
    } catch (e) {
      bad.push(`error: ${e.message.split('\n')[0]}`)
    }
    if (errors.length) bad.push(`page errors: ${[...new Set(errors)].join(' / ')}`)
    if (bad.length) failed = true
    lines.push(`${bad.length ? 'FAIL' : 'ok  '} ${NAME} ${tag}: ${note}${bad.length ? ' | ' + bad.join('; ') : ''}`)
    console.log(lines.at(-1))
    await ctx.close()
  }
}

// Keyboard, the prints' drips, and reduced motion.
if (THEMES.includes('dark')) {
  const vp = VIEWPORTS[6]
  const bad = []
  const { ctx, page } = await open({ vp, theme: 'dark' })
  await toEnd(page)
  await wait(6500)
  await page.locator('.ft-name').focus()
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowRight')
    await wait(330)
  }
  await page.keyboard.press('Enter')
  await wait(120)
  const keys = await readName(page)
  await shot(page, 'keyboard')
  if (keys.ink < 25 || keys.thirds.some((t) => !t)) bad.push(`arrow keys inked ${keys.ink}% (${keys.thirds})`)
  await page.evaluate(() => document.querySelector('.ft-lines').scrollIntoView({ block: 'center', behavior: 'instant' }))
  await wait(1200)
  const dropsBefore = await page.evaluate(() => window.__drops)
  const print = await page.locator('.ft-print').nth(2).boundingBox()
  await page.mouse.move(print.x + 20, print.y + 40)
  await page.mouse.move(print.x + 60, print.y + 60, { steps: 6 })
  await wait(400)
  const falling = (await page.evaluate(() => window.__drops)) - dropsBefore
  await shot(page, 'drip')
  if (!falling) bad.push('no drop falls from a hovered print')
  lines.push(`${bad.length ? 'FAIL' : 'ok  '} ${NAME} keyboard and drips: arrow keys inked ${keys.ink}%${bad.length ? ' | ' + bad.join('; ') : ''}`)
  console.log(lines.at(-1))
  if (bad.length) failed = true
  await ctx.close()
}
// A swipe quicker than one drawn frame, right across the name and off its edge.
if (THEMES.includes('dark')) {
  const bad = []
  const { ctx, page } = await open({ vp: VIEWPORTS[1], theme: 'dark' })
  await toEnd(page)
  await wait(2500)
  await page.evaluate((box) => {
    const el = document.querySelector('.ft-name')
    const send = (type, p) =>
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 5, isPrimary: true, clientX: box.x + box.width * p, clientY: box.y + box.height * 0.6 }))
    send('pointerdown', 0.02)
    for (const p of [0.3, 0.6, 0.85, 0.999]) send('pointermove', p)
    send('pointerup', 0.999)
  }, await nameBox(page))
  await wait(700)
  if (!(await page.locator('.ft-stamp[data-closed]').count())) bad.push('case not closed after all six letters')
  lines.push(`${bad.length ? 'FAIL' : 'ok  '} ${NAME} quick swipe${bad.length ? ' | ' + bad.join('; ') : ''}`)
  console.log(lines.at(-1))
  if (bad.length) failed = true
  await ctx.close()
}
// Without WebGL, and with WebGL taken away halfway, the ink still flows.
for (const webgl of THEMES.includes('dark') ? [false, true].slice(0, HAS_WEBGL ? 2 : 1) : []) {
  const bad = []
  const { ctx, page, errors } = await open({ vp: VIEWPORTS[0], theme: 'dark', webgl })
  await toEnd(page)
  await wait(1500)
  if (webgl) {
    await page.evaluate(() => window.__inkGl?.getExtension('WEBGL_lose_context')?.loseContext())
    await wait(300)
  }
  await sweep(page, await nameBox(page), true)
  const { ink } = await readName(page)
  const what = webgl ? 'webgl-lost' : 'webgl-none'
  await shot(page, what)
  if (ink < 25) bad.push(`only ${ink}% inked`)
  const painters = await paintersOf(page)
  if (painters[0] !== (webgl ? 'sharp' : 'soft') || painters.at(-1) !== 'soft') bad.push(`painted by ${painters.join(' then ')}`)
  if (errors.length) bad.push(`page errors: ${errors.join(' / ')}`)
  lines.push(`${bad.length ? 'FAIL' : 'ok  '} ${NAME} ${what}: ink ${ink}%${bad.length ? ' | ' + bad.join('; ') : ''}`)
  console.log(lines.at(-1))
  if (bad.length) failed = true
  await ctx.close()
}
for (const theme of THEMES) {
  const bad = []
  const { ctx, page } = await open({ vp: VIEWPORTS[6], theme, reduced: true })
  await toEnd(page)
  const box = await nameBox(page)
  await shot(page, `${theme}-reduced-1-rest`)
  for (const p of [0.08, 0.25, 0.42, 0.55, 0.74, 0.9]) {
    await page.mouse.move(box.x + box.width * p, box.y + box.height * 0.3)
    await wait(80)
  }
  await wait(500)
  await shot(page, `${theme}-reduced-2-inked`)
  if (await page.evaluate(() => window.__draws)) bad.push('canvas painting under reduced motion')
  if (!(await page.locator('.ft-stamp[data-closed]').count())) bad.push('letters did not take ink')
  lines.push(`${bad.length ? 'FAIL' : 'ok  '} ${NAME} ${theme} reduced motion${bad.length ? ' | ' + bad.join('; ') : ''}`)
  console.log(lines.at(-1))
  if (bad.length) failed = true
  await ctx.close()
}

await browser.close()
fs.writeFileSync(`${OUT}/summary.txt`, lines.join('\n') + '\n')
process.exit(failed ? 1 : 0)
