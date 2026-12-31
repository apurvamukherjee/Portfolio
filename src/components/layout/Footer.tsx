import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import type { IconType } from 'react-icons'
import { useInView, useReducedMotion } from 'framer-motion'
import { TbArrowUp, TbBrandGithub, TbBrandInstagram, TbBrandLinkedin, TbFileDescription } from 'react-icons/tb'
import { SiLeetcode } from 'react-icons/si'
import type { Theme } from '../../hooks/useTheme'
import { socialLinks, type SocialLink } from '../../data/social'
import { navLinks } from '../../data/nav'
import { site } from '../../data/site'
import { ScrambleText } from '../sections/HeroEffects'
import { jumpToSection } from '../../lib/sectionTransition'
import { useUi } from '../../lib/ui'
import { FooterName, type NameHandle } from './footer/FooterName'
import { inkColour } from './footer/inks'
import { NAME } from './footer/nameStage'
import { Pegged, PrintLine, PrintScene, type Scene } from './footer/PrintLine'
import { spill } from './footer/spill'
import './footer/Footer.css'

const linkTo = (icon: SocialLink['icon']) => socialLinks.find((l) => l.icon === icon)?.href ?? ''
const MAIL_HREF = linkTo('mail')
const EMAIL = MAIL_HREF.replace('mailto:', '')
const COPIED_MS = 1800
const BUILT_WITH = ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS 4', 'Framer Motion']
const UPDATED = new Date(`${__BUILD_DATE__}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** `ink` is the print's colour on the loop in inks.ts, and the colour it drips into the name. */
const MAIL_INK = 0
const PRINTS: { scene: Scene; label: string; href: string; icon: IconType; ink: number }[] = [
  { scene: 'resume', label: 'Resume', href: site.resumeHref, icon: TbFileDescription, ink: 2 },
  { scene: 'linkedin', label: 'LinkedIn', href: linkTo('linkedin'), icon: TbBrandLinkedin, ink: 5 },
  { scene: 'github', label: 'GitHub', href: linkTo('github'), icon: TbBrandGithub, ink: 6 },
  { scene: 'instagram', label: 'Instagram', href: linkTo('instagram'), icon: TbBrandInstagram, ink: 7 },
  { scene: 'leetcode', label: 'LeetCode', href: linkTo('leetcode'), icon: SiLeetcode, ink: 1 },
]
const DRIP_EVERY_MS = 450
/** Left alone, one print after another lets a drop go this often. */
const SELF_DRIP_MS = 3600

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2'

interface FooterProps {
  theme: Theme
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
      className={`foot-link group relative inline-flex min-h-8 items-center font-mono text-sm text-(--ft-text) transition-colors hover:text-(--ft-strong) ${FOCUS} rounded-sm`}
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

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 text-left">
      <p className="mb-1 font-mono text-xs uppercase tracking-[0.2em] text-(--ft-soft)">{`// ${title}`}</p>
      {children}
    </div>
  )
}

/** The end of the case: my links hung out to dry on a red string, the map of the site, and my name
    as a tray of ink that every one of them drips into. */
