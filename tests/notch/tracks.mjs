// Does every song's preview still load from Apple? Real Chrome, real network.
import { chromium } from 'playwright'
import fs from 'node:fs'
const src = fs.readFileSync('src/components/layout/visor-notch/tracks.ts', 'utf8')
const songs = [...src.matchAll(/^ {2}t\((?:'((?:[^'\\]|\\.)*)').*'(AudioPreview[^']+)'\),$/gm)].map((m) => [m[1], `https://audio-ssl.itunes.apple.com/itunes-assets/${m[2]}.plus.aac.p.m4a`])
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
await page.goto('http://localhost:4173/')
const res = await page.evaluate((songs) => Promise.all(songs.map(([t, u]) => new Promise((r) => {
  const a = new Audio(); a.preload = 'metadata'
  a.onloadedmetadata = () => r([t, 'ok', Math.round(a.duration)]); a.onerror = () => r([t, 'dead', a.error?.message]); setTimeout(() => r([t, 'timeout']), 20000)
  a.src = u
}))), songs)
fs.writeFileSync('out/tracks.txt', `${res.length} songs\n` + res.map((r) => r.join(' | ')).join('\n'))
await browser.close()
