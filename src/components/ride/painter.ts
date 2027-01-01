import * as blocks from './art/blocks'
import * as marks from './art/landmarks'
import { beam, deck, puff, rails, rainSheet, road, ROAD_DEEP, streak } from './art/road'
import { clouds, farBank, farCity, lerpAir, moon, roofs, type Air } from './art/sky'
import * as street from './art/street'
import * as cars from './art/traffic'
import { buildBike, LAMP, PIPE, STOP } from './bikeOnRoad'
import { blank, fade, HAND, INK, mix, raster, SANS, seeded, SLAB, TYPE, type Drawing, type Sprite } from './pen'
import { TOP_SPEED, type Kind, type RideState, type Vehicle } from './ride'
import { BRIDGE_AT, BRIDGE_LONG, CHAPTERS, chapterAt, GREEN, PAVEMENT, PHOTO_AT, RAILS, RIVER, SIGHTS, WALLS } from './route'

/**
 * Paints the ride. Everything is drawn once, before he sets off, and after that a frame is only a few
 * dozen pictures moved about on one canvas, the far ones slower than the near ones. If a machine still
 * can't keep up, the canvas quietly gets fewer pixels until it can.
 */

const WALL_DEPTH = 0.6
const WALL_Y = -40
/** Where each lane's tyres are, below the edge of the road. */
const LANES = [32, 116]
const PAVEMENT_Y = -18
const HORIZON = -128
/** No picture needs more than this many pixels to a unit, whatever the screen. Phones and tablets have less room for them. */
const finest = () => (matchMedia('(pointer: coarse)').matches ? 1.6 : 2)
/** Below this share of its pixels a machine has better things to do than the finest rain and the houses in the wet road. */
const SPARE = 0.6
/** How tall the bridge is, once he is on it. */
const STEEL = 1180

type Name = string

/** Every picture the ride is made of. */
const drawings = (): Record<Name, Drawing> => {
  const { chords: _c, gusset: _g, TOWERS: _t, ...sights } = marks
  return { ...blocks, ...sights, ...street, ...cars, road, rails, deck, beam, puff, moon, clouds, farCity, roofs, farBank, warm: streak('#ffb765'), red: streak('#ff4a35'), cold: streak('#cfe0ff') }
}
/** Seen through a lot of wet air: these can be coarser. */
const FAR = new Set(['clouds', 'farCity', 'roofs', 'farBank', 'moon', 'warm', 'red', 'cold', 'beam', 'puff', 'blurTaxi'])

const WHEELS: Record<Kind, { x: number[]; r: number; cart?: boolean }> = {
  taxi: { x: [102, 418], r: 34 },
  auto: { x: [64, 256], r: 27 },
  bus: { x: [146, 630], r: 41 },
  tram: { x: [], r: 0 },
  rickshaw: { x: [104], r: 76, cart: true },
  flowerVan: { x: [62, 356], r: 34 },
}

/** Lets the page draw a frame before more work is done. */
const breathe = () => new Promise<void>((done) => setTimeout(done))

interface Options {
  /** The bike's drawings (see BikeInParts), in the page. */
  sheets: SVGSVGElement[]
  /** It is still light when he leaves. */
  dusk: boolean
  /** 0 to 1, as the pictures get made. */
  onProgress?: (share: number) => void
}

