import { TbArrowUpRight } from 'react-icons/tb'
import { projectBlurb, SHELF_LABELS, type Project } from '../../../data/projects'
import { CATEGORY_ICON, CLOTH_WEAVE } from '../../../lib/projectStyles'
import { clothOf } from './geometry'

/** Light catching the front board, plus the groove where it hinges on the spine. */
const COVER_LIGHT = {
  backgroundImage:
    'linear-gradient(90deg, rgba(0,0,0,0.5) 0, rgba(0,0,0,0.12) 0.44em, rgba(255,255,255,0.1) 0.56em, transparent 1em), linear-gradient(112deg, transparent 32%, rgba(255,255,255,0.1) 50%, transparent 68%)',
}

/**
 * The front of a book. Sized in em, so the one on the shelf and the big one that flies out of it
 * are the same picture at two scales: whoever renders it sets the font size to a tenth or so of
 * its width.
 */
export function CoverFace({ project, picture = true, eager = false }: { project: Project; picture?: boolean; eager?: boolean }) {
  const CategoryIcon = CATEGORY_ICON[project.category]

  return (
    <>
      <span aria-hidden className={`absolute inset-0 ${clothOf(project.name).className}`} />
      <span aria-hidden className="absolute inset-0" style={CLOTH_WEAVE} />

      <span className="relative flex h-full flex-col p-[0.625em] pl-[1em]">
        {/* Half the cover, but never taller than 5:4: on a phone the book is so tall that half of it would crop a picture's words. */}
        <span className="relative block aspect-[5/4] max-h-[50%] w-full flex-none overflow-hidden rounded-[2px] bg-black/45 ring-1 ring-gilt/35">
          {picture && (
            <img
              src={project.images[0]}
              alt=""
              loading={eager ? 'eager' : 'lazy'}
              decoding={eager ? 'sync' : 'auto'}
              className="h-full w-full object-cover object-top"
            />
          )}
        </span>

        <span className="mt-[0.76em] block truncate text-[0.82em] font-semibold leading-tight tracking-[0.01em] text-gilt">
          {project.name}
        </span>
        <span className="mt-[0.42em] line-clamp-3 text-[0.6em] leading-[1.45] text-white/75">{projectBlurb(project)}</span>

        <span className="mt-auto flex items-center justify-between gap-[0.9em] border-t border-gilt/25 pt-[0.68em] font-mono text-[0.55em] uppercase tracking-[0.14em] text-gilt/70">
          <span className="flex min-w-0 items-center gap-[0.45em]">
            <CategoryIcon size="1.14em" aria-hidden className="flex-none" />
            <span className="truncate">{SHELF_LABELS[project.category]}</span>
          </span>
          <span className="flex flex-none items-center gap-[0.23em] text-gilt transition-transform duration-300 group-hover:translate-x-0.5">
            open
            <TbArrowUpRight size="1.14em" aria-hidden />
          </span>
        </span>
      </span>

      <span aria-hidden className="pointer-events-none absolute inset-0" style={COVER_LIGHT} />
    </>
  )
}
