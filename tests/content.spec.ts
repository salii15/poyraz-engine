import { test, expect } from '@playwright/test'
import { openAsset } from '../packages/runtime/src/format.ts'
import { readFile } from 'node:fs/promises'
test('organise, inspect, favourite and transfer an asset to a second project', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const click = async (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.locator('.tile[title="Kasa ekle"]').click()
  await click('İçerik')
  await click('Yeni klasör')
  await page.getByLabel('İçerik adı').fill('Dekor')
  await click('Onayla')
  await page.getByLabel('Seçilenden oluştur').selectOption('object')
  await page.getByLabel('Kasa favorisi').click()
  await page.getByLabel('Seçilenden oluştur').selectOption('material')
  await expect(page.locator('.asset-card')).toHaveCount(2)
  await page.screenshot({ path: info.outputPath('browser.jpg'), quality: 93 })
  await click('Favoriler')
  await expect(page.locator('.asset-card')).toHaveCount(1)
  await click('Önizle')
  await expect(page.locator('.asset-view canvas')).toBeVisible()
  await click('Önizlemeyi kapat')
  await click('Paylaş')
  await expect(page.locator('.notice')).toContainText('Ortak rafa')
  const download = page.waitForEvent('download')
  await click('Varlığı indir')
  const file = await (await download).path()
  expect((await openAsset(new Blob([new Uint8Array(await readFile(file))]))).name).toBe('Kasa')
  await page.reload()
  await click('İçerik')
  await click('Favoriler')
  await expect(page.locator('.asset-card')).toHaveCount(1)
  await click('Hazır sahneler')
  await click('Boş sahne')
  await click('Projeyi aç')
  await click('İçerik')
  await click('Ortak raf')
  await click('Projeye kopyala')
  await expect(page.locator('.asset-card')).toHaveCount(1)
  await click('Sahneye ekle')
  await expect(page.getByLabel('Nesne adı')).toHaveValue('Kasa')
  expect(errors).toEqual([])
})
test('drop model into the browser and drag it from a folder into the viewport', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.goto('/')
  await page.getByRole('button', { name: 'İçerik', exact: true }).click()
  await page.getByLabel('Varlık dosyası').setInputFiles({
    name: 'test.obj',
    mimeType: 'text/plain',
    buffer: Buffer.from('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'),
  })
  await expect(page.locator('[data-asset][title="test"] canvas')).toBeVisible()
  await page.getByText('Yeni klasör', { exact: true }).click()
  await page.getByLabel('İçerik adı').fill('Modeller')
  await page.getByText('Onayla', { exact: true }).click()
  await page.locator('.asset-tree button').first().click()
  const card = page.locator('[data-asset]').first()
  await card.dragTo(page.locator('.asset-tree [title=Modeller]'))
  await page.locator('.asset-tree [title=Modeller]').click()
  await card.dragTo(page.getByLabel('Sahne görünümü'), { targetPosition: { x: 240, y: 72 } })
  await expect(page.getByLabel('Nesne adı')).toHaveValue('test')
})

