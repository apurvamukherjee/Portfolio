import { useRef } from 'react'
import { useInView } from 'framer-motion'
import { brandColors, type SkillCategory } from '../../../data/skills'
import { projects } from '../../../data/projects'
import { filterByTech, hasProjects, usesTech } from '../../../lib/tech'

const builtWith = (name: string) => projects.filter((p) => usesTech(p, name)).length

/** One drawer of the chest, pulled open: each tool in its own hole in the foam, named, and the label on the front. */
export function Drawer({ category, jumped }: { category: SkillCategory; jumped: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const open = useInView(ref, { once: true, margin: '0px 0px -24% 0px' })

  return (
    <div ref={ref} className="dr" data-open={open || undefined}>
      <div className="dr-tray">
        <ul className="dr-slots">
          {category.skills.map(({ name, icon: Icon }, i) => {
            const art = (
              <span
                // A new key on every press of the red button, so the jump runs again.
                key={jumped}
                aria-hidden
                className={`dr-tool ${jumped ? 'is-jumping' : ''}`}
                style={{ ['--brand' as string]: brandColors[name] ?? '#f2ead8', ['--i' as string]: i }}
              >
                <Icon />
              </span>
            )
            // Only tools with something to show are buttons, so a press never lands on nothing.
            return (
              <li key={name}>
                {hasProjects(name) ? (
                  <button
                    type="button"
                    className="dr-slot"
                    data-cursor="built with it"
                    aria-label={`${name}: show projects built with it`}
                    onClick={() => filterByTech(name)}
                  >
                    {art}
                    <span className="dr-name">{name}</span>
                    <span aria-hidden className="dr-count">
                      ×{builtWith(name)}
                    </span>
                  </button>
                ) : (
                  <span className="dr-slot">
                    {art}
                    <span className="dr-name">{name}</span>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
        <span aria-hidden className="dr-lid" />
      </div>
      <div className="dr-front">
        <span aria-hidden className="dr-kanji">
          {category.kanji}
        </span>
        <div className="dr-words">
          <h3>{category.heading}</h3>
          <p>
            {category.reading} · {category.skills.length} tools
          </p>
        </div>
        <span aria-hidden className="dr-handle" />
      </div>
    </div>
  )
}
