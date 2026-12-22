/** Run with `npx tsx src/components/sections/bookshelf/timeline.selfcheck.ts` (same convention as localCache.selfcheck.ts). */
import assert from 'node:assert/strict'
import { bookTracks, coverAngle, ink, INK_MS, leftLands, OPEN_MS, rightClears, type BookGeometry, type Ink } from './timeline'

const shelf = { kind: 'shelf', x: -450, y: -30, scaleX: 0.27, scaleY: 0.33, scaleZ: 1.2, tilt: 0 } as const
const card = { kind: 'card', x: -320, y: -80, scaleX: 0.15, scaleY: 0.1, scaleZ: 0.08, tilt: 8 } as const
const wide: BookGeometry = { pageW: 540, pageH: 660, viewportW: 1440, wide: true, leaves: 4, strips: 4, start: shelf }
const cases: BookGeometry[] = [
  wide,
  { ...wide, start: card },
  { ...wide, leaves: 2, strips: 2 },
  { ...wide, pageW: 390, pageH: 844, viewportW: 390, wide: false, leaves: 3 },
]
const turn = (transform = '') => Number(/rotateY\((-?[\d.]+)deg\)/.exec(transform)?.[1])

for (const g of cases) {
  const tracks = new Map(bookTracks(g).map((t) => [t.part, t]))

  for (const t of tracks.values()) {
    assert.ok(t.from >= 0 && t.from < t.to && t.to <= OPEN_MS, `${t.part} has to fit inside the opening`)
    // Closing plays the same poses backwards, so both ends have to hold still outside their window.
    for (const pose of [t.at(t.from), t.at(t.to)]) assert.ok(!JSON.stringify(pose).includes('null'), `${t.part} has a broken pose`)
  }

  // The resting CSS takes over at the end, so nothing may be left turned, moved or scaled.
  assert.equal(
    tracks.get('book')!.at(OPEN_MS).transform,
    'translate3d(0px, 0px, 0px) rotateZ(0deg) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
  )
  assert.equal(tracks.get('shadow')!.at(OPEN_MS).transform, 'translate3d(0px, 0px, 0px) scale(1, 1)')
  assert.equal(tracks.get('left')!.at(OPEN_MS).opacity, 1)
  assert.equal(coverAngle(OPEN_MS), -180)

  for (let t = 0; t <= OPEN_MS; t += 5) {
    const roots = Array.from({ length: g.leaves }, (_, i) => turn(tracks.get(`leaf-${i}-0`)!.at(t).transform))
    let before = coverAngle(t)
    roots.forEach((root, i) => {
      let angle = root
      for (let k = 1; k < g.strips; k++) angle += turn(tracks.get(`leaf-${i}-${k}`)!.at(t).transform)
      assert.ok(Math.min(root, angle) >= -180.01 && Math.max(root, angle) <= 0.01, `leaf ${i} goes through the desk at ${t} ms`)
      assert.ok(before <= root + 6, `leaf ${i} overtakes what is in front of it at ${t} ms`)
      before = root
    })
  }
  assert.ok(rightClears(g) < leftLands(g) && leftLands(g) < OPEN_MS)
}

const rest: Record<Ink, RegExp> = {
  rise: /translate3d\(0px, 0px, 0px\)$/,
  stamp: /^rotate\(-2\.5deg\) scale\(1\)$/,
  photo: /^translate3d\(0px, 0px, 0px\) rotate\(-0\.7deg\) scale\(1\)$/,
  tape: /scale\(1, 1\)$/,
  print: /^inset\(-15% -5% -25% -5%\)$/,
}
for (const kind of Object.keys(INK_MS) as Ink[]) {
  const pose = ink(kind, 1)
  assert.match(pose.transform ?? pose.clipPath ?? '', rest[kind], `${kind} has to end where its CSS puts it`)
}

console.log('timeline.selfcheck ok')
