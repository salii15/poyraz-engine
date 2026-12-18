import { test, expect } from '@playwright/test'
for (const type of ['glb', 'fbx']) {
  test('Scout ' + type + ' animated model preview and persistence', async ({ page }) => {
    const issues: string[] = []
    page.on('pageerror', (e) => issues.push(e.message))
    page.on('console', (m) => {
      if (/PropertyBinding|THREE.WebGLProgram/.test(m.text())) issues.push(m.text())
    })
    await page.goto('/')
    await page.getByLabel('3B model dosyası').setInputFiles('examples/Scout.' + type)
    const preview = page.getByLabel('Önizleme', { exact: true })
    await expect(preview.locator('option')).toHaveCount(5, { timeout: 12000 })
    for (const name of ['Idle', 'Walk', 'Run', 'Jump']) await expect(preview).toContainText(name)
    await preview.selectOption('2')
    await page.waitForTimeout(700)
    await page.reload()
    await expect(preview).toHaveValue('2')
    await page.getByText('Oyuncu yap', { exact: true }).click()
    await expect(page.getByLabel('Yürü', { exact: true }).locator('option:checked')).toContainText(
      'Walk',
    )
    await page.locator('.flow-btn').click()
    await page.getByText('Klip oynat', { exact: true }).click()
    await expect(page.getByLabel('Animasyon klibi')).toContainText('Jump')
    await page.getByLabel('Akışı kapat').click()
    await page.getByLabel('Oyna', { exact: true }).click()
    await expect(page.locator('.pz-hud')).toBeVisible()
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Zıpla', exact: true }).click()
    await page.waitForTimeout(900)
    await expect(page.locator('.pz-scrim')).toHaveCount(0)
    expect(issues).toEqual([])
  })
}
