import { useState } from 'react'
import { TbX } from 'react-icons/tb'
import { projects, SHELF_LABELS, type ShelfCategory } from '../../data/projects'
import { Room } from '../story/Room'
import { ArchiveScene } from './bookshelf/ArchiveArt'
import { Bookshelf } from './bookshelf/Bookshelf'
import { Catalogue } from './bookshelf/Catalogue'
import { useFinePointer } from '../../hooks/useFinePointer'
import { usesTech } from '../../lib/tech'
import { useUi } from '../../lib/ui'
import './bookshelf/archive.css'

/** Floor 5: the archive. Every project is a file on its shelves. */
export function Projects() {
  const fine = useFinePointer()
  const tech = useUi((s) => s.tech)
  const { setTech } = useUi.getState()
  const [shelf, setShelf] = useState<ShelfCategory | null>(null)
  const onShelf = shelf ? projects.filter((p) => p.category === shelf) : projects
  const matching = onShelf.filter((p) => usesTech(p, tech)).length

  return (
    <Room id="projects" scene={<ArchiveScene />}>
      <div className="ar-desk">
        {/* The librarian's slip: what is out on the shelves right now. */}
        <div className="ar-slip" aria-live="polite">
          {tech ? (
            <>
              <p>
                <b>
                  {matching} of {onShelf.length}
                </b>{' '}
                {onShelf.length === 1 ? 'file uses' : 'files use'} {tech}
              </p>
              <button type="button" onClick={() => setTech(null)} className="ar-clear">
                <TbX size={14} aria-hidden /> put them all back
              </button>
            </>
          ) : (
            <p>
              <b>{onShelf.length}</b> {onShelf.length === 1 ? 'file' : 'files'} {shelf ? `under ${SHELF_LABELS[shelf]}` : 'on the shelves'}.{' '}
              {fine ? 'Hover a spine to turn its cover out, click the cover to read it.' : 'Tap a spine to turn its cover out, tap the cover to read it.'}
            </p>
          )}
        </div>
        <Catalogue shelf={shelf} onPull={setShelf} />
      </div>

      {/* Remounted per drawer, so each picks its own first book to turn out. */}
      <Bookshelf key={shelf ?? 'all'} projects={onShelf} tech={tech} />
    </Room>
  )
}