export async function makePainter(canvas: HTMLCanvasElement, { sheets, dusk, onProgress }: Options) {
  const c = canvas.getContext('2d', { alpha: false })!
  const view = { w: 0, h: 0, scale: 1, ground: 0, tall: false }
  let sharp = 1
  let quality = 1

  /** How much of the street fits: a laptop sees a good 1100 units across, a phone about 560. */
  const measure = () => {
    const box = canvas.getBoundingClientRect()
    const across = 560 + 240 * Math.min(1, Math.max(0, (box.width - 500) / 400))
    view.scale = Math.min(box.width / across, box.height / (box.height < 480 ? 640 : 800))
    view.w = box.width / view.scale
    view.h = box.height / view.scale
    view.tall = box.height > box.width
    view.ground = view.h * (view.tall ? 0.69 : 0.75)
    sharp = Math.min(devicePixelRatio || 1, 2) * quality
    canvas.width = Math.round(box.width * sharp)
    canvas.height = Math.round(box.height * sharp)
  }
  measure()

  // The signs are painted in the page's own letters, if they have arrived.
  await Promise.race([
    Promise.all([`800 40px ${SLAB}`, `700 40px ${SANS}`, `800 40px ${SANS}`, `900 40px ${SANS}`, `700 40px ${TYPE}`, `700 40px ${HAND}`].map((f) => document.fonts.load(f))).catch(() => {}),
    new Promise((done) => setTimeout(done, 1500)),
  ])

  const per = Math.min(finest(), view.scale * Math.min(devicePixelRatio || 1, 2))
  const all = Object.entries(drawings())
  /** `per` is how many pixels a unit got, or 0 for what is far off and creeps: that would be seen to jump from pixel to pixel. */
  const art: Record<Name, Sprite & { per: number }> = {}
  let spent = performance.now()
  for (const [i, [name, d]] of all.entries()) {
    const far = FAR.has(name)
    art[name] = { ...raster(d, far ? Math.min(per, 1.2) : per), per: far ? 0 : per }
    if (performance.now() - spent < 10) continue
    onProgress?.((i + 1) / (all.length + 4))
    await breathe()
    spent = performance.now()
  }
  const bike = await buildBike(sheets, Math.min(3, per * 1.25))
  onProgress?.(1)

  const rain = [
    { sheet: rainSheet(256, 26, 34, 1.1, 0.3, 3), fall: 900, size: 1 },
    { sheet: rainSheet(320, 13, 58, 1.8, 0.34, 9), fall: 1350, size: 1.25 },
  ].map((r) => ({ ...r, paint: c.createPattern(r.sheet, 'repeat')!, at: { x: 0, y: 0 } }))

  // The houses, each at its place along its own layer
  const wall: { name: Name; x: number; w: number }[] = []
  for (const { from, houses } of WALLS) {
    let x = from * WALL_DEPTH
    for (const name of houses) {
      const w = art[name].w - 28
      wall.push({ name, x, w })
      x += w + 6
    }
  }
  const pavement = [...PAVEMENT].sort((a, b) => Number(b.what === 'tree') - Number(a.what === 'tree') || a.at - b.at)
  const lamps = PAVEMENT.filter((p) => p.what === 'lamp')

  const cam = { x: NaN, v: 0 }
  let flash = 0
  let passing: { x: number } | null = null
  let nextPassing = 6
  let puffs: { x: number; y: number; age: number; r: number }[] = []
  let trail: { x: number; y: number }[] = []
  let flame = 0
  let time = 0
  const dice = seeded(77)

  /** Within `edge` of a stretch of road: 0 outside, 1 well inside. */
  const within = ([from, to]: number[], x: number, edge = 900) => Math.min(1, Math.max(0, Math.min((x - from) / edge + 0.5, (to - x) / edge + 0.5)))

  const put = (name: Name, x: number, y: number, scale = 1, flip = false) => {
    const s = art[name]
    if (flip) {
      c.save()
      c.translate(x, y)
      c.scale(-scale, scale)
      c.drawImage(s.img, s.x, s.y, s.w, s.h)
      c.restore()
    } else if (scale === 1 && s.per === view.scale * sharp) {
      // Pixel for pixel, which without a graphics card is many times quicker
      const k = s.per
      c.drawImage(s.img, Math.round((x + s.x + view.w / 2) * k) / k - view.w / 2, Math.round((y + s.y + view.ground) * k) / k - view.ground, s.img.width / k, s.img.height / k)
    } else c.drawImage(s.img, x + s.x * scale, y + s.y * scale, s.w * scale, s.h * scale)
  }
  /** Is any of it in the picture? `x` is measured from the middle. */
  const seen = (name: Name, x: number, scale = 1, flip = false) => {
    const s = art[name]
    const [a, b] = flip ? [x - (s.x + s.w) * scale, x - s.x * scale] : [x + s.x * scale, x + (s.x + s.w) * scale]
    return b > -view.w / 2 && a < view.w / 2
  }
  /** A picture laid end to end across the view. */
  const tile = (name: Name, shift: number, y: number, step = art[name].w) => {
    let x = -view.w / 2 - (((shift - view.w / 2) % step) + step) % step
    for (; x < view.w / 2; x += step) put(name, x, y)
  }
  const add = (alpha: number, what: () => void) => {
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = alpha
    what()
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
  }

  function sky(air: Air, x: number) {
    const g = c.createLinearGradient(0, -view.ground, 0, HORIZON)
    g.addColorStop(0, air.top)
    g.addColorStop(0.55, air.mid)
    g.addColorStop(1, air.low)
    c.fillStyle = g
    c.fillRect(-view.w / 2, -view.ground, view.w, view.ground)
    // It ends up right behind him on the bridge
    const share = Math.min(1, x / PHOTO_AT)
    const mx = view.w * 0.3 * (1 - share) + (view.tall ? 40 : 90) * share
    const my = Math.max(-view.ground + 130, -view.ground * (0.78 - 0.02 * share))
    put('moon', mx, my, view.tall ? 1.1 : 0.86)
    tile('clouds', cam.x * 0.02 + time * 5, -view.ground * 0.62)
    tile('farCity', cam.x * 0.05, HORIZON + 22)
    const h = c.createLinearGradient(0, HORIZON - 190, 0, HORIZON + 40)
    h.addColorStop(0, fade(air.haze, 0))
    h.addColorStop(1, fade(air.haze, 0.86))
    c.fillStyle = h
    c.fillRect(-view.w / 2, HORIZON - 190, view.w, 240)
  }

  function water(x: number, air: Air, share: number) {
    if (!share) return
    c.globalAlpha = share
    const g = c.createLinearGradient(0, HORIZON, 0, 0)
    g.addColorStop(0, mix(air.low, '#1a1a34', 0.45))
    g.addColorStop(1, '#12122a')
    c.fillStyle = g
    c.fillRect(-view.w / 2, HORIZON, view.w, -HORIZON)
    tile('farBank', cam.x * 0.1, HORIZON)
    c.globalAlpha = 1
    // The moon's road over it
    const m = Math.min(1, x / PHOTO_AT)
    const mx = view.w * 0.3 * (1 - m) + (view.tall ? 40 : 90) * m
    c.beginPath()
    for (let i = 0; i < 16; i++) {
      const y = HORIZON + 6 + i * 6
      const w = (10 + i * 4) * (0.7 + 0.5 * Math.sin(time * 1.7 + i * 2.1))
      const dx = Math.sin(time * 0.9 + i * 1.3) * 9
      c.moveTo(mx + dx - w, y)
      c.lineTo(mx + dx + w, y)
    }
    c.strokeStyle = fade('#f2e2bb', 0.55 * share)
    c.lineWidth = 2.6
    c.stroke()
  }

  function houses() {
    const shift = cam.x * WALL_DEPTH
    const near = wall.filter((h) => h.x + h.w - shift > -view.w / 2 - 20 && h.x - shift < view.w / 2 + 20)
    for (const h of near) put(h.name, h.x - shift, WALL_Y)
    return near.map((h) => ({ name: h.name, x: h.x - shift }))
  }

  /** One steel member of the bridge, from a to b. */
  function member(name: 'chord' | 'lattice' | 'hanger' | 'shadow', ax: number, ay: number, bx: number, by: number) {
    const s = art[name]
    const long = Math.hypot(bx - ax, by - ay)
    c.save()
    c.translate(ax, ay)
    c.rotate(Math.atan2(by - ay, bx - ax))
    c.drawImage(s.img, 0, s.y, long, s.h)
    c.restore()
  }

  const steel = (t: number) => {
    const { top, low } = marks.chords(t)
    return { top: -60 - top * STEEL, low: t > 0.23 && t < 0.77 ? -60 - low * STEEL * 1.3 : -60 - low * STEEL }
  }
  const PANEL = 1 / 40
  /** The truss beyond the road, panel by panel. */
  function truss() {
    const from = Math.max(0, Math.floor((cam.x - view.w / 2 - BRIDGE_AT) / BRIDGE_LONG / PANEL))
    const to = Math.min(40, Math.ceil((cam.x + view.w / 2 - BRIDGE_AT) / BRIDGE_LONG / PANEL))
    if (to < 0 || from > 40) return
    const at = (i: number) => ({ x: BRIDGE_AT + i * PANEL * BRIDGE_LONG - cam.x, ...steel(i * PANEL) })
    for (let i = from; i < to; i++) {
      const a = at(i)
      const b = at(i + 1)
      const mid = (b.top + b.low) / 2
      member('lattice', a.x, a.top, b.x, mid)
      member('lattice', a.x, a.low, b.x, mid)
    }
    for (let i = from; i <= to; i++) {
      const a = at(i)
      member('lattice', a.x, a.top, a.x, a.low)
      if (a.low < -90) member('hanger', a.x, a.low, a.x, -40)
    }
    for (let i = from; i < to; i++) {
      const a = at(i)
      const b = at(i + 1)
      member('chord', a.x, a.top, b.x, b.top)
      member('chord', a.x, a.low, b.x, b.low)
    }
    for (const t of marks.TOWERS) {
      const x = BRIDGE_AT + t * BRIDGE_LONG - cam.x
      if (Math.abs(x) > view.w / 2 + 160) continue
      for (let k = 0; k < 5; k++) {
        const [y0, y1] = [-40 - k * 250, -290 - k * 250]
        const [w0, w1] = [92 - k * 13, 79 - k * 13]
        member('lattice', x - w0, y0, x + w1, y1)
        member('lattice', x + w0, y0, x - w1, y1)
        member('chord', x - w1, y1, x + w1, y1)
      }
      member('chord', x - 100, -20, x - 24, -60 - STEEL * 1.06)
      member('chord', x + 100, -20, x + 24, -60 - STEEL * 1.06)
    }
    tile('bridgeRail', cam.x, -24)
  }

  /** The other side of the bridge, between him and you: shadows, going past. */
  function nearSteel() {
    const depth = 1.3
    const step = 2400
    c.globalAlpha = 0.86
    for (let i = 1; i < BRIDGE_LONG / step; i++) {
      const x = (BRIDGE_AT + i * step - cam.x) * depth
      if (Math.abs(x) > view.w / 2 + 40) continue
      member('shadow', x, view.h, x, -view.ground - 20)
    }
    for (const t of marks.TOWERS) {
      const x = (BRIDGE_AT + t * BRIDGE_LONG - cam.x) * depth
      if (Math.abs(x) > view.w / 2 + 260) continue
      for (const d of [-150, 150]) {
        c.fillStyle = '#0c0912'
        c.fillRect(x + d - 34, -view.ground - 10, 68, view.h + 20)
        c.fillStyle = '#4a3a55'
        c.fillRect(x + d - 34, -view.ground - 10, 6, view.h + 20)
      }
      for (let k = -1; k < 5; k++) {
        member('shadow', x - 150, 160 - k * 300, x + 150, -140 - k * 300)
        member('shadow', x + 150, 160 - k * 300, x - 150, -140 - k * 300)
      }
    }
    c.globalAlpha = 1
  }

  function vehicle(o: Vehicle) {
    const x = o.x - cam.x
    const y = o.kind === 'tram' ? 32 : LANES[o.lane]
    if (!seen(o.kind, x)) return
    const s = art[o.kind]
    put(o.kind, x, y)
    const { x: axles, r, cart } = WHEELS[o.kind]
    const w = art[cart ? 'cartWheel' : 'wheel']
    const k = (r * 2) / (cart ? 152 : 80)
    for (const at of axles) {
      c.save()
      c.translate(x + at, y - r * (cart ? 0.94 : 0.9))
      c.rotate(o.x / r)
      c.scale(k, k)
      c.drawImage(w.img, w.x, w.y, w.w, w.h)
      c.restore()
    }
    if (o.kind !== 'rickshaw' && o.kind !== 'flowerVan')
      add(0.75, () => {
        put('warm', x + s.w + s.x - 60, y + 4, 0.7)
        put('red', x + 6, y + 4, 0.5)
      })
  }

  function smokeAndFire(s: RideState, dt: number, x: number, y: number) {
    if (s.rpm > 2500 || dice() < 0.4) if (dice() < dt * (3 + s.gas * 14)) puffs.push({ x: s.x + PIPE.x, y: y + PIPE.y, age: 0, r: 7 + dice() * 6 })
    puffs = puffs.filter((p) => (p.age += dt) < 1.2)
    for (const p of puffs) {
      c.globalAlpha = 0.7 * (1 - p.age / 1.2)
      put('puff', p.x - cam.x - p.age * 40, p.y - p.age * 46, (p.r * (1 + p.age * 3)) / 50)
    }
    c.globalAlpha = 1
    if (flame <= 0) return
    const k = flame
    flame -= dt * 7
    c.save()
    c.translate(x + PIPE.x, y + PIPE.y)
    c.rotate(0.24 - s.pitch)
    c.scale(0.34 * (0.7 + k * 0.5), 0.34 * (dice() < 0.5 ? 1 : -1))
    const cel = k > 0.75 ? 0 : k > 0.35 ? 1 : 2
    CELS[cel].forEach((d, i) => {
      if (!i) {
        c.strokeStyle = INK
        c.lineWidth = 12
        c.stroke(d)
      }
      c.fillStyle = HEAT[i]
      c.fill(d)
    })
    c.restore()
    add(0.8 * k, () => put('red', x + PIPE.x - 20, y, 0.9))
  }

  /** The red line his tail light leaves in wet air. */
  function ribbon(s: RideState, y: number) {
    trail.push({ x: s.x + STOP.x, y: y + STOP.y })
    while (trail.length > 46 || (trail[0] && trail[0].x < s.x - 900)) trail.shift()
    const n = trail.length
    if (s.v < 200 || n < 3) return
    const strong = Math.min(1, (s.v - 200) / 500)
    const x0 = trail[0].x - cam.x
    const x1 = trail[n - 1].x - cam.x
    const g = c.createLinearGradient(x0, 0, x1, 0)
    g.addColorStop(0, 'rgba(255,40,24,0)')
    g.addColorStop(1, `rgba(255,70,44,${0.75 * strong})`)
    c.globalCompositeOperation = 'lighter'
    c.lineCap = 'butt'
    for (const [w, a] of [[15, 0.35], [5, 1]]) {
      c.globalAlpha = a
      c.strokeStyle = g
      c.lineWidth = w
      c.beginPath()
      trail.forEach((p, i) => (i ? c.lineTo(p.x - cam.x, p.y) : c.moveTo(p.x - cam.x, p.y)))
      c.stroke()
    }
    c.lineCap = 'round'
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
  }

  function weather(s: RideState, dt: number, covered: number) {
    c.save()
    c.setTransform(1, 0, 0, 1, 0, 0)
    for (const r of quality > SPARE ? rain : rain.slice(1)) {
      const k = sharp * r.size
      // What falls straight down comes at him slanting
      const along = s.v * 0.62 * view.scale
      const angle = Math.atan2(along, r.fall)
      const speed = Math.hypot(along, r.fall)
      r.at.y = (r.at.y + speed * dt) % r.sheet.height
      const m = new DOMMatrix().rotate((angle * 180) / Math.PI).scale(k, k * (1 + s.v / 1500)).translate(0, r.at.y)
      r.paint.setTransform(m)
      c.globalAlpha = 1 - covered * 0.35
      c.fillStyle = r.paint
      c.fillRect(0, 0, canvas.width, canvas.height)
    }
    c.restore()
    c.globalAlpha = 1
  }

  /** Lines of speed, the way a comic draws them. */
  function rush(s: RideState) {
    const much = Math.max(0, (s.v / TOP_SPEED - 0.72) / 0.28)
    if (!much) return
    c.beginPath()
    for (let i = 0; i < 13; i++) {
      const phase = (time * (2.1 + (i % 5) * 0.35) + i * 0.37) % 1.4
      if (phase > 1) continue
      const y = -view.ground + ((i * 0.618 + Math.floor(time * 2.1 + i * 0.37)) % 1) * view.h
      const x = view.w * (0.6 - phase * 1.3)
      const long = 90 + (i % 4) * 70
      c.moveTo(x, y)
      c.lineTo(x + long, y)
    }
    c.strokeStyle = `rgba(255,255,255,${0.2 * much})`
    c.lineWidth = 2
    c.stroke()
  }

  let late = 0
  let counted = -3
  let took = 0
  let seenAt = 0
  /** How long frames took with all their pixels, and how often they have been cut since. */
  let first = 0
  let cuts = 0
  let settled = false
  /**
   * Fewer pixels, if frames keep coming late, as many as there was time for. If two cuts bring nothing, it
   * is not the pixels (a phone saving its battery shows every other frame), and they all come back.
   */
  function keepUp() {
    const now = performance.now()
    const dt = (now - seenAt) / 1000
    seenAt = now
    if (settled || dt > 0.5 || ++counted <= 0) return
    took += dt
    if (dt > 0.0215) late++
    // Half a second of a slow machine says as much as 24 frames of a quick one.
    if (counted < 24 && (counted < 5 || took < 0.5)) return
    const each = took / counted
    const behind = late > counted * 0.42
    counted = behind ? -3 : 0
    late = took = 0
    if (cuts === 2) {
      cuts++
      if (each > first * 0.9) {
        settled = true
        quality = 1
        return measure()
      }
    }
    if (!behind || quality < 0.45) return
    if (!cuts) first = each
    cuts++
    quality *= Math.max(0.5, Math.min(0.88, Math.sqrt(0.0172 / each)))
    measure()
  }

  return {
    resize: measure,
    /** Gives the memory back at once, and not whenever the browser gets round to it. */
    drop() {
      for (const { img } of Object.values(art)) img.width = 0
      bike.drop()
      canvas.width = 0
    },
    /** A bang out of the pipe, 0 to 1. */
    bang(power: number) {
      flame = power
    },
    lightning() {
      flash = 1
    },
    /** `still` is a picture that stands on its own, not the next frame of a film. */
    paint(s: RideState, dt: number, still = false) {
      time += dt
      if (!still) keepUp()
      const speed = s.v / TOP_SPEED

      // The camera sits a little ahead of him, and once he has been caught on film it lets him go.
      const rest = view.w * (view.tall ? 0.33 : 0.27 + 0.06 * speed)
      if (still || Number.isNaN(cam.x)) cam.x = s.x + rest
      else if (s.photographed) {
        cam.v *= Math.max(0, 1 - dt * 0.9)
        cam.x += cam.v * dt
      } else {
        const want = s.x + rest
        const was = cam.x
        cam.x = Math.abs(want - cam.x) > view.w ? want : want - (want - cam.x - s.v * dt) * Math.max(0, 1 - dt * 3.2)
        cam.v = dt ? (cam.x - was) / dt : 0
      }

      const i = chapterAt(cam.x)
      const next = CHAPTERS[Math.min(i + 1, CHAPTERS.length - 1)]
      const turn = Math.max(0, 1 - (next.from - cam.x) / 1600)
      let air = i === CHAPTERS.length - 1 ? CHAPTERS[i].air : lerpAir(CHAPTERS[i].air, next.air, turn)
      const day = dusk ? Math.max(0, 1 - cam.x / 9000) : 0
      if (day) air = lerpAir(air, { top: '#5b6a96', mid: '#c98a86', low: '#ffc27a', haze: '#c98a72' }, day)

      const river = within(RIVER, cam.x, 1100)
      const onBridge = cam.x > BRIDGE_AT - view.w
      const green = within(GREEN, cam.x, 1500)

      c.setTransform(sharp * view.scale, 0, 0, sharp * view.scale, canvas.width / 2, view.ground * view.scale * sharp)
      sky(air, cam.x)

      // Roofs across the way, except over the green and the water
      const crowd = 1 - Math.max(green, river)
      if (crowd > 0) {
        c.globalAlpha = crowd
        tile('roofs', cam.x * 0.3, -30)
        const h = c.createLinearGradient(0, -330, 0, -40)
        h.addColorStop(0, fade(air.haze, 0))
        h.addColorStop(1, fade(air.haze, 0.6))
        c.fillStyle = h
        c.fillRect(-view.w / 2, -330, view.w, 300)
        c.globalAlpha = 1
      }
      if (green) {
        c.globalAlpha = green
        const g = c.createLinearGradient(0, HORIZON, 0, 0)
        g.addColorStop(0, mix(air.haze, '#16332f', 0.5))
        g.addColorStop(1, '#12221f')
        c.fillStyle = g
        c.fillRect(-view.w / 2, HORIZON + 40, view.w, -HORIZON)
        c.globalAlpha = 1
      }
      water(cam.x, air, river)
      for (const p of SIGHTS) {
        const x = (p.at - cam.x) * p.depth - (p.what === 'howrah' ? 750 : 0)
        const drift = p.what === 'ferry' ? time * 14 : p.what === 'boat' ? Math.sin(time * 0.6 + p.at) * 6 : 0
        const bob = p.what === 'boat' ? Math.sin(time * 1.4 + p.at) * 1.6 : 0
        if (p.what === 'howrah' && cam.x > BRIDGE_AT + 600) continue
        if (seen(p.what, x + drift, p.scale, p.flip)) put(p.what, x + drift, (p.y ?? 0) + bob, p.scale, p.flip)
      }

      const shown = houses()
      if (onBridge) truss()

      // The ground
      const deckFrom = BRIDGE_AT - cam.x
      c.fillStyle = '#0e0e1a'
      c.fillRect(-view.w / 2, ROAD_DEEP - 2, view.w, view.h)
      if (deckFrom > -view.w / 2) tile('road', cam.x, 0, 960)
      if (deckFrom < view.w / 2) {
        c.save()
        c.beginPath()
        c.rect(Math.max(deckFrom, -view.w / 2), -50, view.w * 2, view.h)
        c.clip()
        tile('deck', cam.x, 0, 960)
        c.restore()
      }
      const railed = [Math.max(-view.w / 2, RAILS[0] - cam.x), Math.min(view.w / 2, RAILS[1] - cam.x)]
      if (railed[1] > railed[0]) {
        c.save()
        c.beginPath()
        c.rect(railed[0], 0, railed[1] - railed[0], 60)
        c.clip()
        tile('rails', cam.x, 0, 960)
        c.restore()
      }
      // The houses again, upside down in the wet
      if (quality > SPARE) {
        c.save()
        c.beginPath()
        c.rect(-view.w / 2, 12, view.w, view.h)
        c.clip()
        c.globalAlpha = 0.2
        c.scale(1, -0.62)
        for (const h of shown) put(h.name, h.x, 40)
        c.restore()
      }
      add(1, () => {
        for (const l of lamps) {
          const x = l.at - cam.x
          if (Math.abs(x) < view.w / 2 + 70) put('warm', x, 10, 1.25)
        }
        if (onBridge) for (let k = Math.ceil((cam.x - view.w / 2 - 80) / 800) * 800; k < cam.x + view.w / 2 + 80; k += 800) if (k > BRIDGE_AT) put('warm', k - cam.x, 10, 1.1)
      })

      // The pavement and who is on it
      for (const p of pavement) {
        const x = p.at - cam.x
        if (seen(p.what, x, p.scale, p.flip)) put(p.what, x, PAVEMENT_Y + (p.y ?? 0), p.scale, p.flip)
      }
      if (onBridge) for (let k = Math.ceil((cam.x - view.w / 2 - 200) / 800) * 800; k < cam.x + view.w / 2 + 200; k += 800) if (k > BRIDGE_AT) put('lamp', k - cam.x, PAVEMENT_Y, 0.92)
      wires()

      if (day) {
        // Evening light on the street, before he and the traffic are on it: what is black stays black.
        c.globalCompositeOperation = 'soft-light'
        c.fillStyle = `rgba(255,190,120,${0.6 * day})`
        c.fillRect(-view.w / 2, -view.ground, view.w, view.h)
        c.globalCompositeOperation = 'source-over'
      }

      // The road, back lane first
      const x = s.x - cam.x
      const y = LANES[0] + (LANES[1] - LANES[0]) * s.lane
      const others = [...s.traffic].sort((a, b) => a.lane - b.lane)
      for (const o of others) if (o.lane === 0) vehicle(o)
      const me = () => {
        ribbon(s, y)
        c.fillStyle = 'rgba(0,0,0,0.5)'
        c.beginPath()
        c.ellipse(x + 142, y + 2, 205, 7, 0, 0, 7)
        c.fill()
        add(0.9, () => {
          if (s.lights) put('warm', x + 330, y + 4, 1)
          put('red', x + STOP.x + 10, y + 4, s.pull < -0.3 ? 0.9 : 0.6)
        })
        smokeAndFire(s, dt, x, y)
        bike.draw(at(x, y), { rolled: s.x, speed, pull: s.pull, pitch: s.pitch, standing: s.standing, lights: s.lights, braking: s.pull < -0.3, time: s.time })
        c.restore()
        if (s.lights)
          add(0.62 - day * 0.3, () => {
            c.save()
            c.translate(x, y)
            c.rotate(-s.pitch)
            put('beam', LAMP.x - 6, LAMP.y)
            c.restore()
          })
      }
      if (s.lane < 0.5) me()
      for (const o of others) if (o.lane === 1) vehicle(o)
      if (s.lane >= 0.5) me()

      // Between him and you
      if (!still) cross(dt, s)
      if (onBridge) nearSteel()
      if (!still) rush(s)
      weather(s, dt, day)
      if (flash > 0) {
        c.fillStyle = `rgba(214,224,255,${flash * 0.4})`
        c.fillRect(-view.w / 2, -view.ground, view.w, view.h)
        flash -= dt * 3.4
      }
    },
    /** The picture the camera took: him, the moon, the steel. */
    photo(s: RideState) {
      const out = blank(720, 560)
      const k = sharp * view.scale
      const w = Math.min(view.w, 640)
      const h = (w * 560) / 720
      const x = Math.max(-view.w / 2, Math.min(view.w / 2 - w, s.x - cam.x + 145 - w / 2))
      const bottom = Math.min(view.h - view.ground, 176)
      const p = out.getContext('2d')!
      p.drawImage(canvas, (x + view.w / 2) * k, Math.max(0, (view.ground + bottom - h) * k), w * k, h * k, 0, 0, 720, 560)
      // The flash
      const g = p.createRadialGradient(360, 330, 40, 360, 330, 430)
      g.addColorStop(0, 'rgba(255,236,206,0.26)')
      g.addColorStop(1, 'rgba(255,236,206,0)')
      p.globalCompositeOperation = 'screen'
      p.fillStyle = g
      p.fillRect(0, 0, 720, 560)
      return out.toDataURL('image/jpeg', 0.86)
    },
  }

  function at(x: number, y: number) {
    c.save()
    c.translate(x, y)
    return c
  }

  /** The tram's wire, from pole to pole. */
  function wires() {
    const poles = PAVEMENT.filter((p) => p.what === 'wirePole' && Math.abs(p.at - cam.x) < view.w / 2 + 1300)
    if (poles.length < 2) return
    c.beginPath()
    for (let i = 1; i < poles.length; i++) {
      const [a, b] = [poles[i - 1].at + 140 - cam.x, poles[i].at + 140 - cam.x]
      c.moveTo(a, PAVEMENT_Y - 560)
      c.quadraticCurveTo((a + b) / 2, PAVEMENT_Y - 512, b, PAVEMENT_Y - 560)
      c.moveTo(a, PAVEMENT_Y - 556)
      c.lineTo(b, PAVEMENT_Y - 556)
    }
    c.strokeStyle = '#15121b'
    c.lineWidth = 3
    c.stroke()
  }

  /** Every so often somebody comes the other way, close enough to feel. */
  function cross(dt: number, s: RideState) {
    if (s.v > 500 && !s.photographed && cam.x < PHOTO_AT - 5000) nextPassing -= dt
    if (nextPassing < 0 && !passing) {
      passing = { x: cam.x + view.w / 2 + 300 }
      nextPassing = 7 + dice() * 6
    }
    if (!passing) return
    passing.x -= 700 * dt
    const x = passing.x - cam.x
    if (x < -view.w / 2 - 1100) passing = null
    else put('blurTaxi', x, view.h - view.ground + 34, view.tall ? 0.9 : 1.05)
  }
}

