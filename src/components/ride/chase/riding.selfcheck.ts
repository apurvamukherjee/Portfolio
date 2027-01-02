/** Run with `npx tsx src/components/ride/chase/riding.selfcheck.ts` (same convention as ride.selfcheck.ts). */
import assert from 'node:assert/strict'
import { LIMIT_RPM, startRiding, TOP, TOP_KMH, type Hands, type RideEvent } from './riding'
import { CROSSING, PHOTO, PLACES, STOP_LINE } from './trip'
import { bendAt, headingAt, place } from './way'

const HALF = { taxi: [2.15, 0.82], auto: [1.35, 0.68], bus: [4.6, 1.22], tram: [8.6, 1.05] } as const

/** Rides from the front door to the camera, with these hands, and never lets anything be wrong on the way. */
function go(name: string, hands: (t: number) => Partial<Hands>, dt = 1 / 60) {
  const ride = startRiding()
  const r = ride.state
  const heard: RideEvent[] = []
  let fastest = 0, hardest = 0, spun = 0, locked = 0, top = Infinity
  while (!r.photographed) {
    assert.ok(r.time < 400, `${name}: he never gets there (${Math.round(r.s)} m)`)
    const before = r.s
    heard.push(...ride.step(dt, { throttle: false, brake: false, lock: false, steer: 0, ...hands(r.time) }))
    assert.ok(r.s >= before && r.v <= TOP + 1e-9 && r.rpm <= LIMIT_RPM * 1.01, `${name}: not a bike any more at ${r.s}`)
    assert.ok(Math.abs(r.side) < 4.8 && Math.abs(r.lean) < 0.95, `${name}: off the road at ${r.s}`)
    fastest = Math.max(fastest, r.v)
    if (r.v > TOP - 0.01) top = Math.min(top, r.time)
    hardest = Math.min(hardest, r.pull)
    spun = Math.max(spun, r.slip)
    locked = Math.min(locked, r.slip)
    for (const o of r.traffic) {
      if (o.v < 0) continue
      const [long, half] = HALF[o.kind]
      if (o.kind === 'tram') {
        if (Math.abs(r.s + 1.7 - CROSSING) < 1.1) assert.ok(Math.abs(o.side - r.side) > long, `${name}: rides into the tram`)
        continue
      }
      const beside = Math.abs(o.side - r.side) > half + 0.36 || o.s - long > r.s + 1.66 || o.s + long < r.s - 0.3
      assert.ok(beside, `${name}: rides into the ${o.kind} at ${Math.round(r.s)} m, ${(o.side - r.side).toFixed(2)} beside, ${(o.s - r.s).toFixed(1)} ahead`)
    }
  }
  return { seconds: r.time, heard, kmh: fastest * 3.6, hardest, spun, locked, top }
}

const held = go('throttle held', () => ({ throttle: true }))
console.log(held.seconds.toFixed(1), 's, top', held.kmh.toFixed(1), 'km/h after', held.top.toFixed(1), 's')
assert.equal(Math.round(held.kmh), TOP_KMH)
assert.ok(held.seconds > 55 && held.seconds < 80, `about a minute, not ${held.seconds} s`)
assert.ok(held.spun > 0.7 && held.locked < -0.7 && held.hardest < -9, 'he leaves with a spinning wheel and brakes for the tram with a locked one')
assert.equal(held.heard.filter((e) => e === 'stopped').length, 1, 'only the tram stops him')
assert.ok(held.heard.indexOf('bell') < held.heard.indexOf('stopped'), 'the tram rings first')

go('left all the way', () => ({ throttle: true, steer: -1 }))
go('right all the way', () => ({ throttle: true, steer: 1 }))
go('all over the road', (t) => ({ throttle: true, steer: Math.sign(Math.sin(t * 2.7)) }))
go('stop and go', (t) => ({ throttle: t % 9 < 5, brake: t % 9 > 7, steer: Math.sin(t) }))
go('sliding', (t) => ({ throttle: t % 5 < 4, lock: t % 5 > 4, steer: Math.sin(t * 1.3) }))
go('a slow machine', () => ({ throttle: true, steer: 0 }), 1 / 20)

// The tram: he is behind the line when he stands.
const ride = startRiding()
while (!(ride.state.standing && ride.state.s > 1000)) ride.step(1 / 60, { throttle: true, brake: false, lock: false, steer: 0 })
assert.ok(ride.state.s + 1.7 < STOP_LINE + 0.3 && ride.state.s + 1.7 > STOP_LINE - 4, `stands at the line, not at ${ride.state.s}`)

// The road itself: no kink, and every stop of the still version is inside its own chapter.
for (let s = 0; s < 2900; s += 5) {
  const [a, b] = [place(s, 0, 0, [0, 0, 0]), place(s + 5, 0, 0, [0, 0, 0])]
  assert.ok(Math.abs(Math.hypot(b[0] - a[0], b[2] - a[2]) - 5) < 0.01 && Math.abs(headingAt(s + 5) - headingAt(s)) < 0.03)
  assert.ok((TOP * TOP * Math.abs(bendAt(s))) / 9.81 < 1.25, 'every bend can be ridden flat out')
}
PLACES.forEach((c, i) => assert.ok(c.view >= c.from && c.view < (PLACES[i + 1]?.from ?? PHOTO), `${c.id} is looked at from somewhere else`))
console.log('riding: ok')
