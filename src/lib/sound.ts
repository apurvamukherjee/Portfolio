import { useSyncExternalStore } from 'react'

/**
 * The one way out for every sound on the site. All of it is made on the spot with Web Audio, so there
 * are no files, and nothing plays before a press: browsers don't allow it, and nobody wants it.
 */

const STORAGE_KEY = 'portfolio-sound'
const LEVEL = 0.7

let ctx: AudioContext | null = null
let out: GainNode | null = null

let muted = (() => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'off'
  } catch {
    return false
  }
})()
const listeners = new Set<() => void>()

/** Null where sound can't be made at all; everything that calls it carries on without. */
export function audio(): { ctx: AudioContext; out: GainNode } | null {
  try {
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createGain()
      out.gain.value = muted ? 0 : LEVEL
      const soft = ctx.createDynamicsCompressor()
      out.connect(soft).connect(ctx.destination)
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    return { ctx, out: out! }
  } catch {
    return null
  }
}

export function noise(c: BaseAudioContext, seconds: number, brown = false) {
  const buffer = c.createBuffer(1, Math.round(c.sampleRate * seconds), c.sampleRate)
  const d = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    d[i] = brown ? last * 3.5 : white
  }
  return buffer
}

/** A small mechanical click: number wheels, the torch switch, tape keys. */
export function tap(pitch = 2600, level = 0.2) {
  const a = audio()
  if (!a) return
  const src = a.ctx.createBufferSource()
  src.buffer = noise(a.ctx, 0.03)
  const band = a.ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = pitch
  band.Q.value = 2
  const g = a.ctx.createGain()
  const t = a.ctx.currentTime
  g.gain.setValueAtTime(level, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.03)
  src.connect(band).connect(g).connect(a.out)
  src.start()
}

export const isMuted = () => muted

/** Remembered for the next visit. Whatever is running goes quiet, or comes back, without starting over. */
export function setMuted(next: boolean) {
  muted = next
  if (ctx && out) out.gain.setTargetAtTime(next ? 0 : LEVEL, ctx.currentTime, 0.03)
  try {
    localStorage.setItem(STORAGE_KEY, next ? 'off' : 'on')
  } catch {
    // Storage is blocked: the choice still holds for this visit.
  }
  listeners.forEach((l) => l())
}

export function toggleSound() {
  setMuted(!muted)
  // Coming back on is the one switch that can answer in kind.
  if (!muted) tap()
}

export function onMuted(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useMuted = () => useSyncExternalStore(onMuted, isMuted, () => false)
