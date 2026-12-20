// Run with the web editor on port 5173. Use its normal bake + project export path.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { preset, make } from '../packages/runtime/src/presets.ts'
import { buildGame, saveProject, openProject } from '../packages/runtime/src/format.ts'

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } })
  page.setDefaultTimeout(60000)
  await page.goto('http://127.0.0.1:5173/')
  const data = await page.evaluate(() => {
    // Tileable embossed steel checker plate, height-derived tangent normals and packed ORM.
    const n = 128,
      canvas = document.createElement('canvas')
    canvas.width = canvas.height = n
    const ctx = canvas.getContext('2d')
    function height(x, y) {
      const i = Math.floor(x / 32),
        j = Math.floor(y / 32)
      const a = x - 32 * i - 16,
        b = y - 32 * j - 16
      const u = (a + ((i + j) & 1 ? b : -b)) * 0.707,
        v = (a - ((i + j) & 1 ? b : -b)) * 0.707
      return Math.max(0, Math.min(1, (1 - (u / 16) ** 2 - (v / 4) ** 2) * 2.4))
    }
    return ['albedo', 'normal', 'orm'].map((channel) => {
      const img = ctx.createImageData(n, n)
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const h = height(x, y),
            grain = 10 * Math.sin((x + 127 * y) * 127.4)
          const nx = height(x - 1, y) - height(x + 1, y),
            ny = height(x, y + 1) - height(x, y - 1)
          const scale = 127 / Math.hypot(nx, ny, 1)
          const l = 104 + grain + 92 * h
          const rgb =
            channel === 'albedo'
              ? [l * 0.85, l * 0.98, l * 1.14]
              : channel === 'normal'
                ? [128 + nx * scale, 128 + ny * scale, 128 + scale]
                : [214 + 41 * h, 122 + grain - 61 * h, 186 + 59 * h]
          img.data.set([...rgb, 255], (y * n + x) * 4)
        }
      ctx.putImageData(img, 0, 0)
      return { channel, data: canvas.toDataURL().split(',')[1] }
    })
  })
  const level = preset()
  level.name = 'Çelik Vadisi'
  level.textures = data.map(({ channel, data }) => ({
    name: 'Steel-' + channel + '.png',
    id: createHash('sha256').update(data).digest('hex'),
    data,
  }))
  const maps = Object.fromEntries(data.map((v, i) => [v.channel, level.textures[i].id]))
  const base = {
    emission: '#000000',
    intensity: 0,
    wire: false,
    solid: false,
    metalness: 0,
    roughness: 0.78,
    opacity: 1,
  }
  for (const e of level.entities) {
    if (e.kind === 'rock') e.material = { ...base, shader: 'basalt', wet: 0.22, detail: 0.89 }
    if (e.kind === 'gate') e.material = { ...base, shader: 'concrete' }
    if (e.kind === 'fence')
      e.material = { ...base, shader: 'brushed', metalness: 1, roughness: 0.31 }
  }
  for (const side of [-1, 1])
    level.entities.push({
      ...make('crate', side * 2, 1, 'steel' + (side < 0 ? '-l' : '-r')),
      name: side < 0 ? 'Çelik kasa A' : 'Çelik kasa B',
      shadow: 'box',
      material: { ...base, metalness: 1, roughness: 1, repeat: 1.5, maps },
    })
  const buffer = await saveProject({ level, selected: 'steel-l', version: 1 })
  await page
    .getByLabel('Proje dosyası')
    .setInputFiles({
      name: 'steel.poyproj',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from(buffer),
    })
  await page.getByText('Projeyi aç', { exact: true }).click()
  await page.getByRole('button', { name: 'Çelik Vadisi', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Dünya', exact: true }).click()
  await page.getByText('Lightmap üret').click()
  await page.getByLabel('Haritayı kullan').waitFor()
  const dl = page.waitForEvent('download')
  await page.getByLabel('Projeyi kaydet', { exact: true }).click()
  const bytes = await readFile(await (await dl).path())
  const doc = await openProject(new Blob([bytes]))
  if (!doc.level.bake) throw Error('Missing lightmap')
  await writeFile('examples/Steel-Valley.poyproj', bytes)
  await writeFile('examples/Steel-Valley.poygame', await buildGame(doc.level))
  console.log(doc.level.name, doc.level.textures.length, doc.level.bake.count, bytes.length)
} finally {
  await browser.close()
}
