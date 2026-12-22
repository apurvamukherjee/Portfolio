import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import type { IconType } from 'react-icons'
import { motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { TbArrowUp, TbBrandGithub, TbBrandInstagram, TbBrandLinkedin, TbCheck, TbCopy, TbFileDescription, TbMail } from 'react-icons/tb'
import { SiLeetcode } from 'react-icons/si'
import { socialLinks, type SocialLink } from '../../data/social'
import { navLinks } from '../../data/nav'
import { site } from '../../data/site'
import { ScrambleText } from '../sections/HeroEffects'
import { iosSpring, pointerSpring } from '../../lib/motion'
import { jumpToSection } from '../../lib/sectionTransition'
import { useUi } from '../../lib/ui'

const ICONS: Record<SocialLink['icon'], IconType> = {
  instagram: TbBrandInstagram,
  linkedin: TbBrandLinkedin,
  github: TbBrandGithub,
  leetcode: SiLeetcode,
  mail: TbMail,
}

const MAIL_HREF = socialLinks.find((l) => l.icon === 'mail')?.href ?? ''
const EMAIL = MAIL_HREF.replace('mailto:', '')
const LINKEDIN = socialLinks.find((l) => l.icon === 'linkedin')?.href ?? ''
// Mail already has its own button above; the row below is everything else.
const ELSEWHERE = socialLinks.filter((l) => l.icon !== 'mail')
const COPIED_MS = 1800
const BUILT_WITH = ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS 4', 'Framer Motion']
const UPDATED = new Date(`${__BUILD_DATE__}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2'
const ACTION = `inline-flex min-h-12 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors ${FOCUS}`

interface FooterProps {
  onOpenTerminal: () => void
}

/** A link with a red underline that sweeps in from the left on hover and focus. */
function SweepLink({ href, children, external, onClick }: { href: string; children: ReactNode; external?: boolean; onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <a
      href={href}
      onClick={onClick}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className={`foot-link group relative inline-flex min-h-8 items-center font-mono text-sm text-white/65 transition-colors hover:text-white ${FOCUS} rounded-sm`}
    >
      <span aria-hidden className="mr-1.5 inline-block -translate-x-1 text-accent opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100">
        ›
      </span>
      <span className="relative">
        {children}
        <span aria-hidden className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-300 group-hover:scale-x-100 group-focus-visible:scale-x-100" />
      </span>
    </a>
  )
}

/** A round icon link that leans toward the pointer while it's near, then springs back. */
function MagneticIcon({ link }: { link: SocialLink }) {
  const Icon = ICONS[link.icon]
  const reduced = useReducedMotion()
  const x = useSpring(useMotionValue(0), pointerSpring)
  const y = useSpring(useMotionValue(0), pointerSpring)

  function move(e: ReactPointerEvent<HTMLAnchorElement>) {
    if (reduced || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * 0.35)
    y.set((e.clientY - (r.top + r.height / 2)) * 0.35)
  }
  function leave() {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={link.label}
      onPointerMove={move}
      onPointerLeave={leave}
      style={{ x, y }}
      whileTap={{ scale: 0.94 }}
      className={`group relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-white/30 transition-colors hover:border-accent ${FOCUS}`}
    >
      <span className="absolute inset-0 scale-0 rounded-full bg-accent transition-transform duration-500 group-hover:scale-150 group-focus-visible:scale-150" />
      <Icon size={19} className="relative transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" aria-hidden />
    </motion.a>
  )
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 text-left">
      <p className="mb-1 font-mono text-xs uppercase tracking-[0.2em] text-white/35">{`// ${title}`}</p>
      {children}
    </div>
  )
}

