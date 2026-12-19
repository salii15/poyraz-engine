import { test, expect } from '@playwright/test'
for (const mobile of [true, false]) {
  test(
    'carrier deck, launch and orbit ' + (mobile ? 'touch' : 'desktop'),
    async ({ browser }, info) => {
      test.setTimeout(240000)
      const page = await browser.newPage({
        hasTouch: mobile,
        isMobile: mobile,
        viewport: mobile ? { width: 844, height: 390 } : { width: 1120, height: 630 },
      })
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error' || /INVALID_OPERATION/.test(m.text())) errors.push(m.text())
      })
      await page.goto('/?carrier')
      const scene = page.locator('.sortie')
      await expect(scene).toHaveAttribute('data-profile', mobile ? 'eco' : 'full', {
        timeout: 45000,
      })
      const capture = async (name: string) => {
        await page.waitForTimeout(700)
        await page.screenshot({ path: info.outputPath(name + '.jpg'), quality: 94, timeout: 60000 })
      }
      await capture('deck')
      const key = async (k: string, button: string) => {
        if (mobile) await page.getByRole('button', { name: button }).tap({ timeout: 30000 })
        else await page.keyboard.press(k)
      }
      await key('c', 'Kamera')
      await capture('chase')
      await key('c', 'Kamera')
      await key('v', 'Hava')
      await capture('cockpit')
      await key('c', 'Kamera')
      await capture('fleet')
      await key('Space', 'Kalkış')
      await expect(scene).toHaveAttribute('data-phase', 'flight', { timeout: 125000 })
      await key('o', 'Gemi turu')
      await expect(page.getByText('Otomatik tur')).toBeVisible({ timeout: 20000 })
      await key('c', 'Kamera')
      await key('c', 'Kamera')
      await capture('orbit')
      await key('r', 'Yeniden başlat')
      await expect(scene).toHaveAttribute('data-phase', 'ready', { timeout: 20000 })
      expect(errors).toEqual([])
      await page.close()
    },
  )
}
