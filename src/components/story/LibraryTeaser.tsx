import { motion, useReducedMotion } from 'framer-motion'
import { TbArrowUpRight, TbBooks } from 'react-icons/tb'
import { projects, SHELF_BOARDS } from '../../data/projects'
import { Shelf } from '../sections/bookshelf/Shelf'
import { appleEase } from '../../lib/motion'

/** The first board of the library, as a still you can look at but not touch; the whole shelf has its own page. */
const PEEK = SHELF_BOARDS[0]
  .map((category) => ({ category, projects: projects.filter((p) => p.category === category) }))
  .filter((group) => group.projects.length > 0)

const noop = () => {}

/**
 * The library beat at the end of the projects chapter: a peek at the bookshelf, every project as
 * a book, with the way into the full library page.
 */
export function LibraryTeaser() {
  const reduced = useReducedMotion() ?? false
  return (
    <section aria-labelledby="library-teaser-title" className="w-full px-6 pb-28 pt-6 md:px-16">
      <motion.div
        className="library-teaser group relative mx-auto block max-w-5xl"
        initial={reduced ? false : { opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease: appleEase }}
      >
        <div className="library-teaser-head">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted">
              <span className="text-accent">the library</span> / {projects.length} books
            </p>
            <h3 id="library-teaser-title" className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink md:text-3xl">
              Every project, as a book on a shelf.
            </h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              Spines by kind of work: open source, games, offline-first apps, native and the early experiments. Pull one out
              to read its story.
            </p>
          </div>
          {/* The link covers the whole card, so the peek is a way in too. */}
          <a href="/library/" className="library-teaser-cta">
            <TbBooks aria-hidden className="h-4 w-4" />
            Open the library
            <TbArrowUpRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>
        <div className="library-teaser-peek" aria-hidden inert>
          <Shelf groups={PEEK} tech={null} openId={null} reduced={reduced} onOpen={noop} />
        </div>
      </motion.div>
    </section>
  )
}
