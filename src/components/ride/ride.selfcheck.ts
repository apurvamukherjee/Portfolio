/** Run with `npx tsx src/components/ride/ride.selfcheck.ts` (same convention as timeline.selfcheck.ts). */
import assert from 'node:assert/strict'
import { LENGTH, LIMIT_RPM, startRide, TOP_SPEED, type Hands, type RideEvent } from './ride'
import { CHAPTERS, MEETINGS, PHOTO_AT, RAILS } from './route'

const ends = { tram: RAILS[1] - 200 }

/** Rides from the front door to the camera, with these hands, and never lets anything be wrong on the way. */
function go(name: string, hands: (t: number) => Partial<Hands>, steer: (t: number) => -1 | 0 | 1 = () => 0, dt = 1 / 60) {
  const ride = startRide({ meetings: MEETINGS, photoAt: PHOTO_AT, ends })
  const s = ride.state
  const heard: RideEvent[] = []
  while (!s.photographed) {
    assert.ok(s.time < 300, `${name}: he never gets there`)
    const way = steer(s.time)
    if (way) ride.steer(way)
    const before = s.x
    heard.push(...ride.step(dt, { throttle: false, brake: false, ...hands(s.time) }))
    assert.ok(s.x >= before && s.v <= TOP_SPEED && s.rpm <= LIMIT_RPM * 1.02, `${name}: not a bike any more at ${s.x}`)
    for (const o of s.traffic) {
      const beside = Math.abs(o.lane - s.lane) > 0.25 || o.x > s.x + 335 || o.x + LENGTH[o.kind] < s.x - 40
      assert.ok(beside, `${name}: rides into the ${o.kind} at ${Math.round(s.x)}`)
    }
  }
  return { seconds: s.time, heard }
}

const held = go('throttle held', () => ({ throttle: true }))
assert.ok(held.seconds > 50 && held.seconds < 62, `about a minute, not ${held.seconds} s`)
assert.deepEqual([held.heard[0], held.heard.at(-1)], ['away', 'photo'])
const shifts = held.heard.filter((e) => e === 'shift').length
assert.ok(shifts > 8 && shifts < 30, `five gears, and one more for everybody he goes round, not ${shifts}`)

const tapped = go('taps', (t) => ({ throttle: t % 3 < 2 }))
assert.ok(tapped.heard.includes('shut'), 'a shut throttle bangs')
go('stop and go', (t) => ({ throttle: t % 9 < 5, brake: t % 9 > 7 }))
go('all over the road', () => ({ throttle: true }), (t) => (Math.floor(t * 60) % 50 ? 0 : Math.floor(t) % 2 ? 1 : -1))
go('a slow machine', () => ({ throttle: true }), undefined, 1 / 20)

// Let go and he stops, with a foot down.
const ride = startRide({ meetings: MEETINGS, photoAt: PHOTO_AT, ends })
for (let i = 0; i < 120; i++) ride.step(1 / 60, { throttle: true, brake: false })
for (let i = 0; i < 400; i++) ride.step(1 / 60, { throttle: false, brake: false })
assert.ok(ride.state.v === 0 && ride.state.standing)

// Every stop of the still version is inside its own chapter.
CHAPTERS.forEach((c, i) => assert.ok(c.view >= c.from && c.view < (CHAPTERS[i + 1]?.from ?? Infinity), `${c.id} is looked at from somewhere else`))

console.log('ride: ok')
