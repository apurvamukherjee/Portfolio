// Renders every small sound three times, one after the other, and writes them to one recording with its times.
import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const b = await chromium.launch()
const page = await b.newPage()
await page.goto('http://localhost:4173/')
const r = await page.evaluate(async (code) => {
  let now = 0
  const Off = window.OfflineAudioContext
  let made
  window.AudioContext = class extends Off { constructor() { super(1, 48000 * 160, 48000); made = this } get currentTime() { return now } get state() { return 'running' } resume() { return Promise.resolve() } }
  ;(0, eval)(code)
  const at = []
  now = 0.2
  for (const name of window.__names) for (let i = 0; i < 3; i++) { window.__play(name); at.push([name, +now.toFixed(3), window.__long[name]]); now += Math.max(0.55, window.__long[name] + 0.25) }
  const buf = await made.startRendering()
  const d = buf.getChannelData(0).subarray(0, Math.round((now + 0.5) * 48000))
  const pcm = new Int16Array(d.length); for (let i = 0; i < d.length; i++) pcm[i] = Math.max(-1, Math.min(1, d[i])) * 32767
  let s = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768))
  return { at, pcm: btoa(s) }
}, fs.readFileSync(new URL('./foley.js', import.meta.url), 'utf8'))
await b.close()
fs.writeFileSync('out/sounds.pcm', Buffer.from(r.pcm, 'base64'))
fs.writeFileSync('out/at.json', JSON.stringify(r.at))
console.log(r.at.length, 'sounds')
