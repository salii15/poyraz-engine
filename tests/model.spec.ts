import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { openGame } from '../packages/runtime/src/format.ts'
test('import static OBJ and GLB, reload and open embedded models in Player', async ({ page }) => {
  test.setTimeout(90000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  const input = page.getByLabel('3B model dosyası')
  await input.setInputFiles({
    name: 'deneme.obj',
    mimeType: 'text/plain',
    buffer: Buffer.from('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'),
  })
  await expect(page.getByLabel('Nesne adı')).toHaveValue('deneme')
  await input.setInputFiles('games/island/assets/island.glb')
  await expect(page.getByLabel('Nesne adı')).toHaveValue('island', { timeout: 12000 })
  await page.locator('.material-editor summary').click()
  await page.getByRole('button', { name: 'Metal', exact: true }).click()
  await page.getByRole('slider', { name: 'Metaliklik' }).fill('0.77')
  await page.getByRole('slider', { name: 'Opaklık' }).fill('0.81')
  await page.getByText('Fizik', { exact: false }).first().click()
  await page.getByLabel('Gövde', { exact: true }).selectOption('dynamic')
  await page.getByLabel('Kütle (kg)').fill('3.2')
  await page.getByLabel('Kütle (kg)').press('Enter')
  await page.waitForTimeout(450)
  await page.reload()
  await expect(page.getByLabel('Nesne adı')).toHaveValue('island')
  await page.getByLabel('Dışa aktar').click()
  const downloading = page.waitForEvent('download')
  await page.getByText('Paketi indir').click()
  const path = await (await downloading).path()
  const level = await openGame(new Blob([new Uint8Array(await readFile(path))]))
  expect(level.models?.length).toBe(2)
  const model = level.entities.find((e) => e.name === 'island')
  expect(model?.material).toMatchObject({ metalness: 0.77, roughness: 0.19, opacity: 0.81 })
  expect(model?.body).toMatchObject({ mode: 'dynamic', mass: 3.2 })
  await page.goto('/?player')
  await page.getByLabel('Oyun dosyası').setInputFiles(path)
  await expect(page.locator('.pz-hud strong')).toHaveText('0 / 5')
  await page.waitForTimeout(1100)
  await expect(page.locator('.pz-scrim')).toHaveCount(0)
  expect(errors).toEqual([])
})
