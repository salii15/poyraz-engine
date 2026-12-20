import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_LOCALE,
  I18n,
  SUPPORTED_LOCALES,
  detectInitialLocale,
  normalizeLocale,
} from '../packages/engine/src/i18n.ts'

test('default language is English and BCP-47 tags normalize cleanly', () => {
  assert.equal(DEFAULT_LOCALE, 'en')
  assert.deepEqual([...SUPPORTED_LOCALES], ['en', 'tr', 'es', 'de', 'fr', 'ja'])
  assert.equal(normalizeLocale(undefined), 'en')
  assert.equal(normalizeLocale('tr-TR'), 'tr')
  assert.equal(normalizeLocale('es-MX'), 'es')
  assert.equal(normalizeLocale('de_AT'), 'de')
  assert.equal(normalizeLocale('fr-CA'), 'fr')
  assert.equal(normalizeLocale('ja-JP'), 'ja')
  assert.equal(normalizeLocale('pt-BR'), 'en')
})

test('detectInitialLocale prefers ?lang query, then storage, defaulting to English', () => {
  const store = { getItem: () => 'tr' }
  assert.equal(detectInitialLocale({ search: '', storage: null }), 'en')
  assert.equal(detectInitialLocale({ search: '', storage: store }), 'tr')
  assert.equal(detectInitialLocale({ search: '?lang=es', storage: store }), 'es')
  assert.equal(detectInitialLocale({ search: '?lang=unknown', storage: store }), 'en')
})

test('I18n switches locales, interpolates parameters, falls back to English, and notifies subscribers', () => {
  const manager = new I18n('en')
  const seen: string[] = []
  const unsub = manager.subscribe((locale) => seen.push(locale))

  assert.equal(manager.t('xr.enterVR'), 'Enter VR')
  assert.equal(manager.t('xr.sessionFailed', { reason: 'denied' }), 'Failed to start XR session: denied')

  manager.setLocale('tr', false)
  assert.equal(manager.t('xr.enterVR'), 'VR Başlat')
  assert.equal(manager.t('xr.enterAR'), 'AR Başlat')

  manager.setLocale('es', false)
  assert.equal(manager.t('xr.enterVR'), 'Entrar en VR')

  manager.registerAll({
    en: { 'game.welcome': 'Welcome {name}' },
    tr: { 'game.welcome': 'Hoş geldin {name}' },
  })
  // Spanish lacks 'game.welcome', so it must fall back cleanly to English
  assert.equal(manager.t('game.welcome', { name: 'Poyraz' }), 'Welcome Poyraz')
  manager.setLocale('tr', false)
  assert.equal(manager.t('game.welcome', { name: 'Poyraz' }), 'Hoş geldin Poyraz')

  assert.deepEqual(seen, ['tr', 'es', 'tr'])
  unsub()
})
