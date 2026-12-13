import { motion, useReducedMotion } from 'framer-motion'
import { TbArrowUpRight, TbBooks, TbX } from 'react-icons/tb'
import { projects, projectsInListOrder } from '../../data/projects'
import { SectionHeading } from '../shared/SectionHeading'
import { ProjectCard } from './ProjectCard'
import { fadeUp, staggerContainer, viewportOnce, withMotionPreference } from '../../lib/motion'
import { usesTech } from '../../lib/tech'
import { useUi } from '../../lib/ui'

export function Projects() {
  const reduced = useReducedMotion()
  const tech = useUi((s) => s.tech)
  const { setTech } = useUi.getState()
  const shown = projectsInListOrder.filter((p) => usesTech(p, tech))

  return (
    <section id="projects" className="w-full px-6 py-24 md:px-16">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-4">
          <SectionHeading tag="Projects" index={6} kicker="// side projects, from games to tools I use" />

          {/* Same voice as the Skills readout: the section reports its own state like a shell would. */}
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted md:text-sm" aria-live="polite">
            {tech ? (
              <>
                <span>
                  <span className="text-accent">$</span> grep -l <span className="text-ink">"{tech}"</span> ~/projects{' '}
                  <span className="text-accent">→</span> {shown.length} of {projects.length}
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
                <span className="text-accent">$</span> ls ~/projects <span className="text-accent">→</span> {projects.length} projects
                <span className="hidden sm:inline"> · click any tech tag to filter</span>
              </span>
            )}
          </p>

          {/* The shelf has its own page now: the library. */}
          <a
            href="/library/"
            className="group inline-flex flex-none items-center gap-1.5 rounded-full border border-border bg-surface-raised px-3.5 py-2 text-xs font-semibold text-muted transition-colors hover:border-accent/60 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            <TbBooks size={15} aria-hidden />
            Shelf view
            <TbArrowUpRight size={14} aria-hidden className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>

        <motion.div
          // Remount per filter so the cards that remain replay their entrance instead of sitting where they were.
          key={tech ?? 'all'}
          className="mt-8 flex w-full flex-col gap-8"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={staggerContainer(0.1)}
        >
          {shown.map((project) => (
            <motion.div key={project.name} variants={withMotionPreference(fadeUp, reduced)}>
              <ProjectCard {...project} />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
