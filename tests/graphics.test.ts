import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Cascades } from '../packages/runtime/src/cascades.ts'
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
test('cascades follow camera, preserve global shader chunks and fall back to one sun', () => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(),
    rig = new Cascades()
  scene.add(sun)
  const g = { ...defaultGraphics, csm: true, cascades: 4, shadowSize: 2048 as const }
  const original = T.ShaderChunk.lights_fragment_begin
  const direction = new T.Vector3(-1, 2, 1)
  for (const cam of [
    new T.PerspectiveCamera(65, 1.8, 0.1, 300),
    new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 140),
  ]) {
    rig.configure(scene, cam, sun, direction, g, budget(g, false))
    rig.update(cam)
    assert.equal(rig.count, 3)
    const active = () =>
      scene.children.filter(
        (o): o is T.DirectionalLight => o instanceof T.DirectionalLight && o.visible,
      )
    assert.equal(active().length, 3)
    assert.ok(
      active().every(
        (l) => l.castShadow && l.shadow.camera.layers.isEnabled(1) && l.shadow.mapSize.x === 1024,
      ),
    )
    const old = active()[0]!.position.clone()
    cam.position.x += 25
    rig.update(cam)
    assert.ok(active()[0]!.position.distanceTo(old) > 20)
    const mobile = { ...g, profile: 'cinema' as const }
    rig.configure(scene, cam, sun, direction, mobile, budget(mobile, true))
    assert.equal(active().length, 2)
    assert.equal(active()[0]!.shadow.mapSize.x, 512)
    rig.configure(scene, cam, sun, direction, g, budget(g, true))
    assert.deepEqual(scene.children, [sun])
    assert.equal(sun.visible, true)
  }
  assert.equal(T.ShaderChunk.lights_fragment_begin, original)
})
