/// <reference types="vite/client" />
import '@fontsource-variable/manrope'
import './i18n'
import './a11y.css'
import { createRoot } from 'react-dom/client'
import { t } from '@platform/engine/i18n'
import { Launcher } from './player'
const query = new URLSearchParams(location.search)
if (query.has('carrier')) {
  document.title = t('app.title.carrier')
  void import('./carrier').then((m) =>
    createRoot(document.getElementById('root')!).render(<m.Carrier />),
  )
} else if (
  import.meta.env.MODE === 'mobile' ||
  query.has('player') ||
  query.has('vehicle') ||
  query.has('coast') ||
  query.has('land') ||
  query.has('cinema') ||
  query.has('xr')
) {
  document.title = t('app.title.arcade')
  createRoot(document.getElementById('root')!).render(<Launcher />)
} else {
  if (query.has('demo')) {
    document.title = t('app.title.demo')
    void import('./demo')
  } else {
    document.title = t('app.title.studio')
    void import('./editor')
  }
}
