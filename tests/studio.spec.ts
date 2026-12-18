import { test, expect } from '@playwright/test'
import { openGame } from '../packages/runtime/src/format.ts'
import { readFile } from 'node:fs/promises'
test('terrain height and PBR arrays survive export and play', async ({ page }) => {
  test.setTimeout(150000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 900))
  })
  await page.goto('/')
  await page.getByText('Hazır sahneler', { exact: true }).click()
  await page.getByRole('button', { name: 'Çam Geçidi' }).click()
  await page.getByRole('button', { name: 'Projeyi aç', exact: true }).click()
  await page.waitForTimeout(1400)
  await page.locator('.terrain-import summary').click()
  await page.getByLabel('Heightmap dosyası').setInputFiles({
    name: 'hill.r16',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from([0, 0, 0, 0, 0, 64, 0, 64]),
  })
  await expect(page.getByText(/hill.r16/)).toBeVisible()
  await page.getByRole('button', { name: 'Çayır boya' }).click()
  await page.getByText('Çayır malzemesi').click()
  const tile = await page.screenshot({ clip: { x: 1, y: 1, width: 48, height: 48 } })
  for (const label of ['Albedo', 'Normal', 'ORM']) {
    await page
      .getByLabel('Arazi ' + label + ' yükle')
      .setInputFiles({ name: 'tile.png', mimeType: 'image/png', buffer: tile })
    await expect(page.getByLabel('Arazi ' + label + ' kaldır')).toHaveCount(1)
  }
  await page.waitForTimeout(800)
  await page.getByLabel('Dışa aktar').click()
  const ready = page.waitForEvent('download')
  await page.getByText('Paketi indir').click()
  const file = await (await ready).path()
  const game = await openGame(new Blob([new Uint8Array(await readFile(file))]))
  expect(game.land?.heightmap?.width).toBe(2)
  expect(game.textures).toHaveLength(1)
  expect(game.land?.layers[0]?.maps?.orm).toBe(game.textures![0]!.id)
  await page.goto('/?player')
  await page.getByLabel('Oyun dosyası').setInputFiles(file)
  await expect(page.locator('.pz-hud strong')).toHaveText('0 / 3', { timeout: 20000 })
  await page.waitForTimeout(1600)
  await expect(page.locator('.pz-scrim')).toHaveCount(0)
  expect(errors).toEqual([])
})
test('modes, spline and HUD data survive editing and export', async ({ page }) => {
  test.setTimeout(150000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 600))
  })
  await page.goto('/')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Arazi tasarımı')
  await click('Nehir Vadisi')
  await click('Projeyi aç')
  await page.locator('.spline-panel summary').click()
  await page.locator('.spline-panel button').filter({ hasText: 'Mağara' }).click()
  const canvas = page.getByLabel('Sahne görünümü')
  const rect = (await canvas.boundingBox())!
  for (const k of [0.34, 0.5, 0.72]) {
    await canvas.click({ position: { x: rect.width * k, y: rect.height * 0.62 } })
  }
  await expect(page.getByLabel('Aktif eğri').locator('option:checked')).toContainText('3 nokta')
  await click('Bitir')
  await click('Oyun arayüzü')
  await page.getByLabel('Görev metni').fill('Geçidi bul')
  await page.getByLabel('Puan konumu').selectOption('1')
  await expect(page.locator('.hud-preview.reverse b')).toHaveText('Geçidi bul')
  await page.getByLabel('Dışa aktar').click()
  const ready = page.waitForEvent('download')
  await page.getByText('Paketi indir').click()
  const file = await (await ready).path()
  const game = await openGame(new Blob([new Uint8Array(await readFile(file))]))
  expect(game.land?.paths.map((p) => p.kind)).toEqual(['river', 'lake', 'road', 'cave'])
  expect(game.hud?.right).toBe(true)
  await page.goto('/?player')
  await page.getByLabel('Oyun dosyası').setInputFiles(file)
  await expect(page.locator('.pz-tip')).toHaveText('Geçidi bul', { timeout: 20000 })
  await expect(page.locator('.pz-hud')).toHaveCSS('flex-direction', 'row-reverse')
  expect(errors).toEqual([])
})
