import { motion, useReducedMotion } from 'framer-motion'
import { TbArrowUpRight, TbFileText } from 'react-icons/tb'
import { site } from '../../data/site'
import { socialLinks } from '../../data/social'
import { appleEase } from '../../lib/motion'

const LINKS = socialLinks.filter((l) => l.icon !== 'mail')

/** The last beat of the story: the lid half shut behind it, and the ways to get in touch. */
export function SayHi() {
  const reduced = useReducedMotion()
  return (
    <section id="say-hi" aria-labelledby="say-hi-title" className="say-hi w-full px-6 pb-32 pt-10 md:px-16">
      <motion.div
        className="mx-auto flex max-w-3xl flex-col items-center text-center"
        initial={reduced ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.8, ease: appleEase }}
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted">
          <span className="text-accent">$</span> open --say-hi
        </p>
        <h2 id="say-hi-title" className="mt-3 text-5xl font-bold tracking-[-0.03em] text-gradient-accent md:text-7xl">
          Say hi.
        </h2>
        <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
          That's the story so far. If you're building something, or want to, I'd like to hear about it.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a href={site.contactHref} target="_blank" rel="noreferrer" className="say-hi-primary">
            Message me
            <TbArrowUpRight aria-hidden className="h-4 w-4" />
          </a>
          <a href={site.resumeHref} target="_blank" rel="noreferrer" className="say-hi-link">
            <TbFileText aria-hidden className="h-4 w-4" />
            Resume
          </a>
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="say-hi-link">
              {l.label.replace(/^My /, '')}
            </a>
          ))}
        </div>
      </motion.div>
    </section>
  )
}