export function Footer({ theme, onOpenTerminal }: FooterProps) {
  const ref = useRef<HTMLElement>(null)
  const name = useRef<NameHandle>(null)
  const inView = useInView(ref, { once: true, amount: 0.1 })
  const reduced = useReducedMotion() ?? false
  const [copied, setCopied] = useState(false)
  const [inked, setInked] = useState<boolean[]>(() => NAME.split('').map(() => false))
  const [closed, setClosed] = useState(false)
  const solved = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const lastDrip = useRef(0)
  const openPalette = () => useUi.getState().setOverlay('palette')

  const drip = useCallback(
    (from: HTMLElement, ink: number, { drops = 1, mine = true } = {}) => {
      const now = performance.now()
      if (reduced || !ref.current || (drops === 1 && now - lastDrip.current < DRIP_EVERY_MS)) return
      lastDrip.current = now
      for (let i = 0; i < drops; i++) {
        setTimeout(() => ref.current && spill(from, ref.current, inkColour(ink, theme), (x) => name.current?.drop(x, ink, mine)), i * 130)
      }
    },
    [reduced, theme],
  )

  const onInked = useCallback((letters: boolean[]) => {
    setInked(letters)
    if (solved.current || !letters.every(Boolean)) return
    solved.current = true
    setClosed(true)
    name.current?.surge()
  }, [])

  // While the name is on screen the floating corner buttons step aside, so nothing covers it.
  useEffect(() => {
    const el = ref.current?.querySelector('.ft-name')
    if (!el) return
    const root = document.documentElement
    const watch = new IntersectionObserver(([entry]) => root.toggleAttribute('data-foot-name', entry.isIntersecting))
    watch.observe(el)
    return () => {
      watch.disconnect()
      root.removeAttribute('data-foot-name')
    }
  }, [reduced])

  // The prints aren't dry: while they are on screen, one lets a drop go every few seconds.
  useEffect(() => {
    const lines = ref.current?.querySelector('.ft-lines')
    if (!lines || reduced) return
    const prints = [...lines.querySelectorAll<HTMLElement>('.ft-print')]
    const inks = [MAIL_INK, ...PRINTS.map((p) => p.ink)]
    let turn = 0
    let id = 0
    const watch = new IntersectionObserver(([entry]) => {
      clearInterval(id)
      if (!entry.isIntersecting) return
      id = window.setInterval(() => {
        const i = (turn++ * 5 + 2) % prints.length
        if (!document.hidden) drip(prints[i], inks[i], { mine: false })
      }, SELF_DRIP_MS)
    })
    watch.observe(lines)
    return () => {
      clearInterval(id)
      watch.disconnect()
    }
  }, [drip, reduced])

  function copyEmail(from: HTMLElement) {
    navigator.clipboard.writeText(EMAIL).then(
      () => {
        setCopied(true)
        drip(from, MAIL_INK, { drops: 3 })
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(false), COPIED_MS)
      },
      // Clipboard blocked (insecure context, denied permission): the mail app is the next best thing.
      () => {
        window.location.href = MAIL_HREF
      },
    )
  }

  const ridePhoto = useUi((s) => s.ridePhoto)
  const sectionLink = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (jumpToSection(id)) e.preventDefault()
  }

  const drips = (ink: number) => ({
    onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => drip(e.currentTarget, ink),
    onFocus: (e: React.FocusEvent<HTMLElement>) => drip(e.currentTarget, ink),
  })
  const [resume, ...profiles] = PRINTS.map((p, i) => (
    <Pegged key={p.scene} order={i + 1} ink={inkColour(p.ink, theme)}>
      <a href={p.href} target="_blank" rel="noopener noreferrer" className={`ft-print ${FOCUS}`} {...drips(p.ink)}>
        <span className="ft-shot">
          <PrintScene scene={p.scene} />
          {p.scene !== 'resume' && <p.icon aria-hidden className="ft-shot-icon" />}
        </span>
        <span className="ft-caption">{p.label}</span>
      </a>
    </Pegged>
  ))

  return (
    <footer ref={ref} id="contact" data-developed={inView || undefined} className="site-footer relative w-full overflow-hidden pt-16">
      <div className="relative flex flex-col items-center gap-3 px-6 text-center">
        {/* One colour, not the site's gradient text: Safari's engine draws nothing for a gradient over the scramble's overlay. */}
        <p className="font-mono text-3xl font-bold leading-tight text-accent md:text-5xl md:leading-tight">
          <ScrambleText text="getInTouch();" play={inView} />
        </p>
        <p className="max-w-md text-sm text-(--ft-text) md:text-base">{site.summary}</p>
      </div>

      <div className="ft-lines">
        <PrintLine key={ridePhoto ? 'ridden' : 'plain'} reduced={reduced}>
          <Pegged order={0} ink={inkColour(MAIL_INK, theme)} wide>
            <button type="button" onClick={(e) => copyEmail(e.currentTarget)} data-cursor="copy" className={`ft-print ft-postcard ${FOCUS}`} {...drips(MAIL_INK)}>
              <span aria-hidden className="ft-stampbox">
                <svg viewBox="0 0 24 30" focusable="false">
                  <path d="M12 0v7" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M9.4 7h5.2v4.2H9.4z" fill="currentColor" />
                  <path d="M12 11c4.6 0 7.4 3.2 7.4 7.2S16.4 26 12 26s-7.4-3.8-7.4-7.8S7.4 11 12 11z" fill="currentColor" opacity="0.8" />
                </svg>
              </span>
              <span className="ft-postcard-to">to: Apurva, Kolkata</span>
              <span className="ft-postcard-mail">{EMAIL}</span>
              <span className="ft-caption" aria-live="polite">
                {copied ? 'Copied to clipboard' : 'Copy my email'}
              </span>
            </button>
          </Pegged>
          {resume}
          {ridePhoto && (
            <Pegged order={2} ink="#1b2348">
              <button type="button" onClick={() => useUi.getState().setOverlay('ride')} data-cursor="ride again" className={`ft-print ft-ridden ${FOCUS}`}>
                <span className="ft-shot">
                  <img src={ridePhoto} alt="Me on Howrah Bridge at night. Ride again" className="ft-scene object-cover" />
                </span>
                <span aria-hidden className="ft-caption">
                  2:41 AM
                </span>
              </button>
            </Pegged>
          )}
        </PrintLine>
        <PrintLine reduced={reduced}>{profiles}</PrintLine>
      </div>

      <div className="relative mx-auto flex max-w-6xl flex-col gap-12 px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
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
              <span key={t} className="inline-flex min-h-8 items-center font-mono text-sm text-(--ft-soft) transition-colors hover:text-(--ft-strong)">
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
            <span className="foot-secret">the prints aren't dry yet</span>
          </Column>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-(--ft-line) pt-6 text-center md:flex-row md:text-left">
          <div className="flex flex-col gap-1">
            <p className="font-mono text-sm italic text-(--ft-text)">"{site.footerQuote}"</p>
            <p className="font-mono text-xs text-(--ft-soft)">{site.footerCopyright}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-xs text-(--ft-soft)">
            <span className="inline-flex items-center gap-2">
              <span aria-hidden className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500/60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
              Kolkata, IN
            </span>
            <span aria-hidden>·</span>
            <span>
              updated <time dateTime={__BUILD_DATE__}>{UPDATED}</time>
            </span>
            <span aria-hidden className="max-sm:hidden">·</span>
            <a
              href="#main"
              onClick={(e) => {
                e.preventDefault()
                window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
              }}
              className={`group inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-(--ft-text) transition-colors hover:text-accent ${FOCUS}`}
            >
              back to top
              <TbArrowUp size={14} aria-hidden className="transition-transform duration-300 group-hover:-translate-y-1" />
            </a>
          </div>
        </div>
      </div>

      <div className="ft-case">
        <button type="button" onClick={onOpenTerminal} data-cursor="sudo" aria-label="Open hidden terminal easter egg" className={`ft-sudo ${FOCUS}`}>
          {'> type '}
          <span className="text-accent">sudo</span>
          {' to unlock a secret '}
          <span aria-hidden className="animate-pulse-dot">
            _
          </span>
        </button>
        <p className="ft-verdict" aria-live="polite">
          {closed ? (
            <a href={MAIL_HREF} className={`ft-verdict-text ${FOCUS}`}>
              that's my whole story. tell me yours
            </a>
          ) : (
            <span className="ft-verdict-text">
              ink all six letters{' '}
              <span aria-hidden className="ft-tally">
                {NAME.split('').map((letter, i) => (
                  <span key={i} data-on={inked[i] || undefined} style={{ color: inked[i] ? inkColour(i * 3 + 1, theme) : undefined }}>
                    {letter}
                  </span>
                ))}
              </span>
            </span>
          )}
          <span className="ft-stamp" data-closed={closed || undefined}>
            case {closed ? 'closed' : 'open'}
          </span>
        </p>
      </div>
      <FooterName ref={name} theme={theme} reduced={reduced} onInked={onInked} />
    </footer>
  )
}
