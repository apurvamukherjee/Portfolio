import { useState } from 'react'
import { AnimatePresence, useReducedMotion } from 'framer-motion'
import type { Project } from '../../../data/projects'
import { SHELF_BOARDS } from '../../../data/projects'
import { usesTech } from '../../../lib/tech'
import { Boxes, Cornice } from './ArchiveArt'
import { ArchiveCat } from './Keepsakes'
import { OpenBook } from './OpenBook'
import { Reader } from './Reader'
import { Shelf } from './Shelf'

interface BookshelfProps {
  projects: Project[]
  tech: string | null
}

/**
 * The bookcase and the film reader beside it. Turning a cover out on the shelf runs the reader to
 * that project; its knobs run along the shelves the other way round.
 */
export function Bookshelf({ projects, tech }: BookshelfProps) {
  const reduced = useReducedMotion() ?? false
  const [openId, setOpenId] = useState<string | null>(null)
  /** The book whose slot is empty. Clears a moment before `openId`, so its neighbours stand up as it comes back. */
  const [outId, setOutId] = useState<string | null>(null)
  /** The cover turned out on each shelf, by the shelf's first category, and the last one touched. */
  const [picks, setPicks] = useState<Record<string, string>>({})
  const [last, setLast] = useState<string | null>(null)

  const boards = SHELF_BOARDS.map((categories) =>
    categories
      .map((category) => ({ category, projects: projects.filter((p) => p.category === category) }))
      .filter((group) => group.projects.length > 0),
  ).filter((groups) => groups.length > 0)

  const keyOf = (groups: (typeof boards)[number]) => groups[0].category
  const activeOn = (groups: (typeof boards)[number]) => {
    const books = groups.flatMap((g) => g.projects)
    const picked = books.find((p) => p.name === picks[keyOf(groups)]) ?? books[0]
    // With a filter on, a cover that doesn't match gives way to the first book that does.
    return usesTech(picked, tech) ? picked.name : (books.find((p) => usesTech(p, tech))?.name ?? picked.name)
  }

  const shown = projects.filter((p) => usesTech(p, tech))
  const reel = shown.length > 0 ? shown : projects
  const onReader = reel.find((p) => p.name === last) ?? reel[0]

  function pick(name: string) {
    const groups = boards.find((b) => b.some((g) => g.projects.some((p) => p.name === name)))
    if (!groups) return
    setPicks((all) => ({ ...all, [keyOf(groups)]: name }))
    setLast(name)
  }
  function open(name: string) {
    if (openId) return
    pick(name)
    setOpenId(name)
    setOutId(name)
  }
  const step = (by: number) => pick(reel[(reel.indexOf(onReader) + by + reel.length) % reel.length].name)

  const openProject = openId ? (projects.find((p) => p.name === openId) ?? null) : null

  return (
    <div className="ar-hall">
      <div className="ar-side">
        <Reader project={onReader} reduced={reduced} onStep={reel.length > 1 ? step : undefined} onRead={() => open(onReader.name)} />
        <Boxes />
      </div>

      <div className="bc">
        <ArchiveCat />
        <Cornice />
        <div className="bc-case">
          {boards.map((groups, row) => (
            <Shelf
              key={keyOf(groups)}
              row={row}
              groups={groups}
              active={activeOn(groups)}
              tech={tech}
              outId={outId}
              reduced={reduced}
              onPick={pick}
              onOpen={open}
            />
          ))}
        </div>
        <span aria-hidden className="bc-plinth" />
      </div>

      <AnimatePresence>
        {openProject && (
          <OpenBook
            key={openProject.name}
            project={openProject}
            onClosing={() => setOutId(null)}
            onClose={() => {
              setOpenId(null)
              setOutId(null)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
