import { test, expect, type Page } from '@playwright/test'

async function openScene(page: Page) {
  const model = page.waitForResponse((r) => r.url().endsWith('.glb'))
  await page.goto('/?demo')
  expect((await model).ok()).toBe(true)
  await expect(page.getByRole('heading', { name: 'Fener Adası' })).toBeVisible()
  await expect(page.getByLabel('Performans', { exact: true })).toHaveText(/\d+\s*FPS/)
}
test('WebGL, camera, day cycle, pause, sound and renderer settings', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await openScene(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Sesi aç').click()
  await button('Sesi kapat').click()
  await page.mouse.move(560, 405)
  await page.mouse.down()
  await page.mouse.move(765, 405, { steps: 8 })
  await page.mouse.up()
  await page.mouse.wheel(0, -100)
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(220)
  await page.keyboard.up('ArrowLeft')
  await button('Duraklat').click()
  // Compare only the scene, excluding CSS transitions on the toolbar and toast.
  const canvas = {
    screenshot: () => page.screenshot({ clip: { x: 320, y: 155, width: 560, height: 455 } }),
  }
  await page.waitForTimeout(200)
  const stopped = await canvas.screenshot()
  expect((await canvas.screenshot()).equals(stopped)).toBe(true)
  await button('Kamerayı sıfırla').click()
  await expect(page.getByRole('status')).toHaveText('Sahne duraklatıldı')
  const reset = await canvas.screenshot()
  expect(reset.equals(stopped)).toBe(false)
  await button('Gece').click()
  expect((await canvas.screenshot()).equals(reset)).toBe(false)
  await button('Devam et').click()
  await button('Gün batımı').click()
  await expect(button('Gün batımı')).toHaveAttribute('aria-pressed', 'true')
  await button('Ayarlar').click()
  await page.getByRole('combobox').selectOption('low')
  await expect(page.getByText('WebGL 2')).toBeVisible()
  await button('Kapat').click()
  expect(errors).toEqual([])
})
test('portrait touch, pinch and rotation to landscape', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  await openScene(page)
  await page.getByRole('button', { name: 'Gün batımı' }).tap()
  const cdp = await page.context().newCDPSession(page)
  for (const [type, points] of [
    [
      'touchStart',
      [
        { x: 163, y: 400 },
        { x: 227, y: 400 },
      ],
    ],
    [
      'touchMove',
      [
        { x: 112, y: 400 },
        { x: 278, y: 400 },
      ],
    ],
    ['touchEnd', []],
  ] as const)
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...points] })
  await page.waitForTimeout(200)
  await page.getByRole('button', { name: 'Duraklat' }).tap()
  const capture = () => page.screenshot({ clip: { x: 25, y: 280, width: 340, height: 240 } })
  const zoom = await capture()
  await page.getByRole('button', { name: 'Kamerayı sıfırla' }).tap()
  expect((await capture()).equals(zoom)).toBe(false)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.getByRole('button', { name: 'Devam et' }).tap()
  await expect(page.locator('canvas')).toHaveCSS('width', '844px')
  await page.getByRole('button', { name: 'Gece' }).tap()
  await page.close()
})
test('background visibility suspends frames and respects manual pause', async ({ page }) => {
  await openScene(page)
  const setHidden = (value: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    }, value)
  const capture = () => page.screenshot({ clip: { x: 270, y: 230, width: 680, height: 400 } })
  await setHidden(true)
  await page.waitForTimeout(200)
  const background = await capture()
  await page.waitForTimeout(240)
  expect((await capture()).equals(background)).toBe(true)
  await setHidden(false)
  await page.waitForTimeout(400)
  expect((await capture()).equals(background)).toBe(false)
  await page.getByRole('button', { name: 'Duraklat' }).click()
  await setHidden(true)
  await setHidden(false)
  await page.waitForTimeout(180)
  const paused = await capture()
  await page.waitForTimeout(250)
  expect((await capture()).equals(paused)).toBe(true)
})
test('missing local asset produces a recoverable error', async ({ page }) => {
  await page.route('**/*.glb', (route) => route.fulfill({ status: 404 }))
  await page.goto('/?demo')
  await expect(page.getByRole('alert')).toContainText('Model yüklenemedi')
  await page.unroute('**/*.glb')
  await page.getByRole('button', { name: 'Yeniden dene' }).click()
  await expect(page.getByRole('heading')).toBeVisible()
})
