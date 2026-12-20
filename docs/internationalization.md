# Internationalization (i18n) Guide

Poyraz Engine is designed for global developers and players. **English (`en`) is the default language**, with built-in multi-language support across the engine, Poyraz Studio, and Poyraz Arcade.

## Built-in Locales

| Code | Language | Native Name | Status |
| --- | --- | --- | --- |
| `en` | English | English | Default · core UI and XR |
| `tr` | Turkish | Türkçe | Core UI and XR |
| `es` | Spanish | Español | Core UI and XR |
| `de` | German | Deutsch | Core UI & XR |
| `fr` | French | Français | Core UI & XR |
| `ja` | Japanese | 日本語 | Core UI & XR |

Missing catalog entries fall back to English when an English translation exists. Some panels still use fixed labels. Saved project titles, user-authored text and example content keep their original language.

---

## Switching Languages

### 1. In the UI
- **Poyraz Studio**: Use the globe language selector in the top-right toolbar.
- **Poyraz Arcade**: Use the language selector in the top-right corner of the launcher.

Your preference is saved automatically in `localStorage` under `poyraz.locale` and synchronizes `<html lang="...">`.

### 2. Via URL Query Parameter
Force any supported locale on launch using `?lang=`:

```text
http://localhost:5173/?lang=en   # English (Default)
http://localhost:5173/?lang=tr   # Turkish
http://localhost:5173/?lang=es   # Spanish
http://localhost:5173/?lang=de   # German
http://localhost:5173/?lang=fr   # French
http://localhost:5173/?lang=ja   # Japanese
```

---

## Using the i18n API in Games & Plugins

Import directly from `@platform/engine/i18n` (or `@platform/engine`):

```ts
import { i18n, registerMessages, setLocale, t } from '@platform/engine/i18n'

registerMessages({
  en: {
    'quest.collect': 'Collect {count} crystals',
  },
  tr: {
    'quest.collect': '{count} kristal topla',
  },
  es: {
    'quest.collect': 'Recoge {count} cristales',
  },
})

console.log(t('quest.collect', { count: 5 })) // "Collect 5 crystals"

const stop = i18n.subscribe((locale) => {
  console.log('Active locale changed to:', locale)
})

setLocale('tr')
console.log(t('quest.collect', { count: 5 })) // "5 kristal topla"
stop()
```

### React Components
Inside `apps/client`, use the `useI18n()` hook from `apps/client/src/i18n.tsx`:

```tsx
import { useI18n } from './i18n'

export function Greeting() {
  const { t, locale, setLocale } = useI18n()
  return <button onClick={() => setLocale(locale === 'en' ? 'es' : 'en')}>{t('studio.play')}</button>
}
```

---

## Contributing a New Language

Adding a new language is one of the best first contributions to Poyraz Engine!

1. Add the locale code to `SUPPORTED_LOCALES` and `LOCALE_META` in `packages/engine/src/i18n.ts`.
2. Add core engine & XR translations to `coreCatalogs` in `packages/engine/src/i18n.ts`.
3. Add Studio & Arcade UI strings to `uiCatalogs` in `apps/client/src/i18n.tsx`.
4. Add a quick check in `tests/i18n.test.ts` and run `pnpm check && pnpm test`.
5. Open a Pull Request!
