import { expect, test } from '@playwright/test'

test('browse scene previews and filter the asset library in Turkish', async ({ page }) => {
  await page.goto('/')
  const dock = page.locator('.browser')
  await dock.getByText('Hazır sahneler').click()
  await dock.getByTitle('Kütüphaneyi genişlet').click()
  await expect(dock.locator('img')).toHaveCount(15)
  await expect
    .poll(() =>
      dock
        .locator('img')
        .evaluateAll((images) =>
          images.every((img) => img instanceof HTMLImageElement && img.naturalWidth > 0),
        ),
    )
    .toBe(true)
  await dock.getByPlaceholder('Şablon ara').fill('ucak gemi')
  await expect(dock.locator('.tile')).toHaveCount(1)
  await expect(dock.locator('.tile')).toContainText('Uçak gemisi')
  await dock.getByText('Nesneler').click()
  await dock.getByPlaceholder('Nesne ara').fill('cam agaci')
  await expect(dock.locator('.tile')).toHaveText('Çam ağacı')
  await dock.getByTitle('Kütüphaneyi küçült').click()
  await dock.locator('.tile').click()
  await expect(page.getByLabel('Nesne adı')).toHaveValue(/^Çam ağacı/)
})

test('phone library controls fit and remain reachable', async ({ page }) => {
  await page.goto('/')
  for (const width of [320, 390, 460, 768]) {
    await page.setViewportSize({ width, height: 720 })
    await page.locator('.phonebar').getByText('Nesneler').click()
    const bar = page.locator('.browser .shelfbar')
    const controls = bar.locator('button:visible, input:visible')
    for (const control of await controls.all()) await control.click({ trial: true, timeout: 5000 })
    expect(await bar.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await bar.getByRole('button', { name: 'Kütüphaneyi kapat' }).click()
    await expect(bar).toBeHidden()
  }
})

test('jump directly to physics, reset transforms and undo', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Bölüme git').selectOption({ label: 'Fizik' })
  await expect(page.getByText('Çarpıştırıcı', { exact: true })).toBeInViewport()
  await page.getByLabel('Bölüme git').selectOption({ label: 'Dönüşüm' })
  await page.getByLabel('Dönüşümü sıfırla').click()
  await expect(page.getByLabel('Konum Z')).toHaveValue('0')
  await page.getByLabel('Geri al', { exact: true }).click()
  await expect(page.getByLabel('Konum Z')).toHaveValue('3')
  await page.getByLabel('Adımlı düzenleme').click()
  await expect(page.getByLabel('Adımlı düzenleme')).toHaveAttribute('aria-pressed', 'true')
})

test('quick find launches commands, locates objects and cancels non-destructively', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Hızlı erişim' }).click()
  const find = page.getByLabel('Hızlı ara')
  await find.fill('kasa ekle')
  await find.press('Enter')
  await expect(page.getByLabel('Nesne adı')).toHaveValue('Kasa')
  await page.keyboard.press('Control+k')
  await find.fill('kasa')
  await expect(page.locator('.quick-find [aria-selected=true]')).toContainText('Nesneye git')
  await find.press('Enter')
  await expect(page.locator('.nodes [title^="Kasa"]')).toHaveCount(1)
  await page.keyboard.press('Control+k')
  await find.fill('kristal git')
  await find.press('ArrowDown')
  await find.press('Enter')
  await expect(page.getByLabel('Nesne adı')).toHaveValue('Kristal 2')
  await page.setViewportSize({ width: 320, height: 640 })
  await page.getByRole('button', { name: 'Hızlı erişim' }).click()
  await find.fill('ucak gemisi')
  await expect(page.locator('.quick-find').getByRole('option')).toHaveCount(1)
  await find.press('Escape')
  await expect(find).toBeHidden()
  await expect(page.locator('.project')).toHaveText('Kristal Vadisi')
})

test('deck settings show the active preset and offer a way back to scene selection', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Hazır sahneler').click()
  await button('Poyraz 07 · Uçak gemisi').click()
  await button('Projeyi aç').click()
  await button('Mobil').click()
  await expect(button('Mobil')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.bay-summary')).toContainText('6 jet · 4 kişi')
  await button('Sahneler').click()
  await expect(page.locator('.scene-gallery .tile')).toHaveCount(16)
  await button('Boş sahne').click()
  await button('Projeyi aç').click()
  await expect(page.locator('.browser')).toBeVisible()
})
