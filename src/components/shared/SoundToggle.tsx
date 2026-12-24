import { toggleSound, useMuted } from '../../lib/sound'

/** A speaker, and when the site is muted, a strip of the board's red tape stuck across it. */
export function Speaker({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" className="snd" data-muted={muted || undefined} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h2l3.5-4.3A.8.8 0 0 1 11 5.2v13.6a.8.8 0 0 1-1.5.5Z" />
        <path className="snd-wave" d="M15 8.5a5 5 0 0 1 0 7" />
        <path className="snd-wave" d="M17.7 5.5a9 9 0 0 1 0 13" />
      </g>
      <g className="snd-tape">
        <path d="M-1.5 9.2L25.2 9.1L24.3 10.9L25.6 12.3L24.5 14.9L-1.2 14.8L-.2 13.2L-1.6 11.8Z" fill="#c3161c" stroke="#0b0a0d" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M1.5 10.9H20" stroke="#ff6a5a" strokeWidth="1" strokeLinecap="round" opacity=".8" />
      </g>
    </svg>
  )
}

export function SoundToggle() {
  const muted = useMuted()
  return (
    <button
      type="button"
      aria-label={muted ? 'Turn the sound on' : 'Turn the sound off'}
      data-cursor={muted ? 'sound on' : 'sound off'}
      onClick={toggleSound}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-ink transition-transform active:scale-90 [@media(hover:hover)]:hover:scale-110"
    >
      <Speaker muted={muted} />
    </button>
  )
}
