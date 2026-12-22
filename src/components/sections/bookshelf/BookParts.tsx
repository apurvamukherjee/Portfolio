import { type CSSProperties, type ReactNode } from 'react'
import { SHELF_LABELS, type Project } from '../../../data/projects'
import { CATEGORY_ICON, CLOTH_WEAVE } from '../../../lib/projectStyles'
import { site } from '../../../data/site'
import { CoverFace } from './CoverFace'
import { fileNumber } from './geometry'
import { MOTES } from './timeline'

/** What is printed on one side of one leaf. Repeated in every strip of the leaf, each showing its own slice. */
type Print = 'endpaper' | 'title' | 'plate' | 'notes' | 'blank'

/** Front and back of each leaf in turn: endpaper, half title, a plate, notes, and blank paper last, which the left page is then printed on. */
const LEAVES: { front: Print; back: Print }[] = [
  { front: 'endpaper', back: 'blank' },
  { front: 'title', back: 'plate' },
  { front: 'notes', back: 'notes' },
  { front: 'plate', back: 'blank' },
]

/** Fewer leaves still start on the endpaper and finish on a blank side. */
function leavesFor(count: number) {
  return count >= LEAVES.length ? LEAVES : [LEAVES[0], ...LEAVES.slice(LEAVES.length - count + 1)]
}

/** The project's own write-up, typed out like a report, with the odd word struck out. */
function TypedNotes({ project }: { project: Project }) {
  const { problem = '', approach = '', impact = '' } = project.caseStudy ?? {}
  const text = `${project.description} ${problem} ${approach} ${impact}`.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')
  return (
    <div className="ob-notes">
      <b>re: {project.name}</b>
      {text.split(' ').map((word, i) => (i % 19 === 11 || i % 31 === 20 ? <s key={i}>{word} </s> : `${word} `))}
    </div>
  )
}

function PrintedSide({ print, project, image }: { print: Print; project: Project; image: string }) {
  switch (print) {
    case 'endpaper':
      return <div className="ob-endpaper" />
    case 'title':
      return (
        <div className="ob-halftitle">
          <span>{project.name}</span>
          <small>file {fileNumber(project)}</small>
        </div>
      )
    case 'plate':
      return <div className="ob-plate" style={{ backgroundImage: `url("${image}")` }} />
    case 'notes':
      return <TypedNotes project={project} />
    case 'blank':
      return null
  }
}

interface LeafProps {
  index: number
  strips: number
  /** Shade each fold on its own, which takes two see-through layers a side, or the whole leaf evenly, which takes a flat color. */
  smooth: boolean
  front: Print
  back: Print
  project: Project
  images: [string, string]
}

function Leaf({ index, strips, smooth, front, back, project, images }: LeafProps) {
  // Built from the free edge inwards: each strip is hinged on the one before it, so the leaf can curl.
  let strip: ReactNode = null
  for (let k = strips - 1; k >= 0; k--) {
    strip = (
      <div className="ob-strip" data-part={`leaf-${index}-${k}`} style={{ '--k': k } as CSSProperties}>
        <div className="ob-face">
          <div className="ob-slice ob-slice-front">
            <PrintedSide print={front} project={project} image={images[0]} />
          </div>
          {smooth ? (
            <>
              <div className="ob-shade ob-shade-in" data-part={`front-${index}-${k}-in`} />
              <div className="ob-shade ob-shade-out" data-part={`front-${index}-${k}-out`} />
            </>
          ) : (
            <div className="ob-shade" data-part={`front-${index}`} />
          )}
        </div>
        <div className="ob-face ob-face-back">
          <div className="ob-slice ob-slice-back">
            <PrintedSide print={back} project={project} image={images[1]} />
          </div>
          {smooth ? (
            <>
              {/* Seen from behind, so the hinge nearer the spine is on its right. */}
              <div className="ob-shade ob-shade-out" data-part={`back-${index}-${k}-in`} />
              <div className="ob-shade ob-shade-in" data-part={`back-${index}-${k}-out`} />
            </>
          ) : (
            <div className="ob-shade" data-part={`back-${index}`} />
          )}
        </div>
        {strip}
      </div>
    )
  }
  return strip
}

/** Everything under the pages while the book is a solid object: the block of paper and the back board. */
export function BookBlock({ project, snapshot }: { project: Project; snapshot: string | null }) {
  return (
    <div aria-hidden className="ob-block" data-part="block">
      <div className="ob-edge ob-edge-fore" />
      <div className="ob-edge ob-edge-foot" />
      <div className="ob-edge ob-edge-head" />
      <div className="ob-cloth ob-back" style={CLOTH_WEAVE} />
      {/* The outside of the back board. From the evidence board this is the photo that was pinned up: it
          comes off the wall, turns over, and there is a book on the other side of it. */}
      <div className="ob-cloth ob-back ob-back-outside" style={CLOTH_WEAVE}>
        {snapshot && (
          <div className="ob-snapshot">
            <img src={snapshot} alt="" decoding="sync" />
            <span>{project.name}</span>
          </div>
        )}
      </div>
    </div>
  )
}

/** The front board, the spine and the leaves: all the parts that turn. Gone once the book is open. */
export function TurningParts({ project, leaves, strips, smooth }: { project: Project; leaves: number; strips: number; smooth: boolean }) {
  const CategoryIcon = CATEGORY_ICON[project.category]
  const shots = project.images
  const shot = (i: number) => shots[i % shots.length]

  return (
    <div aria-hidden className="ob-turning">
      <div className="ob-cast ob-cast-right" data-part="cast-right" />
      <div className="ob-cast ob-cast-left" data-part="cast-left" />

      {leavesFor(leaves).map((leaf, i) => (
        <Leaf key={i} index={i} strips={strips} smooth={smooth} {...leaf} project={project} images={[shot(i + 1), shot(i)]} />
      ))}

      <div className="ob-spine ob-cloth" data-part="spine" style={CLOTH_WEAVE}>
        <span>{project.name}</span>
      </div>

      <div className="ob-cover" data-part="cover">
        <div className="ob-face ob-cover-front">
          <CoverFace project={project} eager />
          <div className="ob-foil" data-part="foil" />
          <div className="ob-sweep" data-part="sweep" />
          <div className="ob-shade" data-part="cover-shade" />
        </div>
        <div className="ob-face ob-face-back ob-cover-inside">
          <div className="ob-endpaper" />
          <div className="ob-bookplate">
            <CategoryIcon size={18} />
            <p>from the library of</p>
            <strong>{site.name}</strong>
            <p>
              {SHELF_LABELS[project.category]} · {fileNumber(project)}
            </p>
          </div>
          <div className="ob-shade" data-part="endpaper-shade" />
        </div>
        <div className="ob-board-edge ob-board-edge-fore ob-cloth" />
        <div className="ob-board-edge ob-board-edge-foot ob-cloth" />
      </div>
    </div>
  )
}

/** Dust shaken out of the gutter when the cover goes over. */
export function Dust() {
  return (
    <div aria-hidden className="ob-dust">
      {Array.from({ length: MOTES }, (_, i) => (
        <span key={i} data-part={`mote-${i}`} style={{ top: `${18 + ((i * 37) % 64)}%`, '--s': `${2 + (i % 3)}px` } as CSSProperties} />
      ))}
    </div>
  )
}
