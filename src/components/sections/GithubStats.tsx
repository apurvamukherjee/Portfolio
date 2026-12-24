import { animate, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { knownLanguages } from '../../data/skills'
import { useGithubStats } from '../../hooks/useGithubStats'
import { useLeetCodeStats } from '../../hooks/useLeetCodeStats'
import { getLanguageIcon } from '../../lib/languageIcons'
import { appleEase } from '../../lib/motion'

interface Stat {
  value: number
  label: string
  /** Appended after the counted digits, e.g. "+" for a rounded floor like "550+". */
  suffix?: string
  /** Secondary line — the context that makes the headline number mean something. */
  detail?: string
}

/** Resume languages first (their preferred casing), then any GitHub-detected language not already covered. */
function mergeLanguages(resumeLanguages: string[], githubLanguages: string[]): string[] {
  const seen = new Set(resumeLanguages.map((lang) => lang.toLowerCase()))
  const extra = githubLanguages.filter((lang) => !seen.has(lang.toLowerCase()))
  return [...resumeLanguages, ...extra]
}

/**
 * Counts from 0 to `value` once the tile scrolls into view. Framer's `animate` drives a plain
 * number here rather than a motion value bound to the DOM, because the digits need `toLocaleString`
 * formatting on every frame — cheap at four tiles, and it keeps the markup a normal text node
 * that screen readers and `sr-only` fallbacks can still read.
 */
function useCountUp(value: number, active: boolean, reduced: boolean | null): number {
  const [display, setDisplay] = useState(reduced ? value : 0)

  useEffect(() => {
    if (reduced) {
      setDisplay(value)
      return
    }
    if (!active) return
    // Larger numbers get a slightly longer run so 196 doesn't blur past while 10 crawls.
    const duration = Math.min(1.6, 0.7 + Math.log10(Math.max(value, 1)) * 0.28)
    const controls = animate(0, value, {
      duration,
      ease: appleEase,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    })
    return () => controls.stop()
  }, [value, active, reduced])

  return display
}

/** One number on a manila tag, tied to the string. */
function StatTag({ value, label, detail, suffix, reduced }: Stat & { reduced: boolean | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -60px 0px' })
  const display = useCountUp(value, inView, reduced)

  return (
    <div ref={ref} className="tg-wrap">
      <svg aria-hidden viewBox="0 0 20 45" preserveAspectRatio="none" className="tg-loop">
        <path d="M10 0C2 14 3 30 10 40C17 30 18 14 10 0" />
      </svg>
      <div className="tg">
        <div className="tg-num" aria-label={`${value}${suffix ?? ''}`}>
          {display.toLocaleString('en-US')}
          {suffix}
        </div>
        <div className="tg-label">{label}</div>
        {detail && <div className="tg-detail">{detail}</div>}
      </div>
    </div>
  )
}

/**
 * Display figures, set by hand rather than read from the APIs above.
 * Live values at the time of writing: 532 solved, 196 active days, 28-day best streak.
 */
const DISPLAY_SOLVED = 550
const DISPLAY_ACTIVE_DAYS = 200
const DISPLAY_BEST_STREAK = 60

export function GithubStats() {
  const reduced = useReducedMotion()
  const stats = useGithubStats()
  const leetcode = useLeetCodeStats()

  const languages = mergeLanguages(knownLanguages, stats?.allLanguages ?? [])

  const tags: Stat[] = [
    // GitHub's own numbers, so this tag is left off the string until GitHub answers.
    ...(stats
      ? [
          {
            value: stats.publicRepos,
            label: 'Public repositories',
            detail:
              stats.totalContributions != null
                ? `${stats.totalContributions.toLocaleString('en-US')} all-time contributions`
                : undefined,
          },
        ]
      : []),
    {
      value: DISPLAY_SOLVED,
      suffix: '+',
      label: 'LeetCode problems solved',
      detail: leetcode ? `across ${leetcode.totalSubmissions.toLocaleString('en-US')} submissions` : undefined,
    },
    {
      value: DISPLAY_ACTIVE_DAYS,
      suffix: '+',
      label: 'Days solving problems',
      detail: `${DISPLAY_BEST_STREAK}+ day best streak`,
    },
    {
      value: languages.length,
      label: 'Languages shipped',
      detail: languages.slice(0, 3).join(' · '),
    },
  ]

  return (
    <div className="tg-line">
      <svg aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className="tg-string">
        <path d="M0 -10C12 10 30 14 50 11S90 8 100 -10" vectorEffect="non-scaling-stroke" />
      </svg>
      <span aria-hidden className="tg-nail" />
      <span aria-hidden className="tg-nail is-r" />
      <div className="tg-row">
        {tags.map((tag) => (
          <StatTag key={tag.label} {...tag} reduced={reduced} />
        ))}
      </div>
      <ul className="tp" aria-label="Languages">
        {languages.map((lang) => {
          const LangIcon = getLanguageIcon(lang)
          return (
            <li key={lang}>
              <LangIcon size={14} aria-hidden />
              {lang}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
