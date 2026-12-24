import { useCallback, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { TbMenu2 } from 'react-icons/tb'
import { iosSpring } from '../../lib/motion'
import { navLinks } from '../../data/nav'
import { useScrollSpy } from '../../hooks/useScrollSpy'
import { useScrolled } from '../../hooks/useScrolled'
import { useIntro } from '../../hooks/useIntro'
import type { Theme } from '../../hooks/useTheme'
import { Logo } from './Logo'
import { MobileMenu } from './MobileMenu'
import { ContactCta } from './ContactCta'
import { SoundToggle } from '../shared/SoundToggle'
import { ThemeToggle } from '../shared/ThemeToggle'
import { jumpToSection } from '../../lib/sectionTransition'
import { useUi } from '../../lib/ui'

const MOD_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'
const openPalette = () => useUi.getState().setOverlay('palette')

// Module-level so useScrollSpy's effect dependency stays referentially stable across renders.
const SECTION_IDS = [...navLinks.map((l) => l.id), 'contact']

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

interface NavbarProps {
  theme: Theme
  onToggleTheme: () => void
}

/**
 * A sticky header that sits as an open bar at the top of the page and, once the page scrolls,
 * narrows into a floating glass pill. It is the same element in both states; only its width,
 * background, border and shadow change, so nothing below it moves.
 */
export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const activeId = useScrollSpy(SECTION_IDS)
  const scrolled = useScrolled(12)
  const introDone = useIntro()
  const reduced = useReducedMotion()
  const atContact = activeId === 'contact'

  return (
    <>
      <a
        href="#main"
        className={`sr-only z-[70] rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 ${FOCUS}`}
      >
        Skip to content
      </a>

      <motion.div
        initial={reduced ? undefined : { opacity: 0, y: -16 }}
        animate={reduced || introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: -16 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="site-header-wrap sticky top-0 z-50 px-3 pt-2 notch:pt-11"
      >
        <header data-scrolled={scrolled ? 'true' : 'false'} className="site-header mx-auto flex h-16 items-center justify-between gap-3 rounded-full border px-3 md:px-5">
          <div className="shrink-0">
            <Logo />
          </div>

          <nav aria-label="Sections" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navLinks.map((link) => {
                const active = activeId === link.id
                return (
                  <li key={link.id} className="relative">
                    {active && (
                      <motion.span
                        aria-hidden
                        layoutId="nav-active-pill"
                        transition={reduced ? { duration: 0 } : iosSpring}
                        className="site-nav-active absolute inset-0 rounded-full"
                      />
                    )}
                    <a
                      href={`#${link.id}`}
                      aria-current={active ? 'location' : undefined}
                      onClick={(e) => {
                        if (jumpToSection(link.id)) e.preventDefault()
                      }}
                      className={`site-nav-link relative block whitespace-nowrap rounded-full px-1.5 py-2 min-[1060px]:px-2.5 font-mono text-[13px] transition-colors duration-200 ${FOCUS} ${
                        active ? 'is-active font-semibold' : ''
                      }`}
                    >
                      <span className={active ? 'text-gradient-accent' : undefined}>{`</${link.label}>`}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 min-[430px]:gap-2 sm:gap-3 lg:gap-2 xl:gap-3">
            {/* The one visible door to everything hidden: sections, music, terminal, the Matrix. */}
            <button
              type="button"
              onClick={openPalette}
              aria-label="Open the command palette"
              data-cursor="commands"
              className={`site-chip hidden h-9 items-center gap-1.5 rounded-full border px-3 font-mono text-xs transition-colors hover:border-accent/60 sm:flex lg:hidden xl:flex ${FOCUS}`}
            >
              <kbd className="font-mono">{MOD_KEY}</kbd>
              <kbd className="font-mono">K</kbd>
            </button>
            <span className="site-toggle">
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </span>
            {/* Below this width it is in the menu. */}
            <span className="site-toggle hidden min-[385px]:block">
              <SoundToggle />
            </span>
            {!atContact && <ContactCta className="hidden min-[360px]:inline-flex" />}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className={`site-menu-btn flex h-11 w-11 items-center justify-center rounded-full lg:hidden ${FOCUS}`}
            >
              <TbMenu2 size={24} aria-hidden />
            </button>
          </div>
        </header>
      </motion.div>

      <MobileMenu open={menuOpen} onClose={closeMenu} links={navLinks} activeId={activeId} onOpenPalette={openPalette} />
    </>
  )
}
