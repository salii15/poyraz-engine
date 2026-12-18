import { test, expect } from '@playwright/test'
test('coast template, environment and driving controls', async ({ page }) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.goto('/')
  await page.getByText('Hazır sahneler', { exact: true }).click()
  await page.getByText('Kıyı Tatbikatı', { exact: true }).click()
  await page.getByText('Projeyi aç', { exact: true }).click()
  await expect(page.getByLabel('Nesne adı')).toHaveValue('Keşif eri', { timeout: 15000 })
  await page.getByText('Dünya', { exact: true }).first().click()
  await page.getByLabel('Dalga', { exact: true }).fill('1.2')
  await page.getByLabel('Dalga', { exact: true }).press('Enter')
  await page.getByLabel('Oyna', { exact: true }).click()
  const button = page.locator('.board')
  await expect(button).toContainText('Araca bin', { timeout: 25000 })
  await button.click()
  await expect(page.locator('.pz-hud')).toContainText('km/sa', { timeout: 15000 })
  await page.keyboard.down('w')
  await expect(page.locator('.pz-hud small')).toHaveText(/[1-9]\d* km\/sa/, { timeout: 15000 })
  await page.keyboard.up('w')
  await page.keyboard.down('Space')
  await expect(button).toBeEnabled({ timeout: 15000 })
  await page.keyboard.up('Space')
  await button.click()
  await expect(page.getByRole('button', { name: 'Zıpla', exact: true })).toBeVisible({
    timeout: 15000,
  })
  expect(errors).toEqual([])
})
