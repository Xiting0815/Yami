import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { initServiceWorker } from './app/UpdateBanner'
import './styles.css'
import './themes.css'

// Design-Vorschau: nur mit ?theme=a|b|c in der Adresse (ohne Parameter bleibt alles wie bisher)
const previewTheme = new URLSearchParams(location.search).get('theme')
if (previewTheme && /^[abc]$/.test(previewTheme)) document.documentElement.dataset.theme = previewTheme

initServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
