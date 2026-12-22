import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { TbBrandGithub, TbX } from 'react-icons/tb'
import type { Project } from '../../../data/projects'
import { SHELF_LABELS } from '../../../data/projects'
import { useLockBodyScroll } from '../../../hooks/useLockBodyScroll'
import { Chip } from '../../shared/Chip'
import { CtaLink } from '../../shared/CtaLink'
import { CaseStudy } from '../../shared/CaseStudy'
import { ImageSlideshow } from '../../shared/ImageSlideshow'
import { iosSpring } from '../../../lib/motion'
import { BookBlock, Dust, TurningParts } from './BookParts'
import { clothOf, fileNumber } from './geometry'
import { BOOK_FULL } from './speed'
import { useBookMotion, type Phase } from './useBookMotion'
import './OpenBook.css'

interface OpenBookProps {
  project: Project
  onClose: () => void
  /** Called as the book starts to shut, before `onClose`, so the shelf can make room for it again. */
  onClosing?: () => void
  /** False when opened from somewhere other than its spine, such as a photo on the evidence board. */
  fromShelf?: boolean
}

/** The button that opened this book: its cover on the shelf, or its photo on a board. */
function findOrigin(name: string, fromShelf: boolean): HTMLElement | null {
  const buttons = document.querySelectorAll<HTMLElement>(`button[aria-label="${CSS.escape(`Open ${name}`)}"]`)
  return [...buttons].find((el) => 'spineW' in el.dataset === fromShelf) ?? null
}

/**
 * How much paper a device turns. The memory goes on leaves, not on strips, so every device gets
 * enough strips for a page to curl. Phones are only called weak under four cores: many good ones
 * report exactly four.
 */
function pageBudget() {
  const { hardwareConcurrency: cores = 8, deviceMemory: memory = 8 } = navigator as Navigator & { deviceMemory?: number }
  const wide = matchMedia('(min-width: 768px)').matches
  const weak = !BOOK_FULL && (memory <= 4 || cores < (wide ? 5 : 4))
  if (wide) return weak ? { leaves: 3, strips: 4, smooth: false, dust: false } : { leaves: 4, strips: 4, smooth: true, dust: true }
  return weak ? { leaves: 2, strips: 4, smooth: false, dust: false } : { leaves: 3, strips: 4, smooth: false, dust: true }
}

/**
 * A project, as a book. It comes off the shelf (or its photo comes off the evidence board and
 * turns over), opens on the desk under the lamp, and its pages are printed as they land. The
 * dialog and all its text are in the document from the first frame; only the look of it is late.
 */
