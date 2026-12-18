import { test, expect } from '@playwright/test'
import { openGame } from '../packages/runtime/src/format.ts'
import { readFile } from 'node:fs/promises'

test('bake static lighting, invalidate it after lighting edits and restore it in Player', async ({
  page,
}) => {
  test.setTimeout(90000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 600))
  })
  await page.goto('/')
  await page.getByLabel('Performans', { exact: true }).click()
  const shadows = async () =>
    Number(await page.locator('[data-shadow]').getAttribute('data-shadow'))
  await expect.poll(shadows).toBeGreaterThan(0)
  const baseline = await shadows()
  await page.getByRole('button', { name: 'Dünya', exact: true }).click()
  await page.getByText('Lightmap üret').click()
  await expect(page.getByAltText('Zemin ışık haritası')).toBeVisible()
  await expect.poll(shadows).toBeLessThan(baseline)
  const after = await shadows()
  expect(after).toBeGreaterThan(0)
  console.log({ baseline, after })
  await page.getByLabel('Işık', { exact: true }).selectOption('sunset')
  await expect(page.getByText(/Sahne değişti/)).toBeVisible()
  await expect.poll(shadows).toBe(baseline)
  await page.getByRole('button', { name: 'Yeniden hesapla', exact: true }).click()
  await expect(page.getByLabel('Haritayı kullan')).toBeChecked()
  await page.waitForTimeout(550)
  await page.reload()
  await page.getByRole('button', { name: 'Dünya', exact: true }).click()
  await expect(page.getByLabel('Haritayı kullan')).toBeChecked()
  await page.getByLabel('Dışa aktar').click()
  const download = page.waitForEvent('download')
  await page.getByText('Paketi indir').click()
  const file = await (await download).path()
  const level = await openGame(new Blob([new Uint8Array(await readFile(file))]))
  expect(level.bake?.resolution).toBe(512)
  await page.goto('/?player')
  await page.getByLabel('Oyun dosyası').setInputFiles(file)
  await expect(page.locator('.pz-hud strong')).toHaveText('0 / 5')
  await page.waitForTimeout(1200)
  expect(errors).toEqual([])
})
