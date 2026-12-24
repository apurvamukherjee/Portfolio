import { projects, SHELF_LABELS, SHELF_ORDER, SHELF_SLUGS, type ShelfCategory } from '../../../data/projects'

const COUNTS = Object.fromEntries(
  SHELF_ORDER.map((c) => [c, projects.filter((p) => p.category === c).length]),
) as Record<ShelfCategory, number>

const DRAWERS: { shelf: ShelfCategory | null; label: string; title: string; count: number }[] = [
  { shelf: null, label: 'all', title: 'Every shelf', count: projects.length },
  ...SHELF_ORDER.map((c) => ({ shelf: c, label: SHELF_SLUGS[c], title: SHELF_LABELS[c], count: COUNTS[c] })),
]

/** The card catalogue. Pull a drawer and the bookcase keeps only that shelf. */
export function Catalogue({ shelf, onPull }: { shelf: ShelfCategory | null; onPull: (shelf: ShelfCategory | null) => void }) {
  return (
    <div role="group" aria-label="Library shelves" className="ct">
      {DRAWERS.map((d) => {
        const pulled = d.shelf === shelf
        return (
          <button
            key={d.label}
            type="button"
            aria-pressed={pulled}
            title={d.title}
            className="ct-drawer"
            onClick={() => onPull(pulled ? null : d.shelf)}
          >
            <span aria-hidden className="ct-cards" />
            <span className="ct-front">
              <span className="ct-label">
                {d.label} <b>{String(d.count).padStart(2, '0')}</b>
              </span>
              <span aria-hidden className="ct-pull" />
            </span>
          </button>
        )
      })}
    </div>
  )
}
