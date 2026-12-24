import { useEffect, useRef, type MouseEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import { TbFileDescription, TbX } from 'react-icons/tb'
import type { NavLink } from '../../data/nav'
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll'
import { site } from '../../data/site'
import { toggleSound } from '../../lib/foley'
import { useMuted } from '../../lib/sound'
import { Speaker } from '../shared/SoundToggle'
import { Logo } from './Logo'
import { ContactCta } from './ContactCta'

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
const SHEET_MS = 220

interface MobileMenuProps {
  open: boolean
  onClose: () => void
  links: NavLink[]
  activeId: string
  onOpenPalette: () => void
}

/**
 * The menu below 1024px: a native <dialog> opened with showModal(), so focus stays inside, Escape
 * closes it and the page behind is inert. It slides in from the right over a dimmed backdrop.
 */
export function MobileMenu({ open, onClose, links, activeId, onOpenPalette }: MobileMenuProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const reduced = useReducedMotion()
  const muted = useMuted()
  useLockBodyScroll(open)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.classList.remove('is-closing')
      dialog.showModal()
    } else if (!open && dialog.open) {
      if (reduced) {
        dialog.close()
        return
      }
      dialog.classList.add('is-closing')
      const id = window.setTimeout(() => {
        dialog.classList.remove('is-closing')
        dialog.close()
      }, SHEET_MS)
      return () => window.clearTimeout(id)
    }
  }, [open, reduced])

  // Escape and the browser's own close both go through here, so React's state stays in step.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const onCancel = (e: Event) => {
      e.preventDefault()
      onClose()
    }
    const onClosed = () => onClose()
    dialog.addEventListener('cancel', onCancel)
    dialog.addEventListener('close', onClosed)
    return () => {
      dialog.removeEventListener('cancel', onCancel)
      dialog.removeEventListener('close', onClosed)
    }
  }, [onClose])

  // A click that lands on the dialog itself, not the sheet inside it, is a click on the backdrop.
  function onBackdrop(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) onClose()
  }

  // Close first, then scroll once the body scroll lock has been released.
  function go(e: MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault()
    onClose()
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
      if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`)
    }, reduced ? 0 : SHEET_MS)
  }

  return (
    <dialog id="mobile-menu" ref={ref} aria-label="Site navigation" onClick={onBackdrop} className="site-sheet">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={`flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-ink/10 ${FOCUS}`}
          >
            <TbX size={24} aria-hidden />
          </button>
        </div>

        <nav aria-label="Sections" className="flex-1 overflow-y-auto px-2 py-2">
          <ul className="divide-y divide-border">
            {links.map((link) => {
              const active = activeId === link.id
              return (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={(e) => go(e, link.id)}
                    aria-current={active ? 'location' : undefined}
                    className={`flex h-14 items-center rounded-xl px-4 font-mono text-base transition-colors ${FOCUS} ${
                      active ? 'bg-ink/10 font-semibold' : 'text-ink/80 hover:bg-ink/5 hover:text-ink'
                    }`}
                  >
                    <span className={active ? 'text-gradient-accent' : undefined}>{`</${link.label}>`}</span>
                  </a>
                </li>
              )
            })}
            <li>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenPalette()
                }}
                className={`flex h-14 w-full items-center rounded-xl px-4 font-mono text-base text-muted transition-colors hover:bg-ink/5 hover:text-ink ${FOCUS}`}
              >
                {'> commands'}
              </button>
            </li>
            <li>
              <button
                type="button"
                aria-pressed={!muted}
                onClick={toggleSound}
                className={`snd-switch flex h-14 w-full items-center justify-between rounded-xl px-4 font-mono text-base text-muted transition-colors hover:bg-ink/5 hover:text-ink ${FOCUS}`}
              >
                {'> sound'}
                <Speaker muted={muted} />
              </button>
            </li>
          </ul>
        </nav>

        <div className="flex flex-col gap-3 border-t border-border p-4">
          <ContactCta onClick={onClose} className="w-full" />
          <a
            href={site.resumeHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-5 font-mono text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent ${FOCUS}`}
          >
            <TbFileDescription size={18} aria-hidden />
            {'</Resume>'}
          </a>
        </div>
      </div>
    </dialog>
  )
}