/** Where the page pays off: the contact actions, stated plainly, then the map of the site and a playful sign-off. */
export function Footer({ onOpenTerminal }: FooterProps) {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.25 })
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const reduced = useReducedMotion()
  const openPalette = () => useUi.getState().setOverlay('palette')

  function copyEmail() {
    navigator.clipboard.writeText(EMAIL).then(
      () => {
        setCopied(true)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(false), COPIED_MS)
      },
      // Clipboard blocked (insecure context, denied permission): the mail app is the next best thing.
      () => {
        window.location.href = MAIL_HREF
      },
    )
  }

  // A soft red glow follows the pointer across the footer.
  function glow(e: ReactPointerEvent<HTMLElement>) {
    if (reduced) return
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--gx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--gy', `${e.clientY - r.top}px`)
  }

  const sectionLink = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (jumpToSection(id)) e.preventDefault()
  }

  return (
    <footer ref={ref} id="contact" onPointerMove={glow} className="site-footer relative w-full overflow-hidden bg-black pb-10 pt-16 text-white">
      <div aria-hidden className="site-footer-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />

      <div className="relative mx-auto flex max-w-6xl flex-col gap-14 px-6">
        <div className="flex flex-col items-center gap-8 text-center">
          <div className="flex flex-col items-center gap-3">
            <p className="font-mono text-2xl font-bold text-gradient-accent md:text-4xl">
              <ScrambleText text="getInTouch();" play={inView} />
            </p>
            <p className="max-w-md text-sm text-white/60 md:text-base">{site.summary}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <motion.button
              type="button"
              onClick={copyEmail}
              data-cursor="copy"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.96 }}
              transition={iosSpring}
              className={`${ACTION} border-transparent bg-gradient-to-r from-accent to-accent-deep text-white shadow-[0_10px_30px_-12px_var(--color-accent)]`}
            >
              {copied ? <TbCheck size={18} aria-hidden /> : <TbCopy size={18} aria-hidden />}
              <span aria-live="polite">{copied ? 'Copied to clipboard' : EMAIL}</span>
            </motion.button>
            <motion.a
              href={site.resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.96 }}
              transition={iosSpring}
              className={`${ACTION} border-white/25 text-white hover:border-accent hover:text-accent`}
            >
              <TbFileDescription size={18} aria-hidden />
              Resume
            </motion.a>
            <motion.a
              href={LINKEDIN}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.96 }}
              transition={iosSpring}
              className={`${ACTION} border-white/25 text-white hover:border-accent hover:text-accent`}
            >
              <TbBrandLinkedin size={18} aria-hidden />
              LinkedIn
            </motion.a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {ELSEWHERE.map((link) => (
              <MagneticIcon key={link.label} link={link} />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-t border-white/10 pt-10 md:grid-cols-4">
          <Column title="sections">
            {navLinks.map((l) => (
              <SweepLink key={l.id} href={`#${l.id}`} onClick={sectionLink(l.id)}>
                {l.label}
              </SweepLink>
            ))}
          </Column>
          <Column title="elsewhere">
            {socialLinks.map((l) => (
              <SweepLink key={l.label} href={l.href} external={!l.href.startsWith('mailto:')}>
                {l.label.replace(/^My /, '')}
              </SweepLink>
            ))}
          </Column>
          <Column title="built with">
            {BUILT_WITH.map((t) => (
              <span key={t} className="inline-flex min-h-8 items-center font-mono text-sm text-white/50 transition-colors hover:text-white">
                {t}
              </span>
            ))}
          </Column>
          <Column title="secrets">
            <button type="button" onClick={openPalette} className={`foot-secret ${FOCUS}`}>
              <kbd>⌘K</kbd> opens everything
            </button>
            <button type="button" onClick={onOpenTerminal} className={`foot-secret ${FOCUS}`}>
              <kbd>sudo</kbd> opens a terminal
            </button>
            <span className="foot-secret">
              <kbd>konami</kbd> code finds the Matrix
            </span>
            <span className="foot-secret">the bulb up top is a switch</span>
          </Column>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-center md:flex-row md:text-left">
          <div className="flex flex-col gap-1">
            <p className="font-mono text-sm italic text-white/50">"{site.footerQuote}"</p>
            <p className="font-mono text-xs text-white/40">{site.footerCopyright}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-xs text-white/40">
            <span className="inline-flex items-center gap-2">
              <span aria-hidden className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400/60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
              </span>
              Kolkata, IN
            </span>
            <span aria-hidden>·</span>
            <span>
              updated <time dateTime={__BUILD_DATE__}>{UPDATED}</time>
            </span>
            <span aria-hidden>·</span>
            <a
              href="#main"
              onClick={(e) => {
                e.preventDefault()
                window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
              }}
              className={`group inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-white/60 transition-colors hover:text-accent ${FOCUS}`}
            >
              back to top
              <TbArrowUp size={14} aria-hidden className="transition-transform duration-300 group-hover:-translate-y-1" />
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenTerminal}
          data-cursor="sudo"
          aria-label="Open hidden terminal easter egg"
          className={`mx-auto min-h-11 rounded-full px-3 font-mono text-xs text-white/30 transition-colors hover:text-accent active:text-accent ${FOCUS}`}
        >
          {'> type '}
          <span className="text-accent/70">sudo</span>
          {' to unlock a secret '}
          <span aria-hidden className="animate-pulse-dot">
            _
          </span>
        </button>
      </div>
    </footer>
  )
}
