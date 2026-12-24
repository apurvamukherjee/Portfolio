import { TbExternalLink } from 'react-icons/tb'
import { experience } from '../../data/experience'
import { Room } from '../story/Room'
import { Door } from './office/Door'
import { FridaySign, Plant, Prints } from './office/OfficeArt'
import './office/office.css'

/** Floor 1: the office. One company, three doors along the same corridor, and a light on behind the last. */
export function Experience() {
  return (
    <Room id="experience" scene={<span className="of-floor" />}>
      <div className="of-head">
        <div className="of-plate">
          <h3>{experience.name}</h3>
          <p className="of-meta">
            <b>{experience.duration}</b>
            <a href={experience.siteUrl} target="_blank" rel="noopener noreferrer">
              {experience.site}
              <TbExternalLink aria-hidden />
            </a>
          </p>
          <p>{experience.subtitle}</p>
        </div>
        <span aria-hidden className="of-friday">
          <FridaySign />
        </span>
      </div>

      <div className="of-hall">
        {experience.roles.map((role, i) => (
          <Door key={role.role} no={`10${i + 1}`} {...role} />
        ))}
        <span aria-hidden className="of-plant">
          <Plant />
        </span>
        <Prints />
      </div>
    </Room>
  )
}
