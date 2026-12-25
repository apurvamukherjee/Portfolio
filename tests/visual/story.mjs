// The rooms below the board: every floor is there and in order, what opens has opened, what can be
// pressed answers, and nothing keeps moving in a room nobody is looking at.
import { chromium, firefox, webkit } from 'playwright'

const NAME = process.env.BROWSER || 'chromium'
const BASE = process.env.BASE || 'http://localhost:4173/'
const browser = await { chromium, firefox, webkit }[NAME].launch()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const problems = []

const SCREENS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844, touch: true },
  { w: 1440, h: 900, reduced: true },
]

for (const { w, h, touch, reduced } of SCREENS) {
  const tag = `${NAME} ${w}x${h}${reduced ? ' reduced motion' : ''}`
  const check = (what, pass, extra = '') => {
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${tag}: ${what} ${extra}`)
    if (!pass) problems.push(`${tag}: ${what} ${extra}`)
  }
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    colorScheme: 'dark',
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    hasTouch: !!touch,
    ...(touch && NAME !== 'firefox' ? { isMobile: true } : {}),
  })
  await context.addInitScript(() => {
    sessionStorage.setItem('portfolio-intro-seen', '1')
    // Everything Web Audio is asked to play, counted. Whether the machine has a speaker doesn't matter.
    window.__played = 0
    for (const Source of [AudioBufferSourceNode, OscillatorNode]) {
      const start = Source.prototype.start
      Source.prototype.start = function (...a) {
        window.__played++
        return start.apply(this, a)
      }
    }
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => check(`no errors (${e.message})`, false))
  await page.goto(BASE, { waitUntil: 'load' })
  // The lights-on intro lies over everything until it is done.
  await page.waitForFunction(() => !document.querySelector('.lo-sheet'), null, { timeout: 20000 })
  await wait(1000)

  const goTo = async (selector, at = 0.35) => {
    await page.evaluate(
      ([s, at]) => {
        const y = document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * at
        scrollTo({ top: y, behavior: 'instant' })
      },
      [selector, at],
    )
    await wait(1100)
  }
  const press = (selector) => (touch ? page.locator(selector).first().tap() : page.locator(selector).first().click())
  const played = () => page.evaluate(() => window.__played)
  const silent = []
  /** A press that has to be heard as well. */
  const pressAloud = async (selector) => {
    const was = await played()
    await press(selector)
    if ((await played()) === was) silent.push(selector)
  }
  /** Waits for something to become true, because a slow runner's animations take as long as they take. */
  const until = (fn, arg) =>
    page
      .waitForFunction(fn, arg, { timeout: 8000, polling: 100 })
      .then(() => true)
      .catch(() => false)
  const hidden = (selector) =>
    until((s) => [...document.querySelectorAll(s)].every((e) => getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).display === 'none'), selector)

  const floors = await page.evaluate(() => [...document.querySelectorAll('.rm')].map((r) => `${r.id} ${r.querySelector('.sg-no').textContent}`))
  check('the floors run 5 to G', floors.join(', ') === 'projects 5, intro 4, about 3, skills 2, experience 1, leadership G', floors.join(', '))

  check('no sound before a press', (await played()) === 0)

  await goTo('.fo')
  check('the file on the table is open', await hidden('.fo-flap'))
  await goTo('.iv-mirror')
  await pressAloud('.iv-mirror')
  check('the mirror answers', (await page.locator('.iv-said').textContent()).length > 0)

  await goTo('.hr-shelf', 0.6)
  await pressAloud('.hr-thing[aria-pressed]')
  check('the visor lifts', (await page.locator('.hr-thing[aria-pressed="true"]').count()) === 1)

  for (let i = 1; i <= 4; i++) await goTo(`.dr:nth-of-type(${i + 1})`, 0.45)
  check('all four drawers are open', await hidden('.dr-lid'))
  check('with every tool in them', (await page.locator('.dr-slots li').count()) === 44)

  await goTo('.of-bay[data-now]', 0.2)
  await pressAloud('button.of-knob')
  check('knocking gets a note', (await page.locator('.of-slip').textContent()).length > 0)

  await goTo('.st-kerb', 0.4)
  await pressAloud('.st-light')
  check('the headlight goes out', await until(() => getComputedStyle(document.querySelector('.st-beam')).opacity === '0'))
  const before = await played()
  await press('.st-bike')
  check('the bike starts', (await page.locator('.st-ride[data-running]').count()) === 1)
  check('and is heard', await until((n) => window.__played > n, before))
  const smoking = () => [...document.querySelectorAll('.st-puff')].some((p) => +getComputedStyle(p).opacity > 0.05)
  check('and smokes', await until(smoking))
  if (!reduced) {
    // Three cels to a pop. A slow runner can miss drawing one, so they are counted as they are set off.
    await page.evaluate(() => {
      window.__pops = []
      const animate = Element.prototype.animate
      Element.prototype.animate = function (...a) {
        if (this.hasAttribute('data-cel')) window.__pops.push(performance.now())
        return animate.apply(this, a)
      }
    })
    check('it pops', await until(() => window.__pops.length >= 6))
  }
  await press('.st-bike')
  check('the bike stops', (await page.locator('.st-ride[data-running]').count()) === 0)
  await press('.st-bike')
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  check('and does not run where nobody sees it', await until(() => !document.querySelector('.st-ride[data-running]')))

  await goTo('.ct', 0.4)
  await pressAloud('.ct-drawer')
  check('every press is heard', silent.length === 0, silent.join(', '))
  await press('.site-toggle .snd-switch')
  const muted = await played()
  await press('.ct-drawer')
  check('and none of them once the site is muted', (await played()) === muted)

  if (!reduced) {
    const moving = await page.evaluate(() =>
      document
        .getAnimations()
        .filter(
          (a) =>
            a.playState === 'running' &&
            a.effect?.getComputedTiming().iterations === Infinity &&
            a.effect.target?.closest?.('.rm:not([data-on])') &&
            // A room the browser skips is not animated, whatever its clock says.
            (a.effect.target.checkVisibility?.({ contentVisibilityAuto: true }) ?? true),
        )
        .map((a) => a.effect.target.className?.baseVal ?? a.effect.target.className),
    )
    check('nothing moves in an empty room', moving.length === 0, moving.join(' '))
  }
  check('no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  await context.close()
}

await browser.close()
if (problems.length) {
  console.error(`\n${problems.length} problem(s)`)
  process.exit(1)
}
