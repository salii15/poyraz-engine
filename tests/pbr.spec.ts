import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { openGame } from '../packages/runtime/src/format.ts'
test('shader variants, deduplicated PBR maps, restore and package playback', async ({ page }) => {
  test.setTimeout(110000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 600))
  })
  await page.goto('/')
  await page.locator('.tile[title="Kasa ekle"]').click()
  await page.locator('.material-editor summary').click()
  for (const shader of ['concrete', 'basalt', 'brushed', 'asphalt']) {
    await page.getByLabel('Shader', { exact: true }).selectOption(shader)
    await page.waitForTimeout(300)
  }
  const tile = await page.screenshot({ clip: { x: 8, y: 4, width: 48, height: 48 } })
  for (const label of ['Albedo', 'Normal', 'ORM', 'Lightmap']) {
    await page
      .getByLabel(label + ' yükle')
      .setInputFiles({ name: 'tile.png', mimeType: 'image/png', buffer: tile })
    await expect(page.getByLabel(label + ' kaldır')).toHaveCount(1)
  }
  await page.waitForTimeout(650)
  await page.reload()
  await page.locator('.material-editor summary').click()
  await expect(page.locator('.pz-channels img')).toHaveCount(4)
  await page.getByLabel('Dışa aktar').click()
  const ready = page.waitForEvent('download')
  await page.getByText('Paketi indir').click()
  const file = await (await ready).path()
  const level = await openGame(new Blob([new Uint8Array(await readFile(file))]))
  expect(level.textures).toHaveLength(1)
  expect(level.entities.find((e) => e.material?.maps)?.material?.shader).toBe('asphalt')
  await page.goto('/?player')
  await page.getByLabel('Oyun dosyası').setInputFiles(file)
  await expect(page.locator('.pz-hud strong')).toHaveText('0 / 5')
  await page.waitForTimeout(1000)
  expect(errors).toEqual([])
})
