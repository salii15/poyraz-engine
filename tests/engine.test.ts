import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Mesh, MeshBasicMaterial, Scene, Texture } from 'three'
import { FixedClock } from '../packages/engine/src/clock.ts'
import { releaseTree } from '../packages/engine/src/resources.ts'

test('60 fixed updates per second across refresh rates', () => {
  for (const rate of [30, 60, 90, 120, 144]) {
    const clock = new FixedClock()
    let count = 0
    for (let i = 0; i <= rate; i++) {
      const alpha = clock.advance((i * 1000) / rate, (dt) => {
        assert.equal(dt, 1 / 60)
        count++
      })
      assert.ok(alpha >= 0 && alpha < 1)
    }
    assert.equal(count, 60)
  }
})
test('a long stall cannot cause more than five catch-up steps', () => {
  const clock = new FixedClock()
  let count = 0
  const tick = () => {
    count++
  }
  clock.advance(0, tick)
  clock.advance(30_000, tick)
  assert.equal(count, 5)
})
test('resuming drops background time and incomplete steps', () => {
  const clock = new FixedClock()
  let count = 0
  const tick = () => {
    count++
  }
  clock.advance(0, tick)
  clock.advance(10, tick)
  clock.reset()
  clock.advance(60000, tick)
  clock.advance(60010, tick)
  assert.equal(count, 0)
})
test('shared geometry, material and texture are released once', () => {
  const root = new Scene()
  const map = new Texture(),
    material = new MeshBasicMaterial({ map }),
    geometry = new BoxGeometry()
  let count = 0
  for (const asset of [geometry, material, map])
    asset.addEventListener('dispose', () => {
      count++
    })
  root.add(new Mesh(geometry, material), new Mesh(geometry, material))
  releaseTree(root)
  releaseTree(root)
  assert.equal(count, 3)
  assert.equal(root.children.length, 0)
})
