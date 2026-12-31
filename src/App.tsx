import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useTheme } from './hooks/useTheme'
import { useReducedMotion } from 'framer-motion'
import { useCommandPaletteShortcut } from './hooks/useCommandPaletteShortcut'
import { useKeySequence } from './hooks/useKeySequence'
import { IntroContext } from './hooks/useIntro'
import { CommandsContext } from './hooks/useCommands'
import { buildCommands } from './data/commands'
import { listenForPresses } from './lib/pressSounds'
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
import { HeroBoard } from './components/sections/heroboard/HeroBoard'
import { About } from './components/sections/About'
import { Skills } from './components/sections/Skills'
import { Experience } from './components/sections/Experience'
import { Projects } from './components/sections/Projects'
import { Lift } from './components/story/Lift'
import { Slab } from './components/story/Slab'
import { Leadership } from './components/sections/Leadership'
import { Preloader } from './components/layout/Preloader'
import { INTRO_SLOW } from './lib/introSpeed'
import { DEEP_LINK, useDeepLink } from './hooks/useDeepLink'
import { loadRide } from './components/ride/loadRide'

// Lazy: CommandPalette and Terminal are overlays that stay invisible until explicitly opened, so
// neither belongs in the first bundle. The Preloader is not lazy: it is under 2 KB, and loading it
// separately only added a black wait before the bulb could come on.
const CommandPalette = lazy(() =>
  import('./components/shared/CommandPalette').then((m) => ({ default: m.CommandPalette })),
)
const Terminal = lazy(() => import('./components/shared/Terminal').then((m) => ({ default: m.Terminal })))
const NightRide = lazy(loadRide)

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
  const [seenBefore] = useState(() => !INTRO_SLOW && hasSeenIntro())
  // Two steps: the board may start its entrance once the bulb is on (`lit`), and the dark sheet
  // goes once the light has spread (`introDone`).
  // A link straight to a section (say #projects) skips the lights-on intro and lands on it.
  const [lit, setLit] = useState(() => reducedMotion || !!DEEP_LINK)
  const [introDone, setIntroDone] = useState(() => reducedMotion || !!DEEP_LINK)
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
    setLit(true)
    setIntroDone(true)
  }

  useEffect(listenForPresses, [])
  useDeepLink()
  useCommandPaletteShortcut(() => setOverlay(useUi.getState().overlay === 'palette' ? 'none' : 'palette'))
  useKeySequence(SUDO_SEQUENCE, () => setOverlay('terminal'))
  useKeySequence(KONAMI_SEQUENCE, unlockMatrix)
  // Quake-style console: ` or ~ drops the terminal, like a game's dev console.
  useKeySequence(BACKTICK_SEQUENCE, () => setOverlay('terminal'))
  useKeySequence(TILDE_SEQUENCE, () => setOverlay('terminal'))

  return (
    <IntroContext.Provider value={lit}>
      {!introDone && (
        <Preloader short={seenBefore} onLit={() => setLit(true)} onComplete={handleIntroComplete} />
      )}
      <MatrixRain theme={theme} unlocked={matrix} />
      <CursorSpotlight />
      <ScrollProgressBar />
      <div aria-hidden className="film-grain" />
      <Navbar theme={theme} onToggleTheme={toggle} />
      <VisorNotch />

      <main id="main" tabIndex={-1} className="relative outline-none">
        <ErrorBoundary>
          <HeroBoard />
        </ErrorBoundary>
        {/* The rest of the building, one floor down at a time. */}
        <div className="bld">
          <Lift />
          <Slab to="projects" />
          <ErrorBoundary>
            <Projects />
          </ErrorBoundary>
          <Slab to="intro" />
          <ErrorBoundary>
            <CommandsContext.Provider value={commands}>
              <Hero />
            </CommandsContext.Provider>
          </ErrorBoundary>
          <Slab to="about" />
          <ErrorBoundary>
            <About />
          </ErrorBoundary>
          <Slab to="skills" />
          <ErrorBoundary>
            <Skills />
          </ErrorBoundary>
          <Slab to="experience" />
          <ErrorBoundary>
            <Experience />
          </ErrorBoundary>
          <Slab to="leadership" />
          <ErrorBoundary>
            <Leadership />
          </ErrorBoundary>
          <Slab to="contact" />
        </div>
      </main>

      <Footer theme={theme} onOpenTerminal={() => setOverlay('terminal')} />
      <FloatingResumeButton />
      <BackToTopButton />

      <Suspense fallback={null}>
        <CommandPalette open={overlay === 'palette'} onClose={() => closeOverlay('palette')} commands={commands} />
        <Terminal open={overlay === 'terminal'} onClose={() => closeOverlay('terminal')} commands={commands} />
      </Suspense>
      {/* A whole city, so it is only sent for when somebody starts the bike. */}
      {overlay === 'ride' && (
        <ErrorBoundary>
          <Suspense fallback={null}>
            <NightRide dusk={theme === 'light'} onClose={() => closeOverlay('ride')} />
          </Suspense>
        </ErrorBoundary>
      )}
    </IntroContext.Provider>
  )
}

export default App
