import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { initServiceWorker } from './app/UpdateBanner'
import { startPhotos } from './photoStore'
import { savedText } from './store'
import '@fontsource-variable/figtree/wght.css'
import '@fontsource-variable/bricolage-grotesque/wght.css'
import './styles.css'
import './look.css'

initServiceWorker()

// Fotos eigener Rezepte zuerst: ohne sie sähe der Abgleich Rezepte mit fehlendem Foto
void startPhotos(savedText()).then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
