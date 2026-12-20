import { test, expect, type Page } from '@playwright/test'
function monitor(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 800))
  })
  return errors
}
test('edit rain and snow on the training course and drive', async ({ page }) => {
  test.setTimeout(160000)
  const errors = monitor(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await page.getByText('Hazır sahneler', { exact: true }).click()
  await button('Dağ Sürüşü').click()
  await button('Projeyi aç').click()
  await button('Dünya').click()
  await expect(page.getByLabel('Araç tipi')).toHaveValue('truck')
  await page.getByLabel('Hava durumu').selectOption('snow')
  await page.waitForTimeout(1300)
  await page.getByLabel('Hava durumu').selectOption('rain')
  await button('Oyna').click()
  await expect(page.locator('.instruments')).toContainText('D1', { timeout: 30000 })
  await page.keyboard.down('w')
  await expect(page.locator('.pz-hud small')).toHaveText(/[1-9]\d* km\/sa/, { timeout: 35000 })
  await page.keyboard.up('w')
  await page.screenshot({ path: test.info().outputPath('rain.png') })
  expect(errors).toEqual([])
})
test.describe('mobile flight and marine', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('load packages and operate touch controls', async ({ page }) => {
    test.setTimeout(160000)
    const errors = monitor(page)
    const touch = await page.context().newCDPSession(page)
    await page.goto('/?player')
    for (const [file, gauge] of [
      ['Flight-School', 'TAS'],
      ['Open-Sea', 'Dümen'],
    ] as const) {
      await page.getByLabel('Oyun dosyası').setInputFiles('examples/' + file + '.poygame')
      await expect(page.locator('.instruments')).toContainText(gauge, { timeout: 35000 })
      const tip = await page.locator('.pz-tip').boundingBox()
      expect(tip!.height).toBeLessThan(120)
      const stick = page.locator('.pz-stick:not(.pitch)')
      const b = (await stick.boundingBox())!
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + 55, y: b.y + 16 }],
      })
      await expect(page.locator('.pz-hud small')).toHaveText(/[1-9]\d* km\/sa/, { timeout: 35000 })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      if (gauge === 'TAS') await page.locator('.pitch').tap({ position: { x: 55, y: 84 } })
      await page.screenshot({ path: test.info().outputPath(file + '.png') })
      await page.setViewportSize({ width: 844, height: 390 })
      await page.getByLabel('Aracı sıfırla').tap()
      await page.getByLabel('Oyundan çık').tap()
    }
    expect(errors).toEqual([])
  })
})
