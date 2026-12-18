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
    await page.waitForTimeout(900)
    expect(issues).toEqual([])
  })
}