const HEAT = ['#e2351b', '#ff9320', '#fff0b0']
/* The same three cels as on the street (see street/Fire.tsx), in fewer lines: it burst, it reaches, it breaks up. */
const CELS = [
  ['M8 -20C-40 -54 -88 -60 -130 -47C-160 -84 -216 -68 -238 -41C-264 -52 -296 -52 -332 -35C-304 -25 -288 -12 -280 2C-300 8 -316 21 -326 40C-290 37 -262 31 -240 35C-218 54 -188 64 -150 64C-120 46 -60 42 8 20Z', 'M6 -13C-40 -35 -90 -37 -132 -26C-184 -50 -204 -38 -216 -22C-236 -22 -256 -18 -276 -12C-252 -4 -236 4 -226 14C-206 16 -192 22 -176 32C-100 28 -50 25 6 14Z', 'M4 -8C-40 -20 -92 -20 -142 -10C-168 -10 -188 -6 -204 0C-182 6 -160 10 -132 10C-92 15 -40 13 4 9Z'],
  ['M8 -20C-14 -46 -36 -60 -66 -68C-58 -50 -64 -40 -78 -36C-98 -36 -114 -32 -134 -17C-114 -11 -106 -2 -108 8C-120 18 -122 32 -120 46C-94 33 -78 35 -64 42C-44 52 -22 48 8 20Z', 'M6 -13C-16 -30 -34 -38 -52 -42C-48 -30 -54 -24 -66 -22C-80 -20 -92 -16 -102 -10C-88 -4 -82 2 -84 8C-90 16 -92 22 -92 28C-74 20 -62 22 -50 27C-34 33 -16 30 6 14Z', 'M4 -8C-14 -18 -30 -20 -48 -16C-60 -12 -66 -8 -70 -3C-62 2 -58 6 -54 12C-36 18 -14 18 4 9Z'],
  ['M4 -10C-26 -22 -50 -18 -74 -4C-50 5 -24 13 4 11ZM-128 -38C-152 -66 -208 -70 -262 -42C-240 -38 -228 -28 -222 -12C-204 -22 -160 -14 -128 -38Z', 'M-150 -40C-172 -52 -202 -54 -230 -44C-216 -38 -210 -32 -208 -24C-192 -28 -168 -30 -150 -40Z', 'M0 -5C-20 -11 -36 -10 -54 -3C-36 3 -20 6 0 5Z'],
].map((cel) => cel.map((d) => new Path2D(d)))

export type Painter = Awaited<ReturnType<typeof makePainter>>
