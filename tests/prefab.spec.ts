import { test, expect, type Page } from '@playwright/test'

function controls(page: Page) {
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const scale = page.getByRole('spinbutton', { name: 'Ölçek', exact: true })
  const resize = async (value: string) => {
    await scale.fill(value)
    await scale.press('Enter')
  }
  const link = page.locator('.pf-instance')
  return { click, scale, resize, link }
}
test('link a class in two scenes, publish a default, reset and detach a copy', async ({
  page,
}, info) => {
  test.setTimeout(165000)
  const { click, scale, resize, link } = controls(page)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  await page.locator('.tile[title="Kasa ekle"]').click()
  await click('Prefab oluştur')
  await expect(link).toContainText('1 bağlı nesne')
  await click('Çoğalt')
  await expect(link).toContainText('2 bağlı nesne')
  await click('Hazır sahneler')
  await click('Boş sahne')
  await click('Projeyi aç')
  await click('İçerik')
  await click('Prefablar')
  await click('Projeye bağla')
  await click('Bağlı kopya ekle')
  await expect(link).toContainText('v1')
  await resize('2')
  await click('Ana prefabı güncelle')
  await expect(link).toContainText('v2')
  await page.locator('.topbar .project').click()
  await click('Projelerim')
  await page.locator('.draft button').filter({ hasText: 'Kristal Vadisi' }).click()
  await expect(link).toContainText('v2')
  await expect(scale).toHaveValue('2')
  await page.locator('.nodes [title="Kasa"]').click()
  await expect(scale).toHaveValue('2')
  await resize('1.2')
  await page.screenshot({ path: info.outputPath('prefabs.jpg'), quality: 94 })
  await link.getByRole('button', { name: 'Sıfırla' }).click()
  await expect(scale).toHaveValue('2')
  await click('Bağı kopar')
  await expect(link).toHaveCount(0)
  await page.locator('.nodes [title="Kasa kopyası"]').click()
  await resize('1.7')
  await click('Ana prefabı güncelle')
  await expect(link).toContainText('v3')
  await page.locator('.nodes [title="Kasa"]').click()
  await expect(scale).toHaveValue('2')
  expect(errors).toEqual([])
})
