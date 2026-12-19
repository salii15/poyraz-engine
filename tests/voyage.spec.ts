import { test, expect, type Page } from '@playwright/test'
function check(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 700))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}
test('layout preview, batch undo, icon selection and live HUD', async ({ page }) => {
  test.setTimeout(150000)
  const errors = check(page)
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Sahne kurucu').click()
  await button('Izgara').click()
  const map = page.getByLabel('Üstten yerleşim önizlemesi')
  expect((await map.boundingBox())!.height).toBeGreaterThan(140)
  await map.click({ position: { x: 178, y: 68 } })
  await page.screenshot({ path: test.info().outputPath('layout.png') })
  await button('4 nesne ekle').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button('Geri al').click()
  await button('Oyun arayüzü').click()
  await button('İkonlar').click()
  await page.getByLabel('İkon ara').fill('çapa')
  await page.getByTitle('Çapa ikonu').click()
  await expect(page.locator('.widget-placement .ui-icon')).toHaveCount(1)
  await button('Dümen simgesi').click()
  await button('HUD').click()
  await button('Deniz HUD').click()
  await expect(page.locator('.widget-placement .ui-gauge')).toHaveCount(4)
  await page.screenshot({ path: test.info().outputPath('library.png') })
  await button('Oyna').click()
  await expect(page.locator('.game-widgets')).toContainText('0.0 kn', { timeout: 20000 })
  expect(errors).toEqual([])
})
test('storm at sea, working Web Audio bus, mute, bridge, course lock and horn', async ({
  page,
}) => {
  test.setTimeout(180000)
  const errors = check(page)
  await page.addInitScript(() => {
    const native = AudioNode.prototype.connect
    const connect = function (this: AudioNode, destination: AudioNode, ...rest: number[]) {
      if (destination instanceof AudioDestinationNode) {
        const ctx = this.context
        const analyser = ctx.createAnalyser()
        Reflect.apply(native, this, [analyser])
        Object.assign(window, {
          audioStats: () => {
            const data = new Float32Array(analyser.fftSize)
            analyser.getFloatTimeDomainData(data)
            return { state: ctx.state, peak: Math.max(...data) }
          },
        })
      }
      return Reflect.apply(native, this, [destination, ...rest])
    }
    AudioNode.prototype.connect = connect as typeof native
  })
  const stats = () =>
    page.evaluate(() =>
      (window as unknown as { audioStats?: () => { state: string; peak: number } }).audioStats?.(),
    )
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await page.getByText('Hazır sahneler', { exact: true }).click()
  await button('Fener Boğazı').click()
  await button('Projeyi aç').click()
  await button('Dünya').click()
  await button('Sağanak').click()
  await button('Sesi önizle').click()
  await expect.poll(async () => (await stats())?.peak, { timeout: 20000 }).toBeGreaterThan(0.0001)
  await page.screenshot({ path: test.info().outputPath('mixer.png') })
  await button('Oyna').click()
  await expect(button('Rota tut')).toBeVisible({ timeout: 30000 })
  await expect.poll(async () => (await stats())?.state).toBe('closed')
  await button('Sesi aç').click()
  await expect.poll(async () => (await stats())?.peak, { timeout: 20000 }).toBeGreaterThan(0.0001)
  await button('Düdük').click()
  await button('Rota tut').click()
  await expect(button('Rota tut')).toHaveAttribute('aria-pressed', 'true')
  await page.screenshot({ path: test.info().outputPath('storm.png') })
  await button('Köprüüstü').click()
  await expect(button('Köprüüstü')).toHaveAttribute('aria-pressed', 'true')
  await button('Duraklat').click()
  await expect.poll(async () => (await stats())?.state).toBe('suspended')
  await button('Devam et').click()
  await expect.poll(async () => (await stats())?.state).toBe('running')
  await button('Sesi kapat').click()
  await expect.poll(async () => (await stats())?.state).toBe('suspended')
  expect(errors).toEqual([])
})
