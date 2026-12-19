import { test, expect, type Locator, type Page } from '@playwright/test'
async function drag(
  page: Page,
  source: Locator,
  target: Locator,
  fx: number,
  fy: number,
  finish = true,
) {
  const a = (await source.boundingBox())!,
    b = (await target.boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + fx * b.width, b.y + fy * b.height, { steps: 5 })
  if (finish) await page.mouse.up()
}
async function stretch(page: Page, source: Locator, dx: number, dy: number) {
  const a = (await source.boundingBox())!
  const x = a.x + a.width * 0.75,
    y = a.y + a.height * 0.75
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 4 })
  await page.mouse.up()
}
test('dock, tab and float keep the scene canvas and support cancellation', async ({
  page,
}, info) => {
  test.setTimeout(90000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const view = page.locator('[data-pane=view]'),
    tree = page.locator('[data-pane=tree]')
  const handle = page.locator('[data-handle=tree]')
  await expect(page.locator('.scene-status')).toContainText('FPS')
  const canvas = await page.getByLabel('Sahne görünümü').elementHandle()
  await drag(page, handle, view, 0.95, 0.5, false)
  await expect(page.locator('.dock-preview')).toHaveText('Sağ')
  await page.screenshot({ path: info.outputPath('dock-preview.jpg'), quality: 92 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(page.locator('.dock-preview')).toHaveCount(0)
  expect((await tree.boundingBox())!.x).toBeLessThan(20)
  await drag(page, handle, view, 0.96, 0.5)
  await expect.poll(async () => (await tree.boundingBox())!.x).toBeGreaterThan(360)
  await drag(page, handle, page.locator('[data-pane=inspector]'), 0.5, 0.5)
  await expect(page.locator('[data-pane=inspector]')).toBeHidden()
  await page.locator('[data-handle=inspector]').click()
  await expect(tree).toBeHidden()
  await page.keyboard.down('Shift')
  await drag(page, handle, view, 0.4, 0.3)
  await page.keyboard.up('Shift')
  await expect(tree).toHaveAttribute('data-floating', 'true')
  const width = (await tree.boundingBox())!.width
  await stretch(page, page.locator('.dock-corner'), 50, -40)
  await expect.poll(async () => (await tree.boundingBox())!.width).toBeGreaterThan(width + 30)
  await page.getByLabel('Sahne yerleşimi').click()
  await page.locator('.dock-popup').getByText('Sol', { exact: true }).click()
  await expect(tree).toHaveAttribute('data-floating', 'false')
  expect(await canvas!.evaluate((el) => el.isConnected)).toBe(true)
  expect(errors).toEqual([])
})
test('resize the split and switch workspaces without losing phone navigation', async ({ page }) => {
  await page.goto('/')
  const splitter = page.getByRole('separator', { name: 'Panel genişliği' }).first()
  const inspector = page.locator('[data-pane=inspector]')
  await expect(splitter).toBeVisible()
  const width = (await inspector.boundingBox())!.width
  await stretch(page, splitter, -65, 0)
  await expect.poll(async () => (await inspector.boundingBox())!.width).toBeGreaterThan(width + 60)
  await splitter.press('ArrowRight')
  await expect.poll(async () => (await inspector.boundingBox())!.width).toBeLessThan(width + 60)
  await page.getByRole('button', { name: 'Oyun arayüzü', exact: true }).click()
  await expect(page.locator('.widget-library')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.phonebar').getByText('Bileşenler').click()
  await expect(page.locator('.widget-library')).toBeVisible()
  await expect(splitter).toBeHidden()
})

test('restore working state, switch named snapshots and confirm updates and removal', async ({
  page,
}, info) => {
  test.setTimeout(100000)
  await page.goto('/')
  const manage = page.getByLabel('Çalışma düzenleri', { exact: true }).and(page.getByRole('button'))
  const name = page.getByLabel('Düzen adı')
  const dialog = page.locator('.layout-manager')
  const selector = page.getByLabel('Panel yerleşimi')
  const tree = page.locator('[data-pane=tree]')
  const handle = page.locator('[data-handle=tree]')
  const inspector = page.locator('[data-pane=inspector]')
  await expect(handle).toBeVisible()
  await drag(page, handle, inspector, 0.5, 0.5)
  await expect(inspector).toBeHidden()
  const divider = page.getByRole('separator', { name: 'Panel genişliği' }).first()
  await stretch(page, divider, -42, 0)
  const width = (await tree.boundingBox())!.width
  await page.reload()
  await expect(tree).toBeVisible()
  await expect(inspector).toBeHidden()
  await expect.poll(async () => (await tree.boundingBox())!.width).toBe(width)
  async function save(title: string) {
    await manage.click()
    await name.fill(title)
    await dialog.getByRole('button', { name: 'Kaydet', exact: true }).click()
    await expect(dialog.getByText(title, { exact: true })).toBeVisible()
  }
  await save('Sahne tasarımı')
  await name.fill('Sahne tasarımı')
  await expect(dialog.getByRole('button', { name: 'Kaydet', exact: true })).toBeDisabled()
  await dialog.getByLabel('Kapat').click()
  await selector.selectOption('standard')
  await expect(inspector).toBeVisible()
  await page.keyboard.down('Shift')
  await drag(page, handle, page.locator('[data-pane=view]'), 0.5, 0.28)
  await page.keyboard.up('Shift')
  await save('Serbest çalışma')
  await page.screenshot({ path: info.outputPath('workspaces.jpg'), quality: 92 })
  await dialog.getByLabel('Kapat').click()
  await page.reload()
  await expect(tree).toHaveAttribute('data-floating', 'true')
  await selector.selectOption({ label: 'Sahne tasarımı' })
  await expect(inspector).toBeHidden()
  await manage.click()
  await dialog.getByLabel('Serbest çalışma düzenini güncelle').click()
  await dialog.getByText('Değiştir', { exact: true }).click()
  await dialog.getByLabel('Sahne tasarımı düzenini sil').click()
  await dialog.getByText('Sil', { exact: true }).click()
  await expect(dialog.getByText('Sahne tasarımı', { exact: true })).toHaveCount(0)
  await dialog.getByText('Standart düzene dön').click()
  await expect(selector).toHaveValue('standard')
  await selector.selectOption({ label: 'Serbest çalışma' })
  await expect(inspector).toBeHidden()
  await expect(page.getByRole('button', { name: 'Geri al', exact: true })).toBeDisabled()
})
test('corrupt layout falls back to a complete workspace', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('poyraz-studio-layouts-v1', '{"layout":"custom","data":{}}'),
  )
  await page.goto('/')
  await expect(page.getByLabel('Panel yerleşimi')).toHaveValue('standard')
  await expect(page.locator('.dock-title:visible')).toHaveCount(4)
})

test('deck and level editors keep separate layouts across project changes', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  await page.goto('/')
  const selector = page.getByLabel('Panel yerleşimi')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await selector.selectOption('detail')
  await button('Hazır sahneler').click()
  await button('Poyraz 07 · Uçak gemisi').click()
  await button('Projeyi aç').click()
  await expect(selector).toHaveValue('standard')
  await expect(page.locator('.bay-settings')).toBeVisible()
  await button('Mobil').click()
  await drag(
    page,
    page.locator('[data-handle=inspector]'),
    page.locator('[data-pane=view]'),
    0.06,
    0.4,
  )
  await expect
    .poll(async () => (await page.locator('.bay-settings').boundingBox())!.x)
    .toBeLessThan(10)
  await button('Çalışma düzenleri').click()
  await page.getByLabel('Düzen adı').fill('Uçuş')
  await page.locator('.layout-manager').getByRole('button', { name: 'Kaydet', exact: true }).click()
  await page.locator('.layout-manager').getByLabel('Kapat').click()
  await page.reload()
  await expect(selector.locator('option:checked')).toHaveText('Uçuş')
  await expect(page.locator('.bay-settings')).toBeVisible()
  await page.waitForTimeout(1400)
  await page.screenshot({ path: info.outputPath('hangar-layout.jpg'), quality: 92 })
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.bay-settings')).toBeVisible()
  await expect(page.getByLabel('Güverte önizlemesi')).toBeVisible()
  await expect(page.locator('.dock-title:visible')).toHaveCount(0)
  await button('Sahneler').click()
  await button('Boş sahne').click()
  await button('Projeyi aç').click()
  await page.setViewportSize({ width: 1200, height: 760 })
  await expect(selector).toHaveValue('detail')
  await expect(selector.locator('option')).toHaveCount(3)
})
