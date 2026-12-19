import { expect, test } from '@playwright/test'

test('browse scene previews and filter the asset library in Turkish', async ({ page }) => {
  await page.goto('/')
  const dock = page.locator('.browser')
  await dock.getByText('Hazır sahneler').click()
  await dock.getByTitle('Kütüphaneyi genişlet').click()
  await expect(dock.locator('img')).toHaveCount(15)
  await expect
    .poll(() =>
      dock.locator('img').evaluateAll((images) => images.every((img) => img.naturalWidth > 0)),
    )
    .toBe(true)
  await dock.getByPlaceholder('Şablon ara').fill('ucak gemi')
  await expect(dock.locator('.tile')).toHaveCount(1)
  await expect(dock.locator('.tile')).toContainText('Uçak gemisi')
  await dock.getByText('Nesneler').click()
  await dock.getByPlaceholder('Nesne ara').fill('cam agaci')
  await expect(dock.locator('.tile')).toHaveText('Çam ağacı')
  await dock.getByTitle('Kütüphaneyi küçült').click()
  await dock.locator('.tile').click()
  await expect(page.getByLabel('Nesne adı')).toHaveValue(/^Çam ağacı/)
})

test('phone library controls fit and remain reachable', async ({ page }) => {
  await page.goto('/')
  for (const width of [320, 390, 460, 768]) {
    await page.setViewportSize({ width, height: 720 })
    await page.locator('.phonebar').getByText('Nesneler').click()
    const bar = page.locator('.browser .shelfbar')
    const controls = bar.locator('button:visible, input:visible')
    for (const control of await controls.all()) await control.click({ trial: true, timeout: 5000 })
    expect(await bar.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await bar.getByRole('button', { name: 'Kütüphaneyi kapat' }).click()
    await expect(bar).toBeHidden()
  }
})
