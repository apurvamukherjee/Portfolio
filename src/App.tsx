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
            <Chapter index={1} number="02" title="Boot up" line="The lid is open and the screen is on. Here's who's typing." side="left">
              <ErrorBoundary>
                <CommandsContext.Provider value={commands}>
                  <Hero />
                </CommandsContext.Provider>
              </ErrorBoundary>
            </Chapter>
            <Chapter index={2} number="03" title="About me" line="A full-stack engineer from Kolkata, and how I like to work." side="left">
              <ErrorBoundary>
                <About />
              </ErrorBoundary>
            </Chapter>
            <Chapter index={3} number="04" title="The toolkit" line="What I reach for: the front end, the back end and native apps." side="left">
              <ErrorBoundary>
                <Skills />
              </ErrorBoundary>
            </Chapter>
            <Chapter
              index={4}
              number="05"
              title="The Mind Webs journey"
              line="From the founder's office to intern to software engineer, at one company."
              side="right"
            >
              <ErrorBoundary>
                <Experience />
              </ErrorBoundary>
            </Chapter>
            <Chapter index={5} number="06" title="Things I built" line={`${projects.length} projects, from multiplayer games to an app for the MacBook notch.`} side="left">
              <ErrorBoundary>
                <Projects />
              </ErrorBoundary>
              <ErrorBoundary>
                <LibraryTeaser />
              </ErrorBoundary>
            </Chapter>
            <Chapter index={6} number="07" title="Out in the world" line="Hackathons, conferences and meet-ups. Then, say hi." side="center">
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
