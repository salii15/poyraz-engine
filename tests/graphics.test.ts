import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { budget, defaultGraphics } from '../packages/runtime/src/graphics.ts'
import { Radiance, importHDR } from '../packages/runtime/src/panorama.ts'
import { buildGame, openGame } from '../packages/runtime/src/format.ts'
import { preset } from '../packages/runtime/src/presets.ts'
test('Radiance RGBE embeds in a game, decodes values above white and resets', async () => {
  const file = new File(
    ['#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 32 +X 64\n', new Uint8Array(64 * 32 * 4).fill(132)],
    'test.hdr',
  )
  const panorama = await importHDR(file)
  const graphics = {
    ...defaultGraphics,
    environment: 'custom' as const,
    backdrop: true,
    rotation: 90,
  }
  const level = { ...preset(), panorama, graphics }
  const game = await openGame(new Blob([await buildGame(level)]))
  assert.equal(game.panorama?.data, panorama.data)
  const scene = new T.Scene(),
    light = new Radiance()
  scene.background = new T.Color(0xcccccc)
  light.apply(scene, graphics, 512, game.panorama, null)
  const map = scene.environment as T.DataTexture
  assert.equal(scene.background, map)
  assert.ok(T.DataUtils.fromHalfFloat(map.image.data![0]!) > 1)
  assert.equal(scene.environmentRotation.y, Math.PI / 2)
  light.restore(scene)
  light.apply(scene, defaultGraphics, 512, undefined, null)
  assert.equal(scene.environment, null)
  assert.ok(scene.background instanceof T.Color)
  light.clear()
  await assert.rejects(importHDR(new File(['broken'], 'test.hdr')))
  const unused = await openGame(
    new Blob([await buildGame({ ...level, graphics: defaultGraphics })]),
  )
  assert.equal(unused.panorama, undefined)
})
test('mobile auto budget reduces buffer size and environment resolution', () => {
  const mobile = budget(defaultGraphics, true),
    desktop = budget(defaultGraphics, false)
  assert.ok(mobile.pixels < desktop.pixels && mobile.hdrWidth < desktop.hdrWidth)
  const g = { ...defaultGraphics, ao: true, volume: true, reflections: true }
  const eco = budget(g, true),
    normal = budget(g, false)
  assert.ok(
    eco.aoSamples < normal.aoSamples && eco.fogSteps < normal.fogSteps && eco.scale < normal.scale,
  )
  assert.equal(eco.reflectionSteps, 0)
  assert.ok(normal.reflectionSteps > 0)
  assert.ok(budget({ ...g, profile: 'cinema' }, true).reflectionSteps < normal.reflectionSteps)
})
