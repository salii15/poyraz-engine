import { chromium } from '@playwright/test'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { once } from 'node:events'

// Exercise the exact web bundle copied to both wrappers. No phone or native bridge is used.
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1)
    if (!/^(index\.html|mark\.svg|assets\/[\w.-]+)$/.test(path)) {
      res.writeHead(404).end()
      return
    }
    const resources = await Promise.all(
      ['android/app/src/main/assets/public', 'ios/App/App/public', 'dist-mobile'].map((base) =>
        readFile('apps/client/' + base + '/' + path),
      ),
    )
    assert.ok(resources[0].equals(resources[1]) && resources[1].equals(resources[2]))
    const mime = {
      html: 'text/html; charset=utf-8',
      css: 'text/css',
      js: 'text/javascript',
      woff2: 'font/woff2',
      svg: 'image/svg+xml',
      poygame: 'application/octet-stream',
    }
    res.writeHead(200, { 'Content-Type': mime[path.split('.').at(-1)] }).end(resources[0])
  } catch (e) {
    console.error(e)
    process.exitCode = 1
    res.writeHead(500).end()
  }
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:' + server.address().port)
  if (process.argv.includes('--carrier')) {
    await page.setViewportSize({ width: 740, height: 360 })
    await page.getByLabel('Oyun dosyası').setInputFiles('examples/Poyraz-07.poygame')
    await page.locator('.sortie[data-profile="eco"]').waitFor()
    await page.getByRole('button', { name: 'Hava', exact: true }).tap()
    for (let i = 0; i < 2; i++)
      await page.getByRole('button', { name: 'Kamera', exact: true }).tap()
    await page.screenshot({ path: 'tmp/canopy-mobile.png' })
    await page.getByRole('button', { name: 'İniş eğitimi' }).tap()
    await page.locator('.sortie[data-phase="parked"]').waitFor({ timeout: 185000 })
    await page.screenshot({ path: 'tmp/arrest-mobile.png' })
    await page.getByRole('button', { name: 'Yeni uçuş' }).tap()
    await page.locator('.sortie[data-phase="ready"]').waitFor()
    await page.getByRole('button', { name: 'Kalkış' }).tap()
    await page.locator('.sortie[data-phase="flight"]').waitFor({ timeout: 90000 })
    await page.getByRole('button', { name: 'Gemi turu' }).tap()
    await page.getByText('Otomatik tur').waitFor()
    assert.deepEqual(errors, [])
    console.log('Mobile Poyraz 07 package verified: cockpit, recovery, launch and orbit.')
  } else {
    await page.getByLabel('Oyun dosyası').setInputFiles('examples/Snowy-Peaks.poygame')
    await page.getByText('0 / 4').waitFor()
    await page.waitForTimeout(1100)
    await page.screenshot({ path: 'tmp/mobile-player.png' })
    await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    await page.reload()
    await page.getByRole('button', { name: 'Karlı Zirveler', exact: true }).tap()
    await page.getByText('0 / 4').waitFor()
    await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    await page.getByLabel('Oyun dosyası').setInputFiles('examples/Jump-Valley.poygame')
    await page.getByText('0 / 3').waitFor()
    await page.getByText(/Üç mavi taşı/).waitFor()
    await page.getByRole('button', { name: 'Zıpla' }).tap()
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'tmp/mobile-mechanics.png' })
    assert.equal(await page.locator('.pz-scrim').count(), 0)
    await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    await page.getByRole('button', { name: 'Kıyı Tatbikatı', exact: true }).tap()
    const board = page.locator('.board')
    await board.waitFor()
    await page.screenshot({ path: 'tmp/mobile-coast.png' })
    await board.tap()
    await page.getByText('Fren', { exact: true }).tap()
    await page.getByText(/km\/sa/).waitFor()
    await board.tap()
    await page.getByRole('button', { name: 'Zıpla' }).waitFor()
    assert.equal(await page.locator('.pz-scrim').count(), 0)
    await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    await page.getByLabel('Oyun dosyası').setInputFiles('examples/Steel-Valley.poygame')
    await page.getByText('0 / 5').waitFor()
    await page.waitForTimeout(900)
    await page.screenshot({ path: 'tmp/mobile-pbr.png' })
    assert.equal(await page.locator('.pz-scrim').count(), 0)
    await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    await page.getByLabel('Oyun dosyası').setInputFiles('examples/Cinematic-Coast.poygame')
    await board.waitFor()
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'tmp/mobile-cinema.png' })
    await page.getByRole('button', { name: 'Duraklat' }).tap()
    await page.getByText('Tasarruf · En fazla 0.72 MP').waitFor()
    await page.getByLabel('Grafik kalitesi').selectOption('balanced')
    await page.getByText('Dengeli · En fazla 1.20 MP').waitFor()
    await page.getByRole('button', { name: 'Devam et' }).tap()
    await board.tap()
    await page.getByText(/km\/sa/).waitFor()
    await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForTimeout(750)
    assert.equal(await page.locator('.pz-scrim').count(), 0)
    await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    await page.getByLabel('Oyun dosyası').setInputFiles('examples/Pine-Pass.poygame')
    await page.getByText('0 / 3').waitFor()
    await page.waitForTimeout(950)
    await page.screenshot({ path: 'tmp/mobile-land.png' })
    await page.getByRole('button', { name: 'Zıpla' }).tap()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(750)
    assert.equal(await page.locator('.pz-scrim').count(), 0)
    await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    await page.getByLabel('Oyun dosyası').setInputFiles('examples/Rock-Valley.poygame')
    await page.getByText('Yolu takip et ve üç kristali topla').waitFor()
    assert.equal(
      await page.locator('.pz-hud').evaluate((el) => getComputedStyle(el).flexDirection),
      'row-reverse',
    )
    await page.waitForTimeout(900)
    await page.screenshot({ path: 'tmp/mobile-valley.png' })
    await page.getByRole('button', { name: 'Zıpla' }).tap()
    assert.equal(await page.locator('.pz-scrim').count(), 0)
    await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    await page.getByLabel('Oyun dosyası').setInputFiles('examples/North-Ridge.poygame')
    await page.getByRole('button', { name: 'Yola çık' }).waitFor()
    await page.screenshot({ path: 'tmp/intro-ridge.png' })
    await page.getByRole('button', { name: 'Yola çık' }).tap()
    await page.locator('.ui-health b').filter({ hasText: '75' }).waitFor()
    await page.getByRole('button', { name: 'İlk yardım' }).tap()
    await page.getByText('Bir kristal gerekiyor.').waitFor()
    await page.screenshot({ path: 'tmp/mobile-ridge.png' })
    await page.getByRole('button', { name: 'Menü', exact: true }).tap()
    await page.getByRole('button', { name: 'Ayrıl' }).waitFor()
    await page.getByRole('button', { name: 'Ayrıl' }).tap()
    for (const [file, label] of [
      ['Mountain-Drive', 'D1'],
      ['Flight-School', 'TAS'],
      ['Open-Sea', 'Dümen'],
      ['Lighthouse-Strait', 'Makine'],
    ]) {
      await page.getByLabel('Oyun dosyası').setInputFiles('examples/' + file + '.poygame')
      await page.locator('.instruments').filter({ hasText: label }).waitFor()
      await page.waitForTimeout(780)
      if (file === 'Lighthouse-Strait') {
        await page.getByLabel('Sesi aç').tap()
        await page.getByRole('button', { name: 'Düdük' }).tap()
        await page.getByRole('button', { name: 'Köprüüstü' }).tap()
        await page.getByRole('button', { name: 'Rota tut' }).tap()
        await page.setViewportSize({ width: 844, height: 390 })
        await page.waitForTimeout(650)
      }
      await page.screenshot({ path: 'tmp/mobile-' + file + '.png' })
      await page.getByRole('button', { name: 'Aracı sıfırla' }).tap()
      await page.getByRole('button', { name: 'Oyundan çık' }).tap()
    }
    await page.getByRole('button', { name: /Poyraz 07/ }).tap()
    await page.locator('.sortie[data-profile="eco"]').waitFor()
    await page.getByRole('button', { name: 'Kalkış' }).tap()
    await page.locator('.sortie[data-phase="flight"]').waitFor({ timeout: 90000 })
    await page.getByRole('button', { name: 'Gemi turu' }).tap()
    await page.getByText('Otomatik tur').waitFor()
    await page.screenshot({ path: 'tmp/mobile-carrier.png' })
    assert.deepEqual(errors, [])
    console.log('Mobile web bundle verified. Package imported, persisted and relaunched.')
  }
} finally {
  await browser.close()
  server.close()
}
