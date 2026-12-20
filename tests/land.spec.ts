import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { openGame, openProject } from '../packages/runtime/src/format.ts'

test('sculpt, undo, paint, scatter, stream and play an exported landscape', async ({ page }) => {
  test.setTimeout(180000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 500))
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const download = async (label: string) => {
    const ready = page.waitForEvent('download')
    await button(label).click()
    const file = await (await ready).path()
    return { file, bytes: new Blob([new Uint8Array(await readFile(file))]) }
  }
  await page.setViewportSize({ width: 1376, height: 860 })
  await page.goto('/')
  await button('Hazır sahneler').click()
  await button('Çam Geçidi').click()
  await button('Projeyi aç').click()
  await expect(button('Yükselt')).toHaveAttribute('aria-pressed', 'true')
  const scene = page.getByLabel('Sahne görünümü')
  await page.getByLabel('Harita boyutu').selectOption('2048')
  await expect(page.locator('.scene-status')).toHaveText(/\d+ FPS/, { timeout: 20000 })
  const p = (await scene.boundingBox())!
  const x = p.x + p.width * 0.66,
    y = p.y + p.height * 0.59
  await page.mouse.move(x, y)
  await page.screenshot({ path: test.info().outputPath('terrain.png') })
  await page.mouse.down()
  await page.mouse.move(x + 66, y, { steps: 5 })
  await page.mouse.up()
  await button('Geri al').click()
  expect(
    Object.keys((await openProject((await download('Projeyi kaydet')).bytes)).level.land!.tiles),
  ).toHaveLength(0)
  await button('Yinele').click()
  await button('Kar boya').click()
  await page.mouse.click(x, y)
  await page.getByText('Otomatik dağıtım').click()
  await button('Yeniden dağıt · 95').click()
  await button('Temizle').click()
  await page.mouse.click(x - 36, y)
  const saved = (await openProject((await download('Projeyi kaydet')).bytes)).level.land!
  expect(saved.size).toBe(2048)
  expect(saved.nature.seed).toBe(96)
  const tiles = Object.values(saved.tiles)
  expect(tiles.some((t) => t.heights)).toBeTruthy()
  expect(tiles.some((t) => t.paint)).toBeTruthy()
  expect(tiles.some((t) => t.mask)).toBeTruthy()
  await page.getByLabel('Haritada konuma git').click({ position: { x: 28, y: 26 } })
  await expect(button('Mini harita')).toContainText('X -')
  await button('Performans').click()
  await expect(page.locator('[data-land]')).toContainText('121 / 4096')
  await button('Performans').click()
  await button('Dünya').click()
  await button('Sinematik görünüm').click()
  await page.waitForTimeout(800)
  await button('Dışa aktar').click()
  const pkg = await download('Paketi indir')
  expect((await openGame(pkg.bytes)).land).toEqual(saved)
  await page.goto('/?player')
  await page.getByLabel('Oyun dosyası').setInputFiles(pkg.file)
  await expect(page.locator('.pz-hud strong')).toHaveText('0 / 3', { timeout: 20000 })
  await page.waitForTimeout(1500)
  await expect(page.locator('.pz-scrim')).toHaveCount(0)
  expect(errors).toEqual([])
})
test.describe('touch terrain', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('open the packaged project, tap a brush and undo on a phone', async ({ page }) => {
    test.setTimeout(90000)
    await page.goto('/')
    await page.getByLabel('Proje dosyası').setInputFiles('examples/Pine-Pass.poyproj')
    await page.getByRole('button', { name: 'Projeyi aç', exact: true }).tap()
    await expect(page.locator('.project')).toHaveText('Çam Geçidi')
    await expect(page.locator('.scene-status')).toHaveText(/\d+ FPS/, { timeout: 25000 })
    await page.locator('.phonebar').getByText('Özellikler').tap()
    await page.getByRole('button', { name: 'Alçalt', exact: true }).tap()
    await page.locator('.phonebar').getByText('Özellikler').tap()
    await expect(page.locator('.land-active')).toContainText('Alçalt')
    const scene = page.getByLabel('Sahne görünümü')
    await scene.tap()
    const undo = page.getByLabel('Geri al', { exact: true })
    await expect(undo).toBeEnabled()
    await undo.tap()
    await expect(undo).toBeDisabled()
  })
})
