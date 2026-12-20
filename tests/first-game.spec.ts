import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { openProject } from '../packages/runtime/src/format.ts'

test('first game guide: edit in Studio, export, play on touch and reopen', async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/?lang=en')
  await page.getByLabel('Project file').setInputFiles('examples/Crystal-Valley.poyproj')
  await page.getByRole('dialog').getByRole('button', { name: 'Open Project' }).click()
  await page.getByRole('button', { name: 'World & XR' }).click()
  const target = page.getByLabel('Target score')
  await expect(target).toHaveValue('5')
  await target.fill('2')
  await target.press('Enter')

  const saved = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save project', exact: true }).click()
  const source = await readFile(await (await saved).path())
  const { level } = await openProject(new Blob([new Uint8Array(source)]))
  expect(level.goal).toBe(2)

  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const exported = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download Package' }).click()
  const file = await exported
  expect(file.suggestedFilename()).toMatch(/\.poygame$/)

  // A separate browser context ensures Arcade cannot read Studio's local draft.
  const touch = await browser.newPage({
    viewport: { width: 888, height: 480 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    touch.on('pageerror', (error) => errors.push(error.message))
    await touch.goto(new URL('/?player&lang=en', page.url()).href)
    await touch.getByLabel('Game package file').setInputFiles(await file.path())
    const score = touch.getByText('0 / 2', { exact: true })
    await expect(score).toBeVisible()
    await touch.getByRole('button', { name: 'Jump', exact: true }).tap()
    await touch.getByRole('button', { name: 'Exit game' }).tap()
    const installed = touch.getByRole('button', { name: level.name, exact: true })
    await expect(installed).toBeVisible()
    await touch.reload()
    await installed.tap()
    await expect(score).toBeVisible()
    expect(errors).toEqual([])
  } finally {
    await touch.close()
  }
})
