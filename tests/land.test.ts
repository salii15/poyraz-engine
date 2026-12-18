import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  trail,
  weights,
  landSchema,
  visibleTiles,
  lattice,
  elevation,
} from '../packages/runtime/src/land.ts'
import { highlands } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame } from '../packages/runtime/src/format.ts'
import { dab, defaultBrush } from '../packages/runtime/src/brush.ts'
import { Landscape } from '../packages/runtime/src/landscape.ts'
import { scatter } from '../packages/runtime/src/scatter.ts'
import { Round } from '../packages/runtime/src/simulation.ts'
test('brush crosses tile borders, supports smoothing, flatten and restores source without mutating snapshots', () => {
  const flat = landSchema.parse({ relief: 0 }),
    p = { x: 0, z: 0 }
  const hill = dab(flat, defaultBrush, p, 0)
  assert.equal(lattice(flat, 0, 0), 0)
  assert.equal(Object.keys(hill.tiles).length, 4)
  const line = dab(hill, defaultBrush, { x: 42, z: 0 }, 0, p)
  for (let i = 1; i <= 42; i++) assert.ok(lattice(line, i, 0) > 0)
  const lower = dab(line, { ...defaultBrush, mode: 'lower' }, p, 0)
  assert.ok(lattice(lower, 0, 0) < lattice(line, 0, 0))
  const table = dab(hill, { ...defaultBrush, mode: 'flatten', strength: 1 }, p, 3.5)
  assert.equal(lattice(table, 0, 0), 3.5)
  const soft = dab(table, { ...defaultBrush, mode: 'smooth' }, p, 0)
  assert.ok(lattice(soft, 1, 0) < lattice(table, 1, 0))
  assert.equal(lattice(dab(soft, { ...defaultBrush, mode: 'restore' }, p, 0), 0, 0), 0)
})
test('PBR painting preserves heights, blends weights and packs the fourth layer', async () => {
  const p = highlands(),
    point = { x: 1, z: 2 }
  const original = p.land!
  const rock = dab(original, { ...defaultBrush, mode: 'paint', layer: 2, strength: 1 }, point, 0)
  assert.deepEqual(weights(rock, 1, 2), [0, 0, 1, 0])
  const snow = dab(rock, { ...defaultBrush, mode: 'paint', layer: 3, strength: 0.5 }, point, 0)
  p.land = snow
  const loaded = (await openGame(new Blob([await buildGame(p)]))).land!
  const blend = weights(loaded, 1, 2)
  assert.ok(Math.abs(blend[3]! - 0.5) < 0.005)
  assert.equal(lattice(loaded, 1, 2), lattice(original, 1, 2))
  const cleared = dab(loaded, { ...defaultBrush, mode: 'erase' }, point, 0)
  assert.deepEqual(weights(cleared, 1, 2), weights(original, 1, 2))
  assert.equal(weights(rock, 1, 2)[2], 1)
})
test('scatter is reproducible across quality tiers, exclusions and masking', () => {
  const l = landSchema.parse({ relief: 0 })
  const list = scatter(l, 0, 0, 'trees', [])
  assert.ok(list.length > 6)
  const reduced = scatter(l, 0, 0, 'trees', [], 0.4)
  assert.ok(reduced.length < list.length)
  assert.ok(reduced.every((q) => list.some((t) => q.x === t.x && q.z === t.z && q.size === t.size)))
  const place = list[0]!
  const masked = dab(l, { ...defaultBrush, mode: 'clear', strength: 1 }, place, 0)
  assert.ok(!scatter(masked, 0, 0, 'trees', []).some((q) => q.x === place.x && q.z === place.z))
  const restored = dab(masked, { ...defaultBrush, mode: 'grow', strength: 1 }, place, 0)
  assert.deepEqual(scatter(restored, 0, 0, 'trees', []), list)
  assert.deepEqual(scatter({ ...l, nature: { ...l.nature, grass: 0 } }, 0, 0, 'grass', []), [])
  const hero = { ...highlands().entities[0]!, x: place.x, z: place.z }
  assert.ok(!scatter(l, 0, 0, 'trees', [hero]).some((q) => q.x === place.x && q.z === place.z))
  const changed = dab(l, { ...defaultBrush, mode: 'paint', layer: 1, strength: 1 }, place, 0)
  assert.ok(!scatter(changed, 0, 0, 'trees', []).some((q) => q.x === place.x && q.z === place.z))
})
test('the generated route remains playable past a tile seam with solid trees and boulders', () => {
  const r = new Round(highlands())
  for (let i = 0; i < 700; i++) r.step(1 / 60, (trail(r.z - 1) - r.x) * 0.85, -1)
  assert.equal(r.score, 3)
  assert.equal(r.status, 'won')
})
test('render tiles stitch across LOD boundaries and evict their GPU data on travel', () => {
  const level = highlands()
  level.land!.size = 2048
  const scene = new Landscape(level)
  scene.update(0, 0, 5)
  const full = scene.stats
  assert.equal(full.total, 4096)
  assert.equal(full.active, 121)
  assert.equal(full.geometry, 35072)
  const edge = scene.tiles.get('1,0')!.mesh.geometry
  const position = edge.getAttribute('position')
  for (let i = 1; i < 32; i += 2) {
    const idx = 33 * i + 32
    assert.ok(
      Math.abs(position.getY(idx) - (position.getY(idx - 33) + position.getY(idx + 33)) * 0.5) <
        0.00001,
    )
  }
  let disposed = false
  edge.addEventListener('dispose', () => {
    disposed = true
  })
  scene.update(0, 0, 3)
  const eco = scene.stats
  assert.ok(eco.active === 49 && eco.geometry < full.geometry && eco.instances < full.instances)
  scene.update(640, 470, 3)
  assert.equal(scene.tiles.has('1,0'), false)
  assert.ok(disposed)
  scene.update(0, 0, 5)
  assert.deepEqual(scene.stats, full)
  scene.dispose()
  assert.equal(scene.tiles.size, 0)
  console.log({ full, eco })
})
test('open world stays bounded with 4096 tiles and downshifts distant geometry', () => {
  const land = landSchema.parse({ size: 2048 })
  const near = visibleTiles(land, 0, 0, 5),
    far = visibleTiles(land, 508, -312, 5)
  assert.equal(near.length, 121)
  assert.equal(far.length, 121)
  assert.equal(near.filter((t) => t.step === 1).length, 9)
  assert.equal(visibleTiles(land, 0, 0, 3).length, 49)
  assert.ok(visibleTiles(land, 1023, -1023, 3).length <= 16)
  assert.equal(elevation(land, -3, 8), lattice(land, -3, 8))
})
test('terrain package spawns on a heightfield, crosses a tile and jumps', async () => {
  const level = highlands()
  level.entities[0]!.z = 34
  const game = await openGame(new Blob([await buildGame(level)]))
  const r = new Round(game)
  for (let i = 0; i < 120; i++) r.step(1 / 60, 0, -1)
  assert.ok(r.z < 31)
  for (let i = 0; i < 60; i++) r.step(1 / 60, 0, 0)
  const player = r.physics.player
  assert.ok(
    Math.abs(player.body.position.y - player.offset - elevation(game.land, r.x, r.z)) < 0.25,
  )
  assert.ok(r.physics.grounded)
  r.jump()
  assert.ok(player.body.velocity.y > 3)
  assert.ok(r.physics.world.bodies.length <= game.entities.length + 4)
})
