import './index.css'
import { createRoot } from 'react-dom/client'
import { NightRide } from './components/ride/NightRide'
createRoot(document.getElementById('root')!).render(<NightRide dusk={new URLSearchParams(location.search).has('dusk')} onClose={() => {}} />)
