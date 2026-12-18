import { test } from 'node:test'
import assert from 'node:assert/strict'
import { landSchema, visibleTiles, lattice, elevation } from '../packages/runtime/src/land.ts'
import { highlands } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame } from '../packages/runtime/src/format.ts'
import { dab, defaultBrush } from '../packages/runtime/src/brush.ts'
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
