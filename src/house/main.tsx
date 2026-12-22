import { createRoot } from 'react-dom/client'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/vt323/400.css'
import '../styles.css'
import '../skins/pixel-dark.css'
import './house.css'
import { LocaleProvider } from '../i18n/LocaleProvider'
import { applySkin, skinFromSearch } from '../skins/skin'
import { House } from './House'

applySkin(skinFromSearch(window.location.search))
createRoot(document.getElementById('root')!).render(
  <LocaleProvider>
    <House />
  </LocaleProvider>,
)
