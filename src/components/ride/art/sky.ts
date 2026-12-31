import { fade, INK, mix, seeded, type Drawing, type Pen } from '../pen'

/** The colours of one part of the night. Everything far away fades into `haze`. */
export interface Air {
  top: string
  mid: string
  low: string
  haze: string
}

export const lerpAir = (a: Air, b: Air, t: number): Air => ({
  top: mix(a.top, b.top, t),
  mid: mix(a.mid, b.mid, t),
  low: mix(a.low, b.low, t),
  haze: mix(a.haze, b.haze, t),
})

export const MOON_R = 92

export const moon: Drawing = {
  x: -330,
  y: -330,
  w: 660,
  h: 660,
  draw(p) {
    p.glow(0, 0, 320, '#e9d6ac', 0.5)
    p.fill(`M${-MOON_R - 26} 0a${MOON_R + 26} ${MOON_R + 26} 0 1 0 ${(MOON_R + 26) * 2} 0a${MOON_R + 26} ${MOON_R + 26} 0 1 0 ${-(MOON_R + 26) * 2} 0Z`, '#e9d6ac', 0.13)
    p.fill(`M${-MOON_R} 0a${MOON_R} ${MOON_R} 0 1 0 ${MOON_R * 2} 0a${MOON_R} ${MOON_R} 0 1 0 ${-MOON_R * 2} 0Z`, '#eedfb8')
    p.fill('M-58 -72C-20 -96 52 -84 78 -48C40 -66 -6 -64 -36 -40C-62 -20 -70 18 -58 58C-98 26 -98 -42 -58 -72Z', '#fff4d6', 0.7)
    p.fill('M-34 -30a17 14 0 1 0 34 0a17 14 0 1 0 -34 0ZM18 26a13 11 0 1 0 26 0a13 11 0 1 0 -26 0ZM-20 44a8 7 0 1 0 16 0a8 7 0 1 0 -16 0ZM34 -38a7 6 0 1 0 14 0a7 6 0 1 0 -14 0ZM-60 8a6 8 0 1 0 12 0a6 8 0 1 0 -12 0Z', '#cdb98a')
  },
}

/** Flat clouds with the city's light along their bellies. */
export const clouds: Drawing = {
  x: 0,
  y: -300,
  w: 2400,
  h: 330,
  draw(p) {
    const bank = (x: number, y: number, s: number, a: number) =>
      p.at(x, y, () => {
        p.fill('M0 40C-8 8 34 -12 66 -2C84 -44 150 -56 182 -26C214 -74 306 -70 330 -20C376 -40 438 -16 430 40Z', '#241a2f', a)
        p.fill('M0 40C-6 22 14 12 34 16C80 8 120 22 160 20C230 14 280 26 330 18C370 14 420 22 430 40Z', '#5b3040', a * 0.8)
        p.line('M4 40H428', '#c06a4a', 3, a * 0.55)
      }, s)
    bank(60, -60, 1, 0.95)
    bank(700, -170, 0.72, 0.7)
    bank(1090, -40, 1.25, 0.9)
    bank(1760, -150, 0.8, 0.75)
    bank(2010, -36, 0.7, 0.9)
    bank(420, -20, 0.6, 0.6)
  },
}

function lit(p: Pen, rand: () => number, x: number, top: number, w: number, base: number, cell: number, size: number, share: number) {
  const cols = Math.floor((w - 10) / cell)
  const pad = (w - cols * cell + cell - size) / 2
  let warm = ''
  let cold = ''
  for (let y = top + 12; y < base - 10; y += cell * 1.25)
    for (let i = 0; i < cols; i++) {
      const v = rand()
      if (v > share) continue
      const d = `M${(x + pad + i * cell).toFixed(1)} ${y.toFixed(1)}h${size}v${(size * 1.3).toFixed(1)}h${-size}Z`
      if (v < share * 0.18) cold += d
      else warm += d
    }
  p.fill(warm || 'M0 0', '#f2b25c', 0.72)
  p.fill(cold || 'M0 0', '#8fd0dc', 0.7)
}

