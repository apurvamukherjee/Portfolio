import { jumpToSection } from '../../lib/sectionTransition'

/**
 * The primary call to action, drawn as a paper case tag from the board: a punched hole, a loop
 * of red string through it and the label typed on. On hover it swings on its string and a red
 * ink line is drawn under the label; pressed, it dips. Hidden while the footer is on screen.
 */
export function ContactCta({ className = '', onClick }: { className?: string; onClick?: () => void }) {
  return (
    <a
      href="#contact"
      onClick={(e) => {
        onClick?.()
        if (jumpToSection('contact')) e.preventDefault()
      }}
      // An empty touch listener lets iOS Safari show the pressed state while a finger is down.
      onTouchStart={() => {}}
      className={`case-tag group ${className}`}
    >
      <span className="case-tag-body">
        <span className="case-tag-paper">
          <span className="case-tag-label">getInTouch()</span>
          <svg aria-hidden className="case-tag-ink" viewBox="0 0 100 8" preserveAspectRatio="none">
            <path d="M1 5.2C14 3.6 27 6.4 41 4.6S68 2.8 82 4.9 95 5.6 99 3.8" />
          </svg>
        </span>
        <span aria-hidden className="case-tag-eyelet" />
        <svg aria-hidden className="case-tag-string" viewBox="0 0 24 36">
          <path d="M12.5 15.5C6 17.5 2.4 24.6 5.2 30.4c2.4 5 9.6 4.4 11.4-.4 1.4-3.6-.4-7.4-2.8-9.6" />
        </svg>
      </span>
    </a>
  )
}