test('Blueprint and material drafts stay independent while switching tabs and scene selection', async ({
  page,
}, info) => {
  test.setTimeout(90000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const tab = (name: string) => page.getByRole('tab', { name, exact: true })
  const active = page.locator('.editor-page[data-focused=true]')
  await page.locator('.tile[title="Kasa ekle"]').click()
  await button('Blueprint').click()
  await active.getByLabel('Akış şablonu').selectOption('gift')
  await active.getByLabel('Puan', { exact: true }).fill('9')
  await button('Materyal aç').click()
  await active.getByRole('button', { name: 'Metal', exact: true }).click()
  await active.getByRole('slider', { name: 'Metaliklik' }).fill('0.72')
  await tab('Sahne').click()
  await page.locator('.nodes button[title="Kristal"]').click()
  await button('Materyal editörü').click()
  await expect(page.getByRole('tab')).toHaveCount(4)
  await tab('Materyal · Kasa').click()
  await expect(active.getByRole('slider', { name: 'Metaliklik' })).toHaveValue('0.72')
  await page.screenshot({ path: info.outputPath('materials.jpg'), quality: 93 })
  await tab('Blueprint · Kasa').click()
  await expect(active.getByLabel('Puan', { exact: true })).toHaveValue('9')
  await active.getByRole('button', { name: 'Uygula', exact: true }).click()
  await tab('Materyal · Kasa').click()
  await active.getByRole('button', { name: 'Uygula', exact: true }).click()
  await page.reload()
  await expect(page.getByLabel('Nesne adı')).toHaveValue('Kasa')
  await page.locator('.material-editor summary').click()
  await expect(page.getByRole('slider', { name: 'Metaliklik' })).toHaveValue('0.72')
  await button('Blueprint').click()
  await expect(active.getByLabel('Puan', { exact: true })).toHaveValue('9')
  expect(errors).toEqual([])
})

test('stored material edits affect only the copy until applied and can be undone', async ({
  page,
}) => {
  test.setTimeout(65000)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('İçerik').click()
  await page.getByLabel('Seçilenden oluştur').selectOption('material')
  await button('Sekmede düzenle').click()
  await button('Metal').click()
  await button('Uygula').click()
  await expect(page.locator('.asset-card')).toHaveCount(1)
  const card = page.locator('[data-asset]').first()
  await card.dragTo(page.locator('.nodes [title="Kristal"]'))
  await expect(page.getByLabel('Nesne adı')).toHaveValue('Kristal')
  await page.locator('.material-editor summary').click()
  await expect(page.getByRole('slider', { name: 'Metaliklik' })).toHaveValue('0.95')
  await button('Geri al').click()
  await expect(page.getByLabel('Nesne adı')).toHaveValue('Gezgin')
})
test('phone content navigation and preview', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('.phonebar').getByText('Nesneler').click()
  await page.getByRole('button', { name: 'İçerik', exact: true }).click()
  await expect(page.locator('.asset-card').first()).toBeVisible()
  await page.screenshot({ path: info.outputPath('content-mobile.jpg'), quality: 94 })
  await page.getByRole('button', { name: 'Önizle', exact: true }).click()
  await expect(page.locator('.asset-view canvas')).toBeVisible()
  await page.getByLabel('Önizlemeyi kapat').click()
  await page.getByRole('button', { name: 'İçeriğe kaydet' }).click()
  await expect(page.locator('.asset-card')).toHaveCount(1)
})

test('a project texture can drive two PBR channels and ships once with a saved material', async ({
  page,
}) => {
  test.setTimeout(90000)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('İçerik').click()
  const png = await page.evaluate(() => {
    const el = document.createElement('canvas')
    el.width = el.height = 16
    const ctx = el.getContext('2d')!
    ctx.fillStyle = '#cc7744'
    ctx.fillRect(0, 0, 16, 16)
    return el.toDataURL().split(',')[1]!
  })
  await page
    .getByLabel('Varlık dosyası')
    .setInputFiles({ name: 'clay.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await expect(page.locator('[data-asset][title=clay] img')).toBeVisible()
  await page.getByLabel('Seçilenden oluştur').selectOption('material')
  await button('Sekmede düzenle').click()
  const pick = page.getByLabel('İçerikten doku seç')
  await pick.selectOption({ label: 'clay' })
  await page.getByLabel('Doku kanalı').selectOption('rough')
  await pick.selectOption({ label: 'clay' })
  await expect(page.locator('.material-fields .pz-channels img')).toHaveCount(2)
  await page.keyboard.press('Control+s')
  const download = page.waitForEvent('download')
  await button('Varlığı indir').click()
  const asset = await openAsset(
    new Blob([new Uint8Array(await readFile(await (await download).path()))]),
  )
  expect(asset.textures).toHaveLength(1)
  if (asset.payload.type !== 'material') throw Error('Expected a material')
  expect(asset.payload.material?.maps).toEqual({
    albedo: asset.textures[0]!.id,
    rough: asset.textures[0]!.id,
  })
})
