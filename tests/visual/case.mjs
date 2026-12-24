// Solves the case on the evidence board with the keyboard alone, from the purple torch to the last
// picture and back, then makes sure every photo still opens its book. Run against `vite preview`.
import { chromium, firefox, webkit } from 'playwright'
import { mkdirSync } from 'node:fs'

const NAME = process.env.BROWSER || 'chromium'
const BASE = process.env.BASE || 'http://localhost:4173/'
const OUT = `visual-out/${NAME}`
mkdirSync(OUT, { recursive: true })

const browser = await { chromium, firefox, webkit }[NAME].launch()
const failed = []
const check = (ok, what) => {
  console.log(ok ? 'ok  ' : 'FAIL', what)
  if (!ok) failed.push(what)
}

const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark' })
await ctx.addInitScript(() => {
  sessionStorage.setItem('portfolio-intro-seen', '1')
  sessionStorage.setItem('board-rang', '1')
})
const page = await ctx.newPage()
page.on('pageerror', (e) => check(false, `page error: ${e.message}`))
await page.goto(BASE, { waitUntil: 'load' })
await page.waitForTimeout(3500)

const room = await page.locator('.hb-scroller').evaluate((el) => el.scrollWidth - el.clientWidth)
check(room <= 1, `on a wide screen the room does not scroll sideways (${room} px over)`)

// The purple torch.
await page.getByRole('button', { name: /purple torch/ }).focus()
await page.keyboard.press('Enter')
await page.locator('.hb-ink').waitFor()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/case-torch.jpg`, type: 'jpeg', quality: 80 })
await page.keyboard.press('Enter')
check((await page.locator('.hb-ink').count()) === 0, 'the torch goes back on its hook')

// The box: turn each wheel until its lamp lights.
await page.locator('[data-box]').focus()
await page.keyboard.press('Enter')
const wheels = page.getByRole('spinbutton')
for (let i = 0; i < 4; i++) {
  await wheels.nth(i).focus()
  for (let n = 0; n < 10 && !(await wheels.nth(i).getAttribute('aria-valuetext'))?.includes('lit'); n++) await page.keyboard.press('ArrowUp')
}
await page.locator('.hb-verdict').waitFor({ timeout: 20_000 })
check((await page.evaluate(() => document.activeElement?.className)) === 'hb-verdict-go', 'focus lands on what to do next')
await page.screenshot({ path: `${OUT}/case-closed.jpg`, type: 'jpeg', quality: 80 })
await page.keyboard.press('Escape')
await page.locator('.hb-reveal').waitFor({ state: 'detached', timeout: 20_000 })
await page.waitForTimeout(1200)
check((await page.evaluate(() => document.activeElement?.hasAttribute('data-box'))) === true, 'focus comes back to the box')

// All of it is back up, and still opens.
const photos = page.locator('[data-photo]')
const count = await photos.count()
check(count === 24, `${count} photos on the board`)
const hidden = await photos.evaluateAll((all) => all.filter((p) => getComputedStyle(p).visibility !== 'visible' || +getComputedStyle(p).opacity < 0.4).map((p) => p.getAttribute('aria-label')))
check(hidden.length === 0, `every photo is back where it hung ${hidden}`)
for (const at of [0, 11, 23]) {
  const name = await photos.nth(at).getAttribute('aria-label')
  await photos.nth(at).focus()
  await page.keyboard.press('Enter')
  const book = page.getByRole('dialog')
  await book.first().waitFor({ timeout: 10_000 }).catch(() => {})
  check((await book.count()) > 0, `${name}: its book opens`)
  await page.waitForTimeout(2200)
  await page.keyboard.press('Escape')
  await book.first().waitFor({ state: 'detached', timeout: 10_000 }).catch(() => check(false, `${name}: its book closes`))
}

await browser.close()
if (failed.length) {
  console.log(`\n${failed.length} failed`)
  process.exit(1)
}