export function OpenBook({ project, onClose, onClosing, fromShelf = true }: OpenBookProps) {
  const reduced = useReducedMotion() ?? false
  const [phase, setPhase] = useState<Phase>(reduced ? 'open' : 'opening')
  const [{ leaves, strips, smooth, dust }] = useState(pageBudget)
  const [origin] = useState(() => findOrigin(project.name, fromShelf))
  const [shot, setShot] = useState(0)
  const titleId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const bookRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  const moving = phase !== 'open'
  const shots = project.images.length
  const caption = project.captions?.[project.images[shot]]

  useLockBodyScroll(true)
  const hurry = useBookMotion(rootRef, bookRef, {
    phase,
    leaves,
    strips,
    findOrigin: () => origin,
    onOpened: () => setPhase('open'),
    onClosed: onClose,
  })

  // While the book is out its slot is empty, and it gets the focus back when the book does.
  useLayoutEffect(() => {
    if (origin && !reduced) origin.style.visibility = 'hidden'
    closeBtnRef.current?.focus({ preventScroll: true })
    return () => {
      if (!origin) return
      origin.style.visibility = ''
      origin.focus({ preventScroll: true })
    }
  }, [origin, reduced])

  // The pointer is still over whatever was clicked, so its cursor label would hang over the book.
  useEffect(() => {
    rootRef.current?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
  }, [])

  function close() {
    if (reduced) return onClose()
    if (phase === 'closing') return
    onClosing?.()
    setPhase('closing')
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape') return close()
    if (moving) {
      if (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return
      // The key that opened the book may still be held down, and Close already has the focus.
      if (e.key === 'Enter' || e.key === ' ') e.preventDefault()
      if (!e.repeat) hurry()
      return
    }
    if (e.key === 'ArrowRight') setShot((i) => (i + 1) % shots)
    if (e.key === 'ArrowLeft') setShot((i) => (i - 1 + shots) % shots)
  })
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e)
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])

  // In the body, because the board's section is a layer of its own that sits under the site's header.
  return createPortal(
    <motion.div
      ref={rootRef}
      className={`ob-overlay ${moving ? 'is-moving' : ''}`}
      style={{ '--cloth': clothOf(project.name).color, '--strips': strips } as CSSProperties}
      initial={reduced ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      exit={reduced ? { opacity: 0 } : undefined}
      transition={{ duration: 0.15 }}
      // A second click must not take the focus off Close while the book is still moving.
      onMouseDown={(e) => moving && e.preventDefault()}
      onClickCapture={(e) => {
        if (!moving || closeBtnRef.current?.contains(e.target as Node)) return
        e.preventDefault()
        e.stopPropagation()
        hurry()
      }}
    >
      <div aria-hidden data-part="backdrop" className="ob-backdrop" onClick={close} />
      <div aria-hidden data-part="lamp" className="ob-lamp" />
      <div aria-hidden data-part="shadow" className="ob-shadow" />

      <div ref={bookRef} role="dialog" aria-modal="true" aria-labelledby={titleId} data-part="book" className="ob-book">
        {moving && <BookBlock project={project} snapshot={fromShelf ? null : (origin?.querySelector('img')?.src ?? project.images[0])} />}

        <div aria-hidden data-part="left" className="ob-left">
          <div className="ob-board" />
          <div className="ob-paper" />
        </div>
        <div aria-hidden className="ob-right">
          <div className="ob-board" />
          <div className="ob-paper" />
        </div>

        <div className="ob-pages thin-scrollbar">
          <section className="ob-page ob-page-left thin-scrollbar">
            <header className="ob-head">
              <p className="ob-stamp" data-ink="stamp" data-at="l 60 260">
                <span>File {fileNumber(project)}</span> · <span>{SHELF_LABELS[project.category]}</span>
              </p>
              <div className="mt-4 flex items-center gap-4">
                {project.logoSrc && (
                  <img
                    src={project.logoSrc}
                    alt=""
                    data-ink="rise"
                    data-at="l 0 0"
                    className="h-12 w-12 flex-none rounded-full bg-white object-contain p-1 ring-1 ring-border"
                  />
                )}
                <h2 id={titleId} className="ob-title min-w-0" data-ink="print" data-at="l 0 0">
                  {project.name}
                </h2>
              </div>
            </header>

            <div className="ob-words">
              <div data-ink="rise" data-at="l 110 220">
                {project.descriptionIsHtml ? (
                  <p className="rich-text mt-5 text-muted" dangerouslySetInnerHTML={{ __html: project.description }} />
                ) : (
                  <p className="mt-5 text-muted">{project.description}</p>
                )}
              </div>

              {project.tech.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {project.tech.map((t, i) => (
                    <span key={t} data-ink="rise" data-at={`l ${Math.min(190, 150 + i * 12)} ${270 + i * 16}`}>
                      <Chip>{t}</Chip>
                    </span>
                  ))}
                </div>
              )}

              <div data-ink="rise" data-at="l 200 380" className="mt-6 flex flex-wrap items-center gap-3">
                {project.githubUrl && (
                  <motion.a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${project.name} on GitHub`}
                    whileHover={{ scale: 1.1, rotate: -6 }}
                    whileTap={{ scale: 0.92 }}
                    transition={iosSpring}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-ink pointer-coarse:h-11 pointer-coarse:w-11 transition-colors hover:border-accent hover:text-accent"
                  >
                    <TbBrandGithub size={18} />
                  </motion.a>
                )}
                {project.liveUrl && <CtaLink href={project.liveUrl} className="ob-cta">Live view</CtaLink>}
                {project.status && <Chip variant="accent">● {project.status}</Chip>}
                {project.openSource && <Chip>Open Source</Chip>}
              </div>
            </div>
          </section>

          <section className="ob-page ob-page-right thin-scrollbar">
            <div className={`ob-photo ${project.variant === 'app' ? 'ob-photo-tall' : ''}`} data-ink="photo" data-at="r 20 90">
              <span aria-hidden className="ob-tape" data-ink="tape" data-at="r 330 400" />
              <span aria-hidden className="ob-tape" data-ink="tape" data-at="r 410 480" />
              <div
                data-cursor="zoom"
                className={
                  project.variant === 'app'
                    ? 'relative mx-auto aspect-[9/19] h-[min(60vh,560px)] overflow-hidden rounded-[2rem] border-4 border-black/80 bg-black md:h-[min(50vh,430px)]'
                    : 'relative aspect-video w-full overflow-hidden rounded-[2px] bg-black'
                }
              >
                <ImageSlideshow
                  images={project.images}
                  alt={caption?.alt ?? `${project.name} preview`}
                  fit="contain"
                  index={shot}
                  onIndexChange={setShot}
                  autoplay={false}
                  showDots={false}
                />
              </div>

              {caption && <p className="ob-caption">{caption.text}</p>}

              <div className="mt-2 flex items-center justify-between gap-3 text-xs">
                <span className="tabular-nums">
                  {shot + 1} / {shots}
                </span>
                <span className="pointer-coarse:hidden">Click image to enlarge{shots > 1 && ' · ← → to browse'}</span>
                <span className="hidden pointer-coarse:inline">Tap image to enlarge</span>
              </div>

              {shots > 1 && (
                <div className="thin-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
                  {project.images.map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setShot(i)}
                      aria-label={`Show screen ${i + 1}`}
                      aria-current={i === shot}
                      className={`shrink-0 overflow-hidden rounded-[3px] border-2 bg-black transition-all ${
                        project.variant === 'app' ? 'aspect-[9/19] w-12' : 'aspect-video w-20'
                      } ${i === shot ? 'border-accent opacity-100' : 'border-transparent opacity-60 hover:opacity-90'}`}
                    >
                      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="ob-case mt-7">
              {project.caseStudy ? (
                <CaseStudy caseStudy={project.caseStudy} />
              ) : (
                <p data-ink="rise" data-at="r 320 460" className="text-sm italic text-muted">
                  No case study written up for this one yet.
                </p>
              )}
            </div>
          </section>
        </div>

        <div aria-hidden data-part="ribbon" className="ob-ribbon" />

        <button
          ref={closeBtnRef}
          type="button"
          onClick={close}
          aria-label="Close book"
          className="ob-close flex h-11 w-11 items-center justify-center rounded-full border border-[#4a301242] bg-[#f7efdd] text-[#1f1810] transition-colors hover:border-[#1f1810] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1f1810] focus-visible:outline-offset-2"
        >
          <TbX size={20} />
        </button>

        {moving && <TurningParts project={project} leaves={leaves} strips={strips} smooth={smooth} />}
      </div>

      {moving && dust && <Dust />}
    </motion.div>,
    document.body,
  )
}
