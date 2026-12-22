import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { TbX } from 'react-icons/tb'
import { projects, SHELF_LABELS, SHELF_ORDER, SHELF_SLUGS, type ShelfCategory } from '../../data/projects'
import { SectionHeading } from '../shared/SectionHeading'
import { Bookshelf } from './bookshelf/Bookshelf'
import { Pinboard } from './pinboard/Pinboard'
import { fadeUp, viewportOnce, withMotionPreference } from '../../lib/motion'
import { usesTech } from '../../lib/tech'
import { useUi } from '../../lib/ui'

const SHELF_COUNTS = Object.fromEntries(
  SHELF_ORDER.map((c) => [c, projects.filter((p) => p.category === c).length]),
) as Record<ShelfCategory, number>

const CHIP_BASE =
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[0.7rem] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2'

export function Projects() {
  const reduced = useReducedMotion()
  const tech = useUi((s) => s.tech)
  const { setTech } = useUi.getState()
  const [shelf, setShelf] = useState<ShelfCategory | null>(null)
  const onShelf = shelf ? projects.filter((p) => p.category === shelf) : projects
  const matching = onShelf.filter((p) => usesTech(p, tech)).length

  return (
    <section id="projects" className="w-full px-6 py-24 md:px-16">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-4">
          <SectionHeading tag="Projects" index={4} kicker="// the library: every app, game and tool I've made" />

          {/* Same voice as the Skills readout: the section reports its own state like a shell would. */}
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted md:text-sm" aria-live="polite">
            {tech ? (
              <>
                <span>
                  <span className="text-accent">$</span> grep -l <span className="text-ink">"{tech}"</span> ~/library{' '}
                  <span className="text-accent">→</span> {matching} of {onShelf.length}
                </span>
                <button
                  type="button"
                  onClick={() => setTech(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <TbX size={12} aria-hidden />
                  clear
                </button>
              </>
            ) : (
              <span>
                <span className="text-accent">$</span> ls ~/library{shelf ? `/${SHELF_SLUGS[shelf]}` : ''}{' '}
                <span className="text-accent">→</span> {onShelf.length} {onShelf.length === 1 ? 'book' : 'books'}
              </span>
            )}
          </p>
        </div>

        <motion.div
          role="group"
          aria-label="Library shelves"
          className="thin-scrollbar -mx-1 flex w-full gap-2 overflow-x-auto px-1 pb-1"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={withMotionPreference(fadeUp, reduced)}
        >
          <button
            type="button"
            aria-pressed={shelf === null}
            onClick={() => setShelf(null)}
            className={`${CHIP_BASE} ${shelf === null ? 'border-accent text-ink' : 'border-border text-muted hover:text-ink'}`}
          >
            <span className="text-accent">~/</span>all
            <span className="tabular-nums text-muted/70">{String(projects.length).padStart(2, '0')}</span>
          </button>
          {SHELF_ORDER.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={shelf === c}
              title={SHELF_LABELS[c]}
              onClick={() => setShelf((current) => (current === c ? null : c))}
              className={`${CHIP_BASE} ${shelf === c ? 'border-accent text-ink' : 'border-border text-muted hover:text-ink'}`}
            >
              <span className="text-accent">~/</span>
              {SHELF_SLUGS[c]}
              <span className="tabular-nums text-muted/70">{String(SHELF_COUNTS[c]).padStart(2, '0')}</span>
            </button>
          ))}
        </motion.div>

        <div className="mt-4 w-full">
          {/* Remount per shelf so each board picks its own first book to turn out. */}
          <Bookshelf key={shelf ?? 'all'} projects={onShelf} tech={tech} />
        </div>

        <div className="mt-20 w-full">
          <Pinboard />
        </div>
      </div>
    </section>
  )
}
