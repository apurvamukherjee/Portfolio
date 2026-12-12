import { motion, useReducedMotion } from 'framer-motion'
import { TbArrowLeft, TbMoon, TbSun, TbX } from 'react-icons/tb'
import { projects } from '../../data/projects'
import { useTheme } from '../../hooks/useTheme'
import { appleEase } from '../../lib/motion'
import { usesTech } from '../../lib/tech'
import { useUi } from '../../lib/ui'
import { Bookshelf } from '../sections/bookshelf/Bookshelf'
import { CursorSpotlight } from '../shared/CursorSpotlight'

/**
 * The library: the full bookshelf, on a page of its own. Every project is a book, shelved by the
 * kind of work it is. It keeps the main site's look (the same theme, grain and red light) and
 * leads back into the story where it left off.
 */
export function LibraryPage() {
  const { theme, toggle } = useTheme()
  const reduced = useReducedMotion()
  const tech = useUi((s) => s.tech)
  const { setTech } = useUi.getState()
  const shown = projects.filter((p) => usesTech(p, tech)).length

  return (
    <>
      <CursorSpotlight />
      <div aria-hidden className="film-grain" />
      <div aria-hidden className="library-glow" />
      <header className="library-bar">
        <a href="/#projects" className="library-back group">
          <TbArrowLeft aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
          Back to the story
        </a>
        <button
          type="button"
          onClick={toggle}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="library-theme"
        >
          {theme === 'dark' ? <TbSun aria-hidden className="h-4 w-4" /> : <TbMoon aria-hidden className="h-4 w-4" />}
        </button>
      </header>

      <main className="relative w-full px-6 pb-28 pt-28 md:px-16 md:pt-32">
        <motion.div
          className="mx-auto flex max-w-5xl flex-col gap-4"
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: appleEase }}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted">
            <span className="text-accent">chapter 06</span> / the library
          </p>
          <h1 className="text-4xl font-semibold tracking-[-0.02em] text-gradient-accent md:text-6xl">{'</Library>'}</h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted">
            Every project I've built, as a book. They're shelved by kind of work, from open source to the early experiments.
            Turn a cover out to see it, then open it to read the story behind it.
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted md:text-sm" aria-live="polite">
            {tech ? (
              <>
                <span>
                  <span className="text-accent">$</span> grep -l <span className="text-ink">"{tech}"</span> ~/library{' '}
                  <span className="text-accent">→</span> {shown} of {projects.length}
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
                <span className="text-accent">$</span> ls ~/library <span className="text-accent">→</span> {projects.length} books
              </span>
            )}
          </p>
        </motion.div>

        <motion.div
          className="mx-auto mt-10 w-full max-w-5xl"
          initial={reduced ? false : { opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: appleEase, delay: 0.15 }}
        >
          <Bookshelf projects={projects} tech={tech} />
        </motion.div>
      </main>

      <footer className="relative px-6 pb-12 text-center font-mono text-xs text-muted">
        <a href="/#say-hi" className="text-ink underline-offset-4 hover:text-accent hover:underline">
          Say hi
        </a>
        <span className="mx-2 text-accent">·</span>
        <a href="/" className="text-ink underline-offset-4 hover:text-accent hover:underline">
          apurva.space
        </a>
      </footer>
    </>
  )
}
