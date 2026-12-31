import { FRONT, REAR } from '../sections/street/hubs'
import { back, FORE, foreArm, gleam, GRIP, head, HEM, HIP, legRiding, legStanding, NECK, SHOULDER, STRAP, tails, UPPER, upperArm } from './art/rider'
import { blank, raster, type Drawing, type Sprite } from './pen'

/** The street draws the bike 1760 wide. On the road it is this much smaller. */
export const BIKE = 0.235
const PAPER = { x: -22, y: -14, w: 1760, h: 1070 }
/** Where the tyres stand, in the bike's own measure. */
const GROUND = 1002
/** The photo it was drawn from leaned a little. */
const LEVEL = (-2.2 * Math.PI) / 180
const RIM = 262
const LAMP_GLASS = new Path2D('M1362 257Q1410 256 1437 269Q1456 297 1460 324Q1458 356 1444 382L1433 377Q1423 340 1407 314Q1391 280 1362 257Z')
const STOP_GLASS = new Path2D('M168 236L206 240L214 256L178 262Z')
/** One street lamp after another in his visor. */
const LAMP_GAP = 620

/** The lamp and the tail light, in the ride's units from the middle of the rear tyre's foot. */
export const LAMP = { x: (1452 - REAR.x) * BIKE, y: (300 - GROUND) * BIKE }
export const STOP = { x: (176 - REAR.x) * BIKE, y: (248 - GROUND) * BIKE }
export const PIPE = { x: (158 - REAR.x) * BIKE, y: (632 - GROUND) * BIKE }
/** How far it reaches behind and ahead of that point. */
export const REACH = { back: (REAR.x + 10) * BIKE, front: (1720 - REAR.x) * BIKE }

export interface Pose {
  /** How far it has rolled, in the ride's units. */
  rolled: number
  /** 0 standing, 1 flat out. */
  speed: number
  /** -1 on the brakes, 1 throttle wide open. */
  pull: number
  /** Nose up, in radians. */
  pitch: number
  /** A foot on the ground. */
  standing: boolean
  lights: boolean
  braking: boolean
  /** Seconds, for whatever flaps and shakes. */
  time: number
}

// Its own colours for the road; on the page they come from street.css.
const INKS = `<style>.bk-lamp{fill:#fff3c4}.bk-stop{fill:#ff4a35}</style>`

/** An svg on the page as a picture. */
async function picture(svg: SVGSVGElement, w: number, h: number) {
  const { x, y } = PAPER
  const markup = new XMLSerializer()
    .serializeToString(svg)
    .replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${PAPER.w} ${PAPER.h}">${INKS}`)
  const img = new Image()
  img.src = `data:image/svg+xml,${encodeURIComponent(markup)}`
  await img.decode()
  const out = blank(w, h)
  out.getContext('2d')!.drawImage(img, 0, 0, w, h)
  return out
}

/** A wheel cut out of its sheet, sharp, and as the eye sees it when it is spinning. */
function cutWheel(sheet: HTMLCanvasElement, hub: { x: number; y: number }, per: number) {
  const size = Math.ceil(RIM * 2 * per)
  const sharp = blank(size, size)
  sharp.getContext('2d')!.drawImage(sheet, -(hub.x - RIM - PAPER.x) * per, -(hub.y - RIM - PAPER.y) * per)
  const spun = blank(size, size)
  const c = spun.getContext('2d')!
  const turns = 40
  for (let i = 0; i < turns; i++) {
    c.setTransform(1, 0, 0, 1, size / 2, size / 2)
    c.rotate((i / turns) * Math.PI * 2)
    c.globalAlpha = 1 / (i + 1)
    c.drawImage(sharp, -size / 2, -size / 2)
  }
  return { sharp, spun }
}

