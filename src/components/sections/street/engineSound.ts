import { audio } from '../../../lib/sound'
import superbike from './superbike.mp3'

/**
 * A real superbike: a Kawasaki Ninja ZX-6R, an inline four that revs to 14,000. The start and the idle
 * are "KawasakiZX6RStart.wav" by Sclolex (freesound.org/s/211668), the revs "Kawasaki Ninja Burnout" by
 * Hurry_Joe33 (freesound.org/s/428191), the starter motor martian's Honda Hornet 600 (freesound.org/s/181161)
 * and the pops the backfires in mudflea2's "Large backfiring motorbike" (freesound.org/s/705363). All four
 * were given to the public domain (CC0). They are cut into one file, and these are the places in it, in seconds.
 */
export const RUN = {
  /** The starter lets go and it fires. */
  catches: 0.72,
  /** The throttle shuts after each of the first four revs: that is when flame comes out. */
  shuts: [1.12, 2.91, 4.27, 7.45],
  /** The last of them holds it against the limiter from here. */
  limiter: 6.95,
  /** Down again, and nothing more happens by itself. */
  settled: 9,
}
/** The idle, which goes round. Both ends have the same few turns of the engine, to the sample, so the seam can't be heard. */
export const IDLE = [12.93898, 18.59304]
/** Three revs from idle and back to it: where each begins and ends, and where the throttle shuts. */
const REVS = [
  [18.954, 20.272, 0.223],
  [20.522, 22.142, 0.26],
  [22.392, 24.328, 0.303],
]
export const POPS = [24.578, 25.378, 26.178, 26.978]
export const POP_S = 0.55
/** How long an idle takes to give way to a rev, and to come back. */
const HANDOVER_S = 0.05
const LEVEL = 0.52
/** It may idle for minutes, so once the first show is over it steps back a little. */
const EASED = 0.55

let recording: Promise<AudioBuffer | null> | null = null

/** Fetched while the bike is still a screen away, and unpacked off the main thread, so the press finds it ready. */
export function fetchEngine() {
  recording ??= fetch(superbike)
    .then((file) => file.arrayBuffer())
    // An AudioContext may only be made in a press. This one never plays: it only unpacks.
    .then((bytes) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes))
    .catch(() => {
      recording = null
      return null
    })
  return recording
}

export interface Engine {
  /** One pop out of the pipe, now. `power` is 1 for an ordinary one. */
  crack: (power: number) => void
  /** Opens the throttle for a moment and answers when it shuts, in ms from now; null while it is busy. */
  rev: () => number | null
  stop: () => void
}

/** Turns the key. `onTurn` is called when the starter is heard, or at once where there is no sound to wait for. */
export function startEngine(onTurn: (engine: Engine) => void): () => void {
  const a = audio()
  let over = false
  let off = () => {}
  const silent: Engine = { crack() {}, rev: () => null, stop() {} }
  // The sound is asked for in the press itself, and what comes after may take its time.
  void (a ? fetchEngine() : Promise.resolve(null)).then((buffer) => {
    if (over) return
    const engine = a && buffer ? run(a.ctx, a.out, buffer) : silent
    off = engine.stop
    onTurn(engine)
  })
  return () => {
    over = true
    off()
  }
}

function run(c: AudioContext, out: AudioNode, buffer: AudioBuffer): Engine {
  const began = c.currentTime + 0.02
  const bus = c.createGain()
  bus.gain.value = LEVEL
  bus.connect(out)
  // The engine goes through the pipe, so that switching off can close it. The pops don't.
  const pipe = c.createBiquadFilter()
  pipe.type = 'lowpass'
  pipe.frequency.value = 16000
  pipe.connect(bus)

  const turning = new Set<AudioBufferSourceNode>()
  const piece = (into: AudioNode, at: number, from: number, length?: number) => {
    const src = c.createBufferSource()
    src.buffer = buffer
    src.connect(into)
    src.start(at, from, length)
    return src
  }

  const idling = c.createGain()
  idling.connect(pipe)
  idling.gain.setValueAtTime(1, began + RUN.settled - 1)
  idling.gain.linearRampToValueAtTime(EASED, began + RUN.settled + 1)
  const main = piece(idling, began, 0)
  main.loopStart = IDLE[0]
  main.loopEnd = IDLE[1]
  main.loop = true
  turning.add(main)

  let busyUntil = began + RUN.settled + 1
  let last = -1
  let over = false

  return {
    crack(power) {
      // With the sound still held back by the browser, the pops would pile up and all go off at once.
      if (over || c.state !== 'running') return
      const level = c.createGain()
      level.gain.value = 0.85 * power
      level.connect(bus)
      const src = piece(level, c.currentTime, POPS[Math.floor(Math.random() * POPS.length)], POP_S)
      src.playbackRate.value = 0.88 + Math.random() * 0.26
    },
    rev() {
      const now = c.currentTime
      if (over || c.state !== 'running' || now < busyUntil) return null
      const pick = (last + 1 + Math.floor(Math.random() * (REVS.length - 1))) % REVS.length
      last = pick
      const [from, to, shuts] = REVS[pick]
      const end = now + to - from
      const level = c.createGain()
      level.connect(pipe)
      level.gain.setValueAtTime(0, now)
      level.gain.linearRampToValueAtTime(EASED, now + HANDOVER_S)
      level.gain.linearRampToValueAtTime(1, now + shuts)
      level.gain.linearRampToValueAtTime(EASED, end - 3 * HANDOVER_S)
      level.gain.linearRampToValueAtTime(0, end)
      idling.gain.setValueAtTime(EASED, now)
      idling.gain.linearRampToValueAtTime(0, now + HANDOVER_S)
      idling.gain.setValueAtTime(0, end - 3 * HANDOVER_S)
      idling.gain.linearRampToValueAtTime(EASED, end)
      const src = piece(level, now, from, to - from)
      turning.add(src)
      src.onended = () => turning.delete(src)
      busyUntil = end + 0.1
      return shuts * 1000
    },
    stop() {
      if (over) return
      over = true
      const now = c.currentTime
      // No more sparks: it goes dull at once, runs down over a few turns and is still.
      pipe.frequency.setValueAtTime(3500, now)
      pipe.frequency.exponentialRampToValueAtTime(260, now + 0.45)
      bus.gain.setValueAtTime(LEVEL, now)
      bus.gain.linearRampToValueAtTime(LEVEL * 0.6, now + 0.12)
      bus.gain.linearRampToValueAtTime(0, now + 0.75)
      for (const src of turning) {
        src.playbackRate.setValueAtTime(1, now)
        src.playbackRate.linearRampToValueAtTime(0.32, now + 0.75)
        src.stop(now + 0.8)
      }
      window.setTimeout(() => bus.disconnect(), 1000)
    },
  }
}
