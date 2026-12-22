import { jumpToSection } from '../../lib/sectionTransition'

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/** The primary call to action: get in touch, down in the footer. Hidden while the footer is on screen. */
export function ContactCta({ className = '', onClick }: { className?: string; onClick?: () => void }) {
  return (
    <a
      href="#contact"
      onClick={(e) => {
        onClick?.()
        if (jumpToSection('contact')) e.preventDefault()
      }}
      className={`inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-r from-accent to-accent-deep px-5 font-mono text-sm font-semibold text-white shadow-[0_8px_24px_-10px_var(--color-accent)] transition-transform hover:-translate-y-0.5 ${FOCUS} ${className}`}
    >
      {'getInTouch()'}
    </a>
  )
}

