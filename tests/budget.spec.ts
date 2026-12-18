import { expect, test } from '@playwright/test'
test('measure geometry and shadow passes at a fixed camera', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/')
  await page.getByLabel('Performans', { exact: true }).click()
  const read = async () =>
    page.locator('.render-meter').evaluate((el) => ({
      camera: Number(el.querySelector('[data-main]')?.getAttribute('data-main')),
      shadow: Number(el.querySelector('[data-shadow]')?.getAttribute('data-shadow')),
    }))
  await expect.poll(async () => (await read()).camera).toBeGreaterThan(0)
  const optimized = await read()
  await page.getByRole('button', { name: 'Dünya', exact: true }).click()
  await page.getByLabel('LOD sistemi').uncheck()
  await page.getByLabel('Otomatik vekiller').uncheck()
  await expect.poll(async () => (await read()).shadow).toBeGreaterThan(optimized.shadow)
  const full = await read()
  expect(full.camera).toBeGreaterThan(optimized.camera)
  console.log({ full, optimized })
})
