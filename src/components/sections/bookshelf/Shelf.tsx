import type { CSSProperties } from 'react'
import { motion } from 'framer-motion'
import type { Project, ShelfCategory } from '../../../data/projects'
import { SHELF_LABELS, SHELF_SLUGS } from '../../../data/projects'
import { fadeUp, staggerContainer, viewportOnce, withMotionPreference } from '../../../lib/motion'
import { usesTech } from '../../../lib/tech'
import { Book } from './Book'
import { bookSize, ROW_H } from './geometry'
import { BOOK_K } from './speed'
import { Keepsakes } from './Keepsakes'
import { PictureLamp } from './ArchiveArt'

export interface ShelfGroup {
  category: ShelfCategory
  projects: Project[]
}

interface ShelfProps {
  /** Which shelf of the case, from the top. Its lamp comes on in turn. */
  row: number
  groups: ShelfGroup[]
  /** The book whose cover is turned out. */
  active: string
  /** Tech the section is filtered to; books without it are pushed back. */
  tech: string | null
  /** The book that is off the shelf, if any: the ones beside it lean into the gap. */
  outId: string | null
  reduced: boolean
  onPick: (name: string) => void
  onOpen: (name: string) => void
}

/** Degrees the first, second and third book beside an empty slot tip over. */
const LEAN = [6.5, 4, 1.8]

/** With a book gone, its neighbours tip into the gap, and stand up again just before it is pushed back in. */
function leanInto(index: number, gap: number): CSSProperties {
  const away = gap < 0 ? 0 : index - gap
  const deg = -Math.sign(away) * (LEAN[Math.abs(away) - 1] ?? 0)
  return {
    transform: `rotate(${deg}deg)`,
    transformOrigin: away < 0 ? '100% 100%' : '0% 100%',
    transition: deg
      ? `transform ${0.55 * BOOK_K}s cubic-bezier(0.34, 1.6, 0.64, 1) ${(0.13 + Math.abs(away) * 0.04) * BOOK_K}s`
      : `transform ${0.3 * BOOK_K}s cubic-bezier(0.3, 0, 0.2, 1) ${0.5 * BOOK_K}s`,
  }
}

/**
 * One shelf of the bookcase, holding a few category groups side by side. Exactly one book on
 * the shelf has its cover turned out at any time, so the row never changes width as the
 * visitor moves along it: the next book opens as the last one closes.
 */
export function Shelf({ row, groups, active, tech, outId, reduced, onPick, onOpen }: ShelfProps) {
  const lit = groups.some((g) => g.projects.some((p) => usesTech(p, tech)))
  const bookVariant = withMotionPreference(fadeUp, reduced)

  return (
    <motion.div
      className="bc-row"
      data-unlit={lit ? undefined : ''}
      style={{ '--row': row } as CSSProperties}
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      variants={staggerContainer(0.04)}
    >
      <span aria-hidden className="bc-wash" />
      <span aria-hidden className="bc-lamp">
        <PictureLamp />
      </span>

      {/* Narrow screens scroll the shelf sideways rather than wrap it: a wrapped row would
          reflow every time the turned-out cover moved between lines. */}
      <div className="bc-scroll thin-scrollbar">
        <div className="bc-books">
          <span aria-hidden className="bc-board" />

          {groups.map((group) => (
            <section key={group.category} aria-label={SHELF_LABELS[group.category]} className="relative flex flex-none flex-col">
              <ul className="flex list-none items-end gap-[2px]" style={{ height: ROW_H }}>
                {group.projects.map((project, i) => {
                  const open = project.name === active
                  const lean = reduced ? undefined : leanInto(i, group.projects.findIndex((p) => p.name === outId))
                  const { width, height, openWidth } = bookSize(project.name)
                  return (
                    <motion.li
                      key={project.name}
                      variants={bookVariant}
                      style={{ width: open ? openWidth : width, height }}
                      className={`relative flex-none ${open ? 'z-[2]' : ''} ${
                        reduced ? '' : 'transition-[width] duration-[520ms] ease-[cubic-bezier(0.32,0.72,0,1)]'
                      }`}
                    >
                      <div className="absolute inset-0" style={lean}>
                        <Book
                          project={project}
                          open={open}
                          dimmed={!usesTech(project, tech)}
                          reduced={reduced}
                          onActivate={() => onPick(project.name)}
                          onOpen={() => onOpen(project.name)}
                        />
                      </div>
                    </motion.li>
                  )
                })}
              </ul>

              <p title={SHELF_LABELS[group.category]} className="bc-plate">
                <span className="bc-label">
                  {SHELF_SLUGS[group.category]} <b>{String(group.projects.length).padStart(2, '0')}</b>
                </span>
              </p>
            </section>
          ))}

          <Keepsakes categories={groups.map((g) => g.category)} />
        </div>
      </div>
    </motion.div>
  )
}
