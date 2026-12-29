import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { initializePoki } from './game/poki'
import { FULL_VIEWPORT, IS_IOS, IS_POKI } from './game/platform'

if (FULL_VIEWPORT) document.documentElement.classList.add('full-viewport')

if (IS_POKI) {
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement) return
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault()
  })
  window.addEventListener('wheel', (event) => event.preventDefault(), { passive: false })
}

await initializePoki()
if (IS_IOS) await (await import('./game/nativeSave')).initializeNativeSave()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
