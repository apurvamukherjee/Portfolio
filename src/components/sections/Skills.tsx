import { useState } from 'react'
import { skillCategories } from '../../data/skills'
import { Room } from '../story/Room'
import { Drawer } from './workshop/Drawer'
import { ShadowBoard, StopButton } from './workshop/WorkshopArt'
import './workshop/workshop.css'

const total = skillCategories.reduce((n, c) => n + c.skills.length, 0)

/** Floor 2: the workshop. Four drawers, every tool in its own slot, and a button nobody should press. */
export function Skills() {
  const [jumped, setJumped] = useState(0)

  return (
    <Room id="skills" scene={<span className="ws-floor" />}>
      <div className="ws-grid">
        <div className="ws-chest">
          <div className="ws-lid">
            <span aria-hidden className="ws-grip" />
            <p className="ws-tape">
              <b>{total} tools</b>, {skillCategories.length} drawers. Press one to see what I built with it.
            </p>
            <span aria-hidden className="ws-sticker">
              works on
              <br />
              my machine
            </span>
          </div>
          {skillCategories.map((category) => (
            <Drawer key={category.heading} category={category} jumped={jumped} />
          ))}
          <span aria-hidden className="ws-wheels" />
        </div>

        <div className="ws-side">
          <div aria-hidden className="ws-banner">
            <span className="ws-rod" />
            <span className="ws-cloth">
              <img src="/assets/img/dragon-banner.webp" alt="" width={640} height={986} loading="lazy" decoding="async" />
              <i>工房</i>
            </span>
          </div>
          <div className="ws-peg">
            <ShadowBoard />
          </div>
          <div className="ws-stop">
            <button type="button" aria-label="Do not press" data-cursor="don't" onClick={() => setJumped((n) => n + 1)}>
              <StopButton />
            </button>
            <p role="status">
              {jumped === 0
                ? 'do not press'
                : jumped < 4
                  ? `${total} tools jumped. I did ask.`
                  : 'fine. it only makes them jump.'}
            </p>
          </div>
        </div>
      </div>
    </Room>
  )
}
