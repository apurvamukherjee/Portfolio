// How many layers the browser keeps for the page, how big they are, and which ones it keeps repainting.
import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const b = await chromium.launch()
for (const [tag, base, calm] of [['before', 'http://localhost:4174/', ''], ['after full', 'http://localhost:4173/', '0'], ['after calm', 'http://localhost:4173/', '1']]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
  await ctx.addInitScript((calm) => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })
    localStorage.setItem('portfolio-theme', 'dark')
    sessionStorage.setItem('portfolio-intro-seen', '1')
    sessionStorage.setItem('board-rang', '1')
    if (calm) sessionStorage.setItem('board-calm', calm)
  }, calm)
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await page.goto(base, { waitUntil: 'load' })
  await page.waitForTimeout(4500)
  let layers = []
  const painted = {}
  cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) layers = e.layers })
  cdp.on('LayerTree.layerPainted', (e) => { (painted[e.layerId] ??= { n: 0, a: 0 }).n++; painted[e.layerId].a += e.clip.width * e.clip.height })
  await cdp.send('DOM.enable')
  await cdp.send('DOM.getDocument', { depth: 0 })
  await cdp.send('LayerTree.enable')
  await page.waitForTimeout(3000)
  const screen = 1440 * 900
  const real = layers.filter((l) => l.drawsContent)
  console.log(`\n== ${tag}: ${real.length} layers that draw, ${(real.reduce((n, l) => n + l.width * l.height, 0) / screen).toFixed(1)} screens in all`)
  for (const l of real.sort((x, y) => y.width * y.height - x.width * x.height).slice(0, 34)) {
    let what = '?'
    try {
      const { node } = await cdp.send('DOM.describeNode', { backendNodeId: l.backendNodeId })
      const c = node.attributes?.[node.attributes.indexOf('class') + 1]
      what = `${node.localName}.${(node.attributes?.includes('class') ? c : '').slice(0, 50)}`
    } catch {}
    let why = ''
    try { why = (await cdp.send('LayerTree.compositingReasons', { layerId: l.layerId })).compositingReasonIds.join(',') } catch {}
    console.log(`${(l.width * l.height / screen).toFixed(2)} ${l.width}x${l.height} paints ${painted[l.layerId]?.n ?? 0} ${what} [${why}]`)
  }
  console.log('repainting:', Object.entries(painted).filter(([, p]) => p.n > 5).length)
  await ctx.close()
}
await b.close()
