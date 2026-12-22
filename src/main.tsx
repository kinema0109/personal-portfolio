import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/vt323/400.css'
import './styles.css'
import './skins/pixel-dark.css'
import App from './App'
import { PhaseProvider } from './daylight/PhaseProvider'
import { applyPhase, initialPhase } from './daylight/phase'
import { LocaleProvider } from './i18n/LocaleProvider'
import { applySkin, skinFromSearch } from './skins/skin'

// Before the first render, so the first frame is already the right time of day.
applyPhase(initialPhase().phase)
// Ember skin by default (?skin=classic for the old look), set before the first render.
applySkin(skinFromSearch(window.location.search))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <PhaseProvider>
        <App />
      </PhaseProvider>
    </LocaleProvider>
  </StrictMode>,
)
