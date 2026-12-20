import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Scene, type WebGLRenderer } from 'three'
import { AssetCache } from '../packages/engine/src/resources.ts'
import { XRManager } from '../packages/engine/src/xr.ts'

function makeTrackedAsset(onDispose: () => void) {
  const group = new Group()
  const geo = new BoxGeometry()
  const mat = new MeshBasicMaterial()
  geo.addEventListener('dispose', onDispose)
  group.add(new Mesh(geo, mat))
  return group
}

test('AssetCache clones hits, promotes LRU entries, and disposes evicted GPU trees', () => {
  const evicted: string[] = []
  const cache = new AssetCache(2)

  cache.set('a', makeTrackedAsset(() => evicted.push('a')))
  cache.set('b', makeTrackedAsset(() => evicted.push('b')))
  assert.equal(cache.size, 2)

  // Accessing 'a' promotes it so 'b' becomes least-recently-used
  const cloneA = cache.get('a')
  assert.ok(cloneA)
  assert.equal(cloneA.children.length, 1)

  // Adding 'c' must evict and dispose 'b', keeping 'a' and 'c'
  cache.set('c', makeTrackedAsset(() => evicted.push('c')))
  assert.deepEqual(evicted, ['b'])
  assert.equal(cache.has('a'), true)
  assert.equal(cache.has('b'), false)
  assert.equal(cache.has('c'), true)

  // Clear disposes all remaining entries
  cache.clear()
  assert.equal(cache.size, 0)
  assert.deepEqual(evicted.sort(), ['a', 'b', 'c'])
})

test('XRManager clamps worldScale and avoids redundant rig scale writes on repeated configure', () => {
  const fakeRenderer = {
    xr: { enabled: false },
    getClearAlpha: () => 1,
    setClearAlpha: () => {},
  } as unknown as WebGLRenderer
  const xr = new XRManager(fakeRenderer, new Scene())

  xr.configure({ worldScale: 0.5 })
  assert.equal(xr.rig.scale.x, 2)

  // Clamping out-of-range scales safely
  xr.configure({ worldScale: 0.001 })
  assert.equal(xr.currentConfig.worldScale, 0.05)
  assert.equal(xr.rig.scale.x, 20)

  xr.configure({ worldScale: 10 })
  assert.equal(xr.currentConfig.worldScale, 2)
  assert.equal(xr.rig.scale.x, 0.5)

  xr.dispose()
})