/** The city a long way off: only its shape, and who is still up. */
export const farCity: Drawing = {
  x: 0,
  y: -330,
  w: 2400,
  h: 340,
  draw(p) {
    const rand = seeded(41)
    let x = 0
    while (x < 2400) {
      const w = Math.min(2400 - x, 40 + rand() * 60)
      const tall = rand() < 0.16
      const top = -(tall ? 210 + rand() * 90 : 70 + rand() * 90)
      p.fill(`M${x} 10V${top}H${x + w}V10Z`, '#2d2036')
      if (tall) p.fill(`M${x + w * 0.3} ${top}v-14h${w * 0.4}v14ZM${x + w * 0.48} ${top - 14}v-24h3v24Z`, '#2d2036')
      lit(p, rand, x, top, w, 0, 10, 4, 0.3)
      if (tall) p.glow(x + w * 0.48 + 1.5, top - 40, 9, '#ff3b2a', 1)
      x += w + (rand() < 0.4 ? rand() * 12 : 0)
    }
  },
}

/** Roofs across the way: tanks, aerials, stair heads, somebody's plants. */
export const roofs: Drawing = {
  x: 0,
  y: -420,
  w: 2100,
  h: 430,
  draw(p) {
    const rand = seeded(97)
    let x = 0
    while (x < 2100) {
      const w = Math.min(2100 - x, 90 + rand() * 120)
      const top = -(130 + rand() * 170)
      p.fill(`M${x} 10V${top}H${x + w}V10Z`, '#1c1526')
      p.line(`M${x + 2} ${top}H${x + w - 2}`, '#6b3f4a', 2.5, 0.8)
      lit(p, rand, x, top + 6, w, 0, 17, 8, 0.36)
      const what = rand()
      const at = x + w * (0.25 + rand() * 0.4)
      if (what < 0.36) {
        p.fill(`M${at} ${top}l3 -16h26l3 16h-4l-3 -12h-18l-3 12ZM${at + 2} ${top - 14}v-30c0 -10 28 -10 28 0v30Z`, '#15101d')
        p.line(`M${at + 7} ${top - 40}v22`, '#6b3f4a', 2)
      } else if (what < 0.6) p.line(`M${at} ${top}v-46m-12 8h24m-20 9h16m-12 9h8`, '#15101d', 2.6)
      else if (what < 0.8) p.fill(`M${at} ${top}v-34h34v34Zm8 -22v14h10v-14Z`, '#15101d')
      x += w
    }
  },
}

/** The far bank of the river, and what it leaves on the water. */
export const farBank: Drawing = {
  x: 0,
  y: -120,
  w: 2200,
  h: 250,
  draw(p) {
    const rand = seeded(7)
    let x = 0
    while (x < 2200) {
      const w = Math.min(2200 - x, 36 + rand() * 90)
      const chimney = rand() < 0.14
      const top = -(24 + rand() * 52)
      p.fill(`M${x} 2V${top}H${x + w}V2Z`, '#241a30')
      if (chimney) {
        p.fill(`M${x + w / 2 - 6} ${top}l3 -52h7l3 52Z`, '#241a30')
        p.glow(x + w / 2, top - 54, 8, '#ff3b2a')
      }
      lit(p, rand, x, top - 6, w, 4, 11, 4, 0.34)
      x += w
    }
    p.line('M0 1H2200', INK, 3)
    for (let i = 0; i < 130; i++) {
      const at = rand() * 2200
      const long = 10 + rand() * 80
      const warm = rand() < 0.78
      p.line(`M${at} ${8 + rand() * 6}v${long}`, warm ? '#ffb765' : '#8fd0dc', 2 + rand() * 3, 0.08 + rand() * 0.2)
    }
    p.fill('M0 2H2200V6H0Z', fade('#ffb765', 0.18))
  },
}
