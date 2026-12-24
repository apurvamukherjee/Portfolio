import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { TbArrowUpRight, TbBook2, TbPlayerTrackNext, TbPlayerTrackPrev } from 'react-icons/tb'
import { projectBlurb, SHELF_LABELS, type Project } from '../../../data/projects'
import { appleEase } from '../../../lib/motion'
import { Foil } from './Foil'
import { callNumber, clothOf } from './geometry'

const FRAME_MS = 3400
/** Wait this long on a book before running the film to it, so brushing along a shelf loads nothing. */
const SETTLE_MS = 170
const TECH_SHOWN = 5

/** What goes on the film: one screen at a time, or three phone screens side by side. */
function framesOf(project: Project): string[][] {
  const { images } = project
  if (project.variant !== 'app') return images.map((src) => [src])
  if (images.length <= 3) return [images]
  return images.map((_, i) => [images[i], images[(i + 1) % images.length], images[(i + 2) % images.length]])
}

interface ReaderProps {
  project: Project
  reduced: boolean
  /** Runs along to the next or previous file. Left out when there is only one. */
  onStep?: (by: 1 | -1) => void
  onRead: () => void
}

/**
 * The film reader: the machine every archive has in a corner. It shows whichever book was last
 * touched, and runs through its pictures by itself while you look.
 */
export function Reader({ project: wanted, reduced, onStep, onRead }: ReaderProps) {
  const root = useRef<HTMLDivElement>(null)
  const inView = useInView(root, { amount: 0.35 })
  const [project, setProject] = useState(wanted)
  const [frame, setFrame] = useState(0)
  /** Frames wound on since the page opened: the reels turn a notch for each. */
  const [wound, setWound] = useState(0)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (wanted === project) return
    const id = setTimeout(() => {
      setProject(wanted)
      setFrame(0)
      setWound((n) => n + 1)
    }, SETTLE_MS)
    return () => clearTimeout(id)
  }, [wanted, project])

  const frames = framesOf(project)
  const count = frames.length
  const shown = frames[Math.min(frame, count - 1)]
  const next = frames[(frame + 1) % count]

  useEffect(() => {
    if (!inView || held || reduced || count < 2) return
    // Fetched while the frame before it is up, so the film never runs onto a blank.
    for (const src of next) new Image().src = src
    const id = setTimeout(() => {
      if (document.hidden) return
      setFrame((f) => (f + 1) % count)
      setWound((n) => n + 1)
    }, FRAME_MS)
    return () => clearTimeout(id)
  }, [inView, held, reduced, count, next, wound])

  const [mark, number] = callNumber(project)

  return (
    <div
      ref={root}
      className="rd"
      style={{ '--cloth': clothOf(project.name).color, '--wound': wound } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <div className="rd-head" aria-hidden>
        <span className="rd-vents" />
        <span className="rd-badge">film reader</span>
        <span className="rd-lamp" />
      </div>

      <div className="rd-glass">
        <AnimatePresence initial={false}>
          <motion.div
            key={`${project.name}-${frame}`}
            className={`rd-frame ${project.variant === 'app' ? 'is-phones' : ''}`}
            initial={reduced ? { opacity: 0 } : { y: '100%' }}
            animate={reduced ? { opacity: 1 } : { y: '0%' }}
            exit={reduced ? { opacity: 0 } : { y: '-100%' }}
            transition={{ duration: reduced ? 0.2 : 0.55, ease: appleEase }}
          >
            {shown.map((src, i) => (
              <img key={src} src={src} alt={i ? '' : `${project.name}, screen ${frame + 1}`} loading="lazy" decoding="async" draggable={false} />
            ))}
          </motion.div>
        </AnimatePresence>
        <span aria-hidden className="rd-shine" />
      </div>

      <div className="rd-deck">
        <span aria-hidden className="rd-reel" />
        <div className="rd-knobs">
          {onStep && (
            <button type="button" className="rd-knob" aria-label="Previous file" onClick={() => onStep(-1)}>
              <TbPlayerTrackPrev aria-hidden />
            </button>
          )}
          <span className="rd-count" aria-hidden>
            {count > 1 ? `${frame + 1}/${count}` : '1/1'}
          </span>
          {onStep && (
            <button type="button" className="rd-knob" aria-label="Next file" onClick={() => onStep(1)}>
              <TbPlayerTrackNext aria-hidden />
            </button>
          )}
        </div>
        <span aria-hidden className="rd-reel" />
      </div>

      <div className="rd-card">
        <Foil name={project.name} className="rd-mark" />
        <p className="rd-call">
          {mark} {number} · {SHELF_LABELS[project.category]}
          {project.status && <span className="rd-status">in progress</span>}
        </p>
        <h3 className="rd-name">{project.name}</h3>
        <p className="rd-blurb">{projectBlurb(project)}</p>
        {project.tech.length > 0 && (
          <p className="rd-tech">
            {project.tech.slice(0, TECH_SHOWN).join(' · ')}
            {project.tech.length > TECH_SHOWN && ` · +${project.tech.length - TECH_SHOWN}`}
          </p>
        )}
        <div className="rd-go">
          <button type="button" className="rd-read" onClick={onRead} aria-label={`Read the file on ${project.name}`}>
            <TbBook2 aria-hidden /> Read the file
          </button>
          {project.liveUrl && (
            <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="rd-live" aria-label={`${project.name}, live`}>
              See it live <TbArrowUpRight aria-hidden />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
