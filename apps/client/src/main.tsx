/// <reference types="vite/client" />
import '@fontsource-variable/manrope'
import { createRoot } from 'react-dom/client'
import { Launcher } from './player'
const query = new URLSearchParams(location.search)
if (query.has('carrier')) {
  document.title = 'Poyraz 07 • Güverte uçuşu'
  void import('./carrier').then((m) =>
    createRoot(document.getElementById('root')!).render(<m.Carrier />),
  )
} else if (
  import.meta.env.MODE === 'mobile' ||
  query.has('player') ||
  query.has('vehicle') ||
  query.has('coast') ||
  query.has('land') ||
  query.has('cinema')
) {
  document.title = 'Poyraz Arcade'
  createRoot(document.getElementById('root')!).render(<Launcher />)
} else {
  if (query.has('demo')) {
    document.title = 'Poyraz • Fener Adası'
    void import('./demo')
  } else {
    document.title = 'Poyraz Studio'
    void import('./editor')
  }
}
