import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { LibraryPage } from './components/library/LibraryPage'
import { ErrorBoundary } from './components/shared/ErrorBoundary'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <LibraryPage />
    </ErrorBoundary>
  </StrictMode>,
)
