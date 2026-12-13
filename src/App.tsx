import { lazy, Suspense, useMemo, useState } from 'react'
import { useTheme } from './hooks/useTheme'
import { useReducedMotion } from 'framer-motion'
import { useCommandPaletteShortcut } from './hooks/useCommandPaletteShortcut'
import { useKeySequence } from './hooks/useKeySequence'
import { IntroContext } from './hooks/useIntro'
import { CommandsContext } from './hooks/useCommands'
import { buildCommands } from './data/commands'
import { useUi } from './lib/ui'
import { MatrixRain } from './components/shared/MatrixRain'
import { CursorSpotlight } from './components/shared/CursorSpotlight'
import { ScrollProgressBar } from './components/shared/ScrollProgressBar'
import { ErrorBoundary } from './components/shared/ErrorBoundary'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { FloatingResumeButton } from './components/layout/FloatingResumeButton'
import { BackToTopButton } from './components/layout/BackToTopButton'
import { VisorNotch } from './components/layout/VisorNotch'
import { Hero } from './components/sections/Hero'
import { Workstation } from './components/sections/workstation/Workstation'
import { About } from './components/sections/About'
import { Skills } from './components/sections/Skills'
import { Experience } from './components/sections/Experience'
import { Projects } from './components/sections/Projects'
import { Leadership } from './components/sections/Leadership'
import { Chapter } from './components/story/Chapter'
import { LibraryTeaser } from './components/story/LibraryTeaser'
import { SayHi } from './components/story/SayHi'
import { projects } from './data/projects'


// Lazy: Preloader pulls in the dotlottie player (only needed once per session, first visit),
// and CommandPalette/Terminal are overlays that stay invisible until explicitly opened —
// none of the three belong in the critical initial bundle.
const Preloader = lazy(() => import('./components/layout/Preloader').then((m) => ({ default: m.Preloader })))
const CommandPalette = lazy(() =>
  import('./components/shared/CommandPalette').then((m) => ({ default: m.CommandPalette })),
)
const Terminal = lazy(() => import('./components/shared/Terminal').then((m) => ({ default: m.Terminal })))

const INTRO_SESSION_KEY = 'portfolio-intro-seen'
const SUDO_SEQUENCE = ['s', 'u', 'd', 'o']
const BACKTICK_SEQUENCE = ['`']
const TILDE_SEQUENCE = ['~']
const KONAMI_SEQUENCE = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a']

function hasSeenIntro(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

function App() {
  const { theme, toggle } = useTheme()
  const reducedMotion = useReducedMotion() ?? false
  const [introDone, setIntroDone] = useState(() => reducedMotion || hasSeenIntro())
  const overlay = useUi((s) => s.overlay)
  const matrix = useUi((s) => s.matrix)
  const { setOverlay, closeOverlay, unlockMatrix } = useUi.getState()
  const commands = useMemo(() => buildCommands({ theme, onToggleTheme: toggle }), [theme, toggle])

  const handleIntroComplete = () => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1')
    } catch {
      // sessionStorage unavailable — intro will just replay next load, acceptable fallback
    }
    setIntroDone(true)
  }

  useCommandPaletteShortcut(() => setOverlay(useUi.getState().overlay === 'palette' ? 'none' : 'palette'))
  useKeySequence(SUDO_SEQUENCE, () => setOverlay('terminal'))
  useKeySequence(KONAMI_SEQUENCE, unlockMatrix)
  // Quake-style console: ` or ~ drops the terminal, like a game's dev console.
  useKeySequence(BACKTICK_SEQUENCE, () => setOverlay('terminal'))
  useKeySequence(TILDE_SEQUENCE, () => setOverlay('terminal'))

  return (
    <IntroContext.Provider value={introDone}>
      {!introDone && (
        <Suspense fallback={<div className="fixed inset-0 z-[999] bg-surface" />}>
          <Preloader onComplete={handleIntroComplete} />
        </Suspense>
      )}
      <MatrixRain theme={theme} unlocked={matrix} />
      <CursorSpotlight />
      <ScrollProgressBar />
      <div aria-hidden className="film-grain" />
      <Navbar theme={theme} onToggleTheme={toggle} />
      <VisorNotch />

      <main className="relative">
        <ErrorBoundary>
          <Workstation>
            <Chapter index={1} number="02" next="Under the hood" title="Lid open" line="I'm Apurva, a software engineer in Kolkata. Most days that means React, React Native and a Node API behind them." side="left">
              <ErrorBoundary>
                <CommandsContext.Provider value={commands}>
                  <Hero />
                </CommandsContext.Provider>
              </ErrorBoundary>
            </Chapter>
            <Chapter index={2} number="03" next="What's on the machine" title="Under the hood" line="KIIT CSE, class of '26. Weekends go to a 2014 CBR250R and the odd trek in Uttarakhand." side="left">
              <ErrorBoundary>
                <About />
              </ErrorBoundary>
            </Chapter>
            <Chapter index={3} number="04" next="One company, three jobs" title="What's on the machine" line="TypeScript and React up front, Node and Express behind it, React Native when it has to live on a phone." side="left">
              <ErrorBoundary>
                <Skills />
              </ErrorBoundary>
            </Chapter>
            <Chapter
              index={4}
              number="05"
              next={`${projects.length} things I built`}
              title="One company, three jobs"
              line="Mind Webs Venture: four months in the founder's office, ten as an intern, full-time since August 2026."
              side="right"
            >
              <ErrorBoundary>
                <Experience />
              </ErrorBoundary>
            </Chapter>
            <Chapter index={5} number="06" next="Out of the room" title={`${projects.length} things I built`} line="A Kolkata take on Monopoly for up to eight players, a notch app I use every day, and the rest of the shelf." side="left">
              <ErrorBoundary>
                <Projects />
              </ErrorBoundary>
              <ErrorBoundary>
                <LibraryTeaser />
              </ErrorBoundary>
            </Chapter>
            <Chapter index={6} number="07" title="Out of the room" line="Four days pitching at IMC 2025 in Delhi, judging DriveBlaze at UEM Kolkata. Then, say hi." side="center">
              <ErrorBoundary>
                <Leadership />
              </ErrorBoundary>
              <SayHi />
            </Chapter>
          </Workstation>
        </ErrorBoundary>
      </main>

      <Footer onOpenTerminal={() => setOverlay('terminal')} />
      <FloatingResumeButton />
      <BackToTopButton />

      <Suspense fallback={null}>
        <CommandPalette open={overlay === 'palette'} onClose={() => closeOverlay('palette')} commands={commands} />
        <Terminal open={overlay === 'terminal'} onClose={() => closeOverlay('terminal')} commands={commands} />
      </Suspense>
    </IntroContext.Provider>
  )
}

export default App
