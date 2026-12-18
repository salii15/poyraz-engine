import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { asset } from '../packages/runtime/src/art.ts'
import { make } from '../packages/runtime/src/presets.ts'
import {
  ready,
  Detail,
  ShadowMeter,
  defaults,
  tier,
  coverage,
} from '../packages/runtime/src/lod.ts'
test('projected size, hysteresis and fixed detail overrides', async () => {
  await ready
  const e = make('hero'),
    root = asset(e, 'forest')
  const cam = new T.PerspectiveCamera(60)
  assert.ok(coverage(cam, 2, 4) > coverage(cam, 2, 10))
  assert.equal(tier(0.2, 0), 0)
  assert.equal(tier(0.2, 1), 1)
  assert.equal(tier(0.07, 2), 2)
  assert.equal(tier(0.07, 1), 1)
  const detail = new Detail(root, new ShadowMeter())
  const mesh = root.children[0] as T.Mesh
  const original = mesh.geometry
  assert.ok(detail.counts[0]! > detail.counts[1]! && detail.counts[1]! > detail.counts[2]!)
  cam.position.set(0, 1, 60)
  detail.update(cam, e, defaults)
  assert.equal(detail.active, 2)
  assert.equal(mesh.castShadow, false)
  assert.ok(detail.proxyCount < detail.counts[2]!)
  const proxy = root.getObjectByName('ShadowProxy')!
  assert.equal(proxy.layers.test(cam.layers), false)
  for (const name of ['position', 'uv', 'normal', 'color'])
    assert.equal(mesh.geometry.getAttribute(name), original.getAttribute(name))
  detail.update(cam, { ...e, shadow: 'full', lod: 'full' }, defaults)
  assert.equal(mesh.geometry, original)
  assert.ok(mesh.castShadow && !proxy.visible)
  detail.update(cam, { ...e, shadow: 'box' }, defaults)
  assert.equal(detail.proxyCount, 12)
  detail.dispose()
  assert.equal(root.children.length, 1)
  assert.equal(mesh.geometry, original)
})
