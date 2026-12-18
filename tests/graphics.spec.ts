import { test, expect } from '@playwright/test'
import { openGame } from '../packages/runtime/src/format.ts'
import { readFile } from 'node:fs/promises'
test('film preset, mobile limits, HDRI, restore, package and coast shaders', async ({ page }) => {
  test.setTimeout(130000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 800))
  })
  await page.goto('/')
  const world = page.getByRole('button', { name: 'Dünya', exact: true })
  await world.click()
  const tools = page.locator('.render-tools').filter({ hasText: 'Grafikler' })
  await tools.getByText('Sinematik görünüm').click()
  await expect(tools.getByText('22 adım')).toBeVisible()
  await expect(tools.getByText('3 × 1024')).toBeVisible()
  await page.waitForTimeout(600)
  await tools.getByLabel('Grafik kalitesi').selectOption('battery')
  await expect(tools.getByText('Askıda')).toBeVisible()
  await expect(tools.getByText('Tek harita', { exact: true })).toBeVisible()
  await tools.getByLabel('Grafik kalitesi').selectOption('balanced')
  await tools.locator('summary').filter({ hasText: 'HDRI' }).click()
  await tools.getByLabel('HDRI dosyası').setInputFiles({
    name: 'test.hdr',
    mimeType: 'application/octet-stream',
    buffer: Buffer.concat([
      Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 32 +X 64\n'),
      Buffer.alloc(64 * 32 * 4, 129),
    ]),
  })
  await expect(tools.getByText(/test.hdr/)).toBeVisible()
  await tools.getByLabel('Arka planda göster').check()
  await tools.getByText('Post-processing').click()
  await tools.getByLabel('Ton eşleme').selectOption('agx')
  await page.waitForTimeout(800)
  await page.reload()
  await world.click()
  await expect(tools.getByText('22 adım')).toBeVisible()
  await page.getByLabel('Dışa aktar').click()
  const ready = page.waitForEvent('download')
  await page.getByText('Paketi indir').click()
  const file = await (await ready).path()
  const level = await openGame(new Blob([new Uint8Array(await readFile(file))]))
  expect(level.graphics).toMatchObject({
    volume: true,
    csm: true,
    ao: true,
    reflections: true,
    bloom: true,
    tone: 'agx',
    environment: 'custom',
    backdrop: true,
  })
  expect(level.panorama?.width).toBe(64)
  await page.goto('/?cinema')
  await expect(page.locator('.pz-hud strong')).toContainText('0 / 2', { timeout: 25000 })
  await page.waitForTimeout(1200)
  expect(errors).toEqual([])
})
