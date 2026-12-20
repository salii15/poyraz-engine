import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { LOCALE_META, SUPPORTED_LOCALES } from '../packages/engine/src/i18n.ts'

test('all supported locales declare valid text direction metadata for document.dir', () => {
  for (const code of SUPPORTED_LOCALES) {
    const meta = LOCALE_META[code]
    assert.equal(meta.code, code)
    assert.ok(meta.dir === 'ltr' || meta.dir === 'rtl')
    assert.ok(meta.nativeName.length > 0)
  }
})

test('a11y stylesheet provides focus-visible, reduced-motion, high-contrast, and sr-only rules', async () => {
  const css = await readFile(new URL('../apps/client/src/a11y.css', import.meta.url), 'utf8')
  assert.match(css, /:focus-visible/)
  assert.match(css, /prefers-reduced-motion:\s*reduce/)
  assert.match(css, /prefers-contrast:\s*more/)
  assert.match(css, /\.sr-only/)
  assert.match(css, /\.skip-link/)
})
