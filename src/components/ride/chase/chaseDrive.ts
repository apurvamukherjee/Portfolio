import { WebGLRenderer } from 'three'
import { play } from '../../../lib/foley'
import { lerpAir } from '../art/sky'
import type { Caught, Drive, Options } from '../drive'
import { BRIDGE_AT, BRIDGE_LONG, CHAPTERS, PHOTO_AT } from '../route'
import { pickGrade, startPacer } from './grade'
import type { Pose } from './machine'
import { startRiding, TOP, type Hands, type Riding } from './riding'
import { world } from './shade'
import { loadSolids } from './solids'
import { startRideSound } from './sound'
import { buildStage, type Shot } from './stage'
import { PHOTO, placeAt, PLACES } from './trip'
import { startView } from './view'

/**
 * The ride from behind him, running. This is the only place where the riding, the camera, the picture and the
 * sound meet.
 */

/** No frame counts for more than this, so a stutter is a pause and not a jump. */
const LONGEST_S = 0.05
const STEP_S = 1 / 90
/** Longer than this for one small picture, and the flat ride is the better one. */
const TOO_SLOW_MS = 62
/** How bright his lamp is. */
const LAMP = 520
const DUSK = { top: '#5b6a96', mid: '#c98a86', low: '#ffc27a', haze: '#c98a72' }
/** How far he gets before it is dark, when he leaves while it is still light. */
const DARK_BY = 430
const LIGHTNING_AT = [1130, 1985, 2300]
/** How long after the photo he can still be heard. */
const GONE_S = 5
const SHOT = { w: 1080, h: 840 }

/** How far along the red string on the map he is: it was pinned for the way as the flat ride measures it. */
const LONG = BRIDGE_AT + BRIDGE_LONG * 0.9
const PINS = [...PLACES.map((p, i) => [p.from, CHAPTERS[i].from / LONG]), [PHOTO, PHOTO_AT / LONG], [PHOTO + 300, 1]]
function shareAt(s: number) {
  let i = PINS.length - 2
  while (i > 0 && s < PINS[i][0]) i--
  const [[a, p], [b, q]] = [PINS[i], PINS[i + 1]]
  return Math.min(1, p + ((q - p) * (s - a)) / (b - a))
}

const poseOf = (r: Readonly<Riding>): Pose => ({ s: r.s, side: r.side, yaw: r.yaw, lean: r.lean, pitch: r.pitch, steer: r.bars, rear: r.rear, front: r.front, tuck: r.tuck, hang: r.hang, foot: r.foot, brake: r.brake, lift: 0, time: r.time, speed: r.v })

export { fetchSolids as prepare } from './solids'