/** The bike and the man on it, ready for the road. `sheets` are the drawings from BikeInParts. */
export async function buildBike(sheets: SVGSVGElement[], perUnit: number) {
  const per = perUnit * BIKE
  const w = Math.ceil(PAPER.w * per)
  const h = Math.ceil(PAPER.h * per)
  const [behind, rear, front, body] = await Promise.all(sheets.map((s) => picture(s, w, h)))
  const wheels = [
    { hub: REAR, ...cutWheel(rear, REAR, per) },
    { hub: FRONT, ...cutWheel(front, FRONT, per) },
  ]
  const cut = (d: Drawing) => raster(d, per)
  const man = {
    riding: cut(legRiding),
    standing: cut(legStanding),
    back: cut(back),
    head: cut(head),
    upper: cut(upperArm),
    fore: cut(foreArm),
  }

  return {
    drop() {
      for (const sheet of [behind, rear, front, body, ...wheels.flatMap((w) => [w.sharp, w.spun]), ...Object.values(man).map((s) => s.img)]) sheet.width = 0
    },
    /** Draws it with its rear tyre's foot on 0 0, in the ride's units. */
    draw(c: CanvasRenderingContext2D, pose: Pose) {
      const { time, speed } = pose
      const put = (s: Sprite) => c.drawImage(s.img, s.x, s.y, s.w, s.h)
      const about = (p: { x: number; y: number }, turn: number, what: () => void) => {
        c.save()
        c.translate(p.x, p.y)
        c.rotate(turn)
        c.translate(-p.x, -p.y)
        what()
        c.restore()
      }
      const shake = Math.sin(time * 61) * (0.8 + speed * 1.2)

      c.save()
      c.rotate(-pose.pitch)
      c.scale(BIKE, BIKE)
      c.translate(-REAR.x, -GROUND)
      about({ x: REAR.x, y: GROUND }, LEVEL, () => {
        c.drawImage(behind, PAPER.x, PAPER.y + shake * 0.5, PAPER.w, PAPER.h)
        for (const { hub, sharp, spun } of wheels) {
          const turn = pose.rolled / (RIM * BIKE)
          const smear = Math.min(1, Math.max(0, (speed - 0.12) * 4))
          about(hub, turn, () => c.drawImage(sharp, hub.x - RIM, hub.y - RIM, RIM * 2, RIM * 2))
          if (smear) {
            c.globalAlpha = smear
            c.drawImage(spun, hub.x - RIM, hub.y - RIM, RIM * 2, RIM * 2)
            c.globalAlpha = 1
          }
        }
        c.drawImage(body, PAPER.x, PAPER.y + shake * 0.5, PAPER.w, PAPER.h)
        if (!pose.lights) {
          c.fillStyle = '#4a4d5b'
          c.fill(LAMP_GLASS)
        }
        if (pose.braking) {
          c.fillStyle = '#ff9d86'
          c.fill(STOP_GLASS)
        }
      })

      // The man: he folds in over the tank as it pulls, and sits up on the brakes.
      const lean = pose.standing ? -0.16 : speed * 0.2 + pose.pull * 0.05
      const turn = lean + Math.sin(time * 1.9) * 0.008 * (1 - speed)
      const swing = (p: { x: number; y: number }) => {
        const [x, y] = [p.x - HIP.x, p.y - HIP.y]
        const [s, k] = [Math.sin(turn), Math.cos(turn)]
        return { x: HIP.x + x * k - y * s, y: HIP.y + x * s + y * k }
      }
      tails(c, swing(HEM), swing(STRAP), time, speed)
      put(pose.standing ? man.standing : man.riding)
      about(HIP, turn, () => {
        put(man.back)
        // He looks where he is going, however low he is.
        about(NECK, -turn * 0.8 + Math.sin(time * 2.3) * 0.012 + shake * 0.002, () => {
          put(man.head)
          if (speed > 0.05) gleam(c, ((pose.rolled + LAMP_GAP * 0.8) % LAMP_GAP) / LAMP_GAP)
        })
      })
      // The arm finds the bar wherever the shoulder has gone.
      const s = swing(SHOULDER)
      const reach = Math.hypot(GRIP.x - s.x, GRIP.y - s.y)
      const far = Math.min(reach, UPPER + FORE - 6)
      const base = Math.atan2(GRIP.y - s.y, GRIP.x - s.x)
      const bend = Math.acos((UPPER ** 2 + far ** 2 - FORE ** 2) / (2 * UPPER * far))
      const elbow = { x: s.x + Math.cos(base + bend) * UPPER, y: s.y + Math.sin(base + bend) * UPPER }
      const limb = (from: { x: number; y: number }, to: number, part: Sprite) => {
        c.save()
        c.translate(from.x, from.y)
        c.rotate(to)
        put(part)
        c.restore()
      }
      limb(s, base + bend, man.upper)
      limb(elbow, Math.atan2(GRIP.y - elbow.y, GRIP.x - elbow.x), man.fore)
      c.restore()
    },
  }
}

export type BikeOnRoad = Awaited<ReturnType<typeof buildBike>>