/** `whatever` rides however slow it is. */
export async function rideBehind({ road, dusk, still, onProgress, onFrame, onChapter, onWaiting, onCaught }: Options, { onLost, whatever }: { onLost: () => void; whatever: boolean }): Promise<Drive> {
  onProgress(0.08)
  const solids = await loadSolids()
  onProgress(0.3)
  const canvas = road.appendChild(document.createElement('canvas'))
  const grade = pickGrade()
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: false })
  } catch (why) {
    canvas.remove()
    throw why
  }
  const breathe = () => new Promise<void>((next) => requestAnimationFrame(() => setTimeout(next)))
  await breathe()
  const stage = buildStage(renderer, solids, grade)
  let over = false
  const drop = () => {
    over = true
    stage.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
  const lost = (e: Event) => {
    e.preventDefault()
    if (!over) onLost()
  }
  canvas.addEventListener('webglcontextlost', lost)
  onProgress(0.5)
  await breathe()

  let ride = startRiding()
  let view = startView()
  let sound: ReturnType<typeof startRideSound> = null
  let heard = false
  const hands: Hands = { throttle: false, brake: false, lock: false, steer: 0 }
  let cruising = false

  // ── The picture ──
  let size = { w: 1, h: 1 }
  const measure = () => {
    const box = road.getBoundingClientRect()
    const sharp = Math.min(devicePixelRatio || 1, 2)
    const [w, h] = [Math.max(2, box.width * sharp), Math.max(2, box.height * sharp)]
    const k = Math.min(1, Math.sqrt(grade.pixels / (w * h)))
    size = { w: w * k, h: h * k }
  }
  const fit = (share: number) => stage.setSize(Math.round(size.w * share), Math.round(size.h * share))
  let storm = 0
  let sky = ''
  const weather = (s: number) => {
    const i = placeAt(s)
    const next = PLACES[i + 1]
    const turn = next ? Math.max(0, 1 - (next.from - s) / 90) : 0
    const day = dusk ? Math.max(0, 1 - s / DARK_BY) : 0
    const now = `${i} ${turn.toFixed(2)} ${day.toFixed(2)} ${storm.toFixed(2)}`
    if (now === sky) return
    sky = now
    let air = turn ? lerpAir(PLACES[i].air, next.air, turn) : PLACES[i].air
    if (day) air = lerpAir(air, DUSK, day)
    stage.setAir(air, storm)
  }
  const lights = (r: Readonly<Riding>) => {
    world.uHead.value = r.lights ? LAMP : 0
    world.uTail.value = (r.lights ? 0.1 : 0) + r.brake * 1.5
  }
  const draw = (r: Readonly<Riding>, shot: Shot) => {
    weather(r.s)
    lights(r)
    stage.draw(poseOf(r), shot, r.time, r.traffic)
  }

  measure()
  fit(1)
  stage.setAir(PLACES[1].air)
  stage.bakeWalls()
  onProgress(0.62)
  await breathe()
  // Everything once, so that nothing is made ready in the middle of the ride; then a few against the clock.
  const done = new Uint8Array(4)
  const gl = renderer.getContext()
  const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, done)
  await stage.ready()
  for (const [i, at] of [6, 230, 706, 1222, 1790, 2452].entries()) {
    ride.put(at, 30)
    if (i === 1) stage.air.step({ ...ride.state, slip: 1 }, 0.1, [0, 1, 0])
    draw(ride.state, view.settle(ride.state, size.w / size.h))
    wait()
    onProgress(0.66 + i * 0.05)
    await breathe()
    if (over) throw new Error('left')
  }
  let took = Infinity
  fit(0.7)
  for (let i = 0; i < 4; i++) {
    const began = performance.now()
    draw(ride.state, view.settle(ride.state, size.w / size.h))
    wait()
    took = Math.min(took, performance.now() - began)
  }
  if (took > TOO_SLOW_MS && !whatever) {
    canvas.removeEventListener('webglcontextlost', lost)
    drop()
    throw new Error(`one picture takes ${Math.round(took)} ms`)
  }
  const pacer = startPacer(whatever ? 1 : Math.min(1, Math.max(0.5, 0.7 * Math.sqrt(12 / took))), fit)
  fit(still ? 1 : pacer.share)
  stage.air.clear()
  ride = startRiding()

  // ── The ride ──
  let frame = 0
  let last = performance.now()
  let chapter = 0
  let waiting = true
  let fastest = 0
  let gone = 0
  let struck = 0
  const timers = new Set<number>()
  const after = (ms: number, what: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      what()
    }, ms)
    timers.add(id)
  }

  const caught = () => {
    play('camera')
    const r = ride.state
    stage.setSize(SHOT.w, SHOT.h)
    const clean = { ...r, slip: 0, brake: 0 }
    weather(r.s)
    lights(clean)
    world.uHead.value *= 0.35
    world.uFlash.value = 0.9
    stage.draw(poseOf(clean), view.photo(r), r.time, r.traffic.filter((o) => Math.abs(o.s - r.s) > 9 || Math.abs(o.side - r.side) > 6))
    const shot: Caught = { photo: canvas.toDataURL('image/jpeg', 0.9), kmh: Math.round(fastest * 3.6), seconds: Math.round(r.time) }
    world.uFlash.value = 0
    fit(still ? 1 : pacer.share)
    onCaught(shot)
  }

  /** What the road itself has to say. */
  const flash = () => {
    storm = 1
    after(70, () => (storm = 0.15))
    after(130, () => (storm = 0.8))
    after(190, () => (storm = 0))
    after(600 + Math.random() * 500, () => play('thunder'))
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const ms = now - last
    last = now
    const dt = Math.min(LONGEST_S, Math.max(0, ms / 1000))
    if (!whatever) pacer.frame(ms)
    let photo = false
    for (let left = dt; left > 1e-5; left -= STEP_S) {
      for (const e of ride.step(Math.min(left, STEP_S), { ...hands, throttle: hands.throttle || cruising })) {
        if (e === 'photo') photo = true
        else if (e === 'shift') {
          sound?.cut()
          sound?.pop(0.4)
          view.jolt(0.35)
        } else if (e === 'shut') sound?.pop(0.85, 2 + Math.floor(Math.random() * 3))
        else if (e === 'bell') play('tramBell')
        else if (e === 'joint') {
          play('joint')
          view.jolt(0.45)
        } else if (e === 'passed') play('passing')
      }
    }
    const r = ride.state
    // With the first picture and not before: whoever left while it was being made hears nothing.
    if (!heard) {
      heard = true
      sound = startRideSound()
    }
    fastest = Math.max(fastest, r.v)
    if (struck < LIGHTNING_AT.length && r.s > LIGHTNING_AT[struck]) {
      struck++
      flash()
    }
    if (photo) caught()
    const shot = view.follow(r, dt, size.w / size.h)
    stage.air.step(r, dt, shot.eye)
    // Past the end of the bridge there is nothing but the night.
    if (r.s < 3240) draw(r, shot)
    if (r.photographed) {
      gone += dt
      if (gone > GONE_S && sound) {
        sound.end(0.5)
        sound = null
      }
    }
    sound?.follow(r)
    onFrame({ rpm: r.rpm, kmh: r.v * 3.6, gear: r.standing ? 0 : r.gear + 1, share: shareAt(r.s) })
    const at = placeAt(r.s + 6)
    if (at !== chapter) onChapter((chapter = at))
    const idle = r.standing && !cruising && !hands.throttle
    if (idle !== waiting) onWaiting((waiting = idle))
  }

  const look = () => draw(ride.state, view.settle(ride.state, size.w / size.h))
  const resize = () => {
    measure()
    fit(still ? 1 : pacer.share)
    if (still) look()
  }
  const letGo = () => {
    hands.throttle = hands.brake = hands.lock = false
    hands.steer = 0
    sound?.hush(document.hidden)
  }
  window.addEventListener('resize', resize)
  window.addEventListener('blur', letGo)
  document.addEventListener('visibilitychange', letGo)

  const visit = (i: number) => {
    const at = PLACES[i].view
    ride.put(at, i ? TOP * 0.55 : 0)
    look()
    onChapter((chapter = i))
  }
  if (still) visit(0)
  else frame = requestAnimationFrame((now) => tick((last = now)))

  return {
    view: 'behind',
    throttle(open) {
      hands.throttle = open
    },
    brake(on) {
      hands.brake = on
      if (on) cruising = false
    },
    slide(on) {
      hands.lock = on
      if (on) cruising = false
    },
    cruise(on) {
      cruising = on
    },
    steer(way) {
      hands.steer = way
    },
    switchLights() {
      ride.switchLights()
      if (still) look()
      return ride.state.lights
    },
    horn() {
      play('horn')
      const { traffic, s } = ride.state
      if (traffic.some((o) => o.s > s && o.s < s + 70) && Math.random() < 0.7) after(420 + Math.random() * 300, () => play('hornBack'))
    },
    again() {
      ride = startRiding()
      view = startView()
      stage.air.clear()
      fastest = gone = struck = storm = 0
      cruising = false
      letGo()
      if (still) return visit(0)
      sound?.end()
      sound = null
      heard = false
      onChapter((chapter = 0))
    },
    visit(i) {
      if (i < PLACES.length) return visit(i)
      ride.put(PHOTO, TOP * 0.55)
      caught()
      look()
    },
    stop() {
      cancelAnimationFrame(frame)
      timers.forEach((id) => clearTimeout(id))
      sound?.end()
      canvas.removeEventListener('webglcontextlost', lost)
      window.removeEventListener('resize', resize)
      window.removeEventListener('blur', letGo)
      document.removeEventListener('visibilitychange', letGo)
      // Not before the last picture of him has faded.
      window.setTimeout(drop, 600)
    },
  }
}
