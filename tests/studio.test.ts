import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readHeight, heightSchema, sampleHeight } from '../packages/runtime/src/height.ts'
import { landSchema, lattice } from '../packages/runtime/src/land.ts'
test('unsigned RAW16 little endian has bilinear samples and reversible origin', async () => {
  const h = await readHeight(
    new File([new Uint8Array([0, 0, 0, 0, 255, 255, 255, 255])], 'terrain.raw'),
  )
  const l = landSchema.parse({ heightmap: h, size: 256 })
  assert.equal(lattice(l, 0, 0), 12)
  assert.equal(lattice(l, 128, 128), 24)
  assert.equal(sampleHeight({ ...h, flip: true }, 0, -128, 256), 24)
  assert.equal(heightSchema.safeParse({ ...h, width: 4 }).success, false)
  await assert.rejects(readHeight(new File([new Uint8Array(6)], 'bad.raw')))
})
test('spline grades are reversible and consistent on both sides of a chunk border', () => {
  const points = [
    { x: 24, y: 2, z: 0 },
    { x: 40, y: 2, z: 0 },
  ]
  const base = { id: 'a', kind: 'road', width: 6, depth: 1, offset: 1, points }
  const l = landSchema.parse({ relief: 0, paths: [base] })
  for (const x of [31, 32, 33]) assert.equal(lattice(l, x, 0), 3)
  assert.equal(lattice(l, 32, 7), 0)
  assert.equal(lattice({ ...l, paths: [] }, 32, 0), 0)
  const water = landSchema.parse({ relief: 0, paths: [{ ...base, kind: 'river' }] })
  assert.ok(Math.abs(lattice(water, 32, 0) - 2) < 1e-6)
  const lake = landSchema.parse({
    relief: 0,
    paths: [
      {
        ...base,
        kind: 'lake',
        points: [...points, { x: 40, z: 20, y: 5 }, { x: 24, z: 20, y: 6 }],
      },
    ],
  })
  assert.ok(Math.abs(lattice(lake, 32, 10) - 2) < 1e-6)
  assert.equal(lattice(lake, 54, 10), 0)
  assert.equal(landSchema.safeParse({ paths: [base, base] }).success, false)
})
import { cavern } from '../packages/runtime/src/caves.ts'
import { Dynamics } from '../packages/runtime/src/physics.ts'
import { preset } from '../packages/runtime/src/presets.ts'
test('tunnel has two level portals, a sunken path and streamed wall and roof colliders', () => {
  const l = landSchema.parse({
    relief: 0,
    paths: [
      {
        kind: 'cave',
        id: 'c1',
        width: 6,
        depth: 2,
        offset: 0,
        points: [
          { x: 0, y: 0, z: 15 },
          { x: 0, y: 0, z: -15 },
        ],
      },
    ],
  })
  l.nature.solid = false
  assert.equal(lattice(l, 0, 15), 0)
  assert.equal(lattice(l, 0, 0), -2)
  const geo = cavern(l.paths[0]!)!
  assert.ok(geo.boundingSphere!.radius > 15)
  geo.dispose()
  const physics = new Dynamics({ ...preset('forest', true), land: l }),
    w = physics.world,
    body = physics.player.body
  const step = () => physics.step(1 / 60, 0, 0, new Set())
  step()
  assert.ok(w.bodies.some((b) => b.shapes.length === 3))
  body.position.x = 170
  step()
  assert.ok(w.bodies.every((b) => b.shapes.length === 1))
})
import { landscapePreset, landscapes } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame } from '../packages/runtime/src/format.ts'
import { Round } from '../packages/runtime/src/simulation.ts'
import { trail } from '../packages/runtime/src/land.ts'
for (const k of Object.keys(landscapes) as (keyof typeof landscapes)[])
  test(k + ' route is playable from a game package', async () => {
    const r = new Round(await openGame(new Blob([await buildGame(landscapePreset(k))])))
    for (let i = 0; i < 700; i++) r.step(1 / 60, (trail(r.z - 1) - r.x) * 0.85, -1)
    assert.equal(r.status, 'won', k + ' stopped at ' + r.z + ' score ' + r.score)
  })
import { template } from '../packages/runtime/src/graph.ts'
import { Landscape } from '../packages/runtime/src/landscape.ts'
test('terrain event is emitted once per crossing and re-arms on exit', async () => {
  const p = landscapePreset('sky')
  const g = template('asphalt')
  g.nodes[1]!.op = 'bonus'
  g.nodes[1]!.amount = 1
  p.entities[0]!.graph = g
  p.land!.nature.solid = false
  const r = new Round(await openGame(new Blob([await buildGame(p)])))
  for (let i = 0; i < 20; i++) r.step(1 / 60, 0, 0)
  assert.equal(r.score, 1)
  r.physics.player.body.position.x = 15
  r.step(1 / 60, 0, 0)
  r.physics.player.body.position.x = 0
  r.step(1 / 60, 0, 0)
  assert.equal(r.score, 2)
})
test('local path edit retains distant chunk geometry', () => {
  const p = landscapePreset('summit'),
    land = p.land!
  const scene = new Landscape(p)
  scene.update(0, 0, 3)
  const far = scene.tiles.get('2,2'),
    near = scene.tiles.get('0,0')
  scene.sync({ ...land, paths: [] })
  scene.update(0, 0, 3)
  assert.equal(scene.tiles.get('2,2') === far, true)
  assert.equal(scene.tiles.get('0,0') === near, false)
  scene.dispose()
})
import { readFile } from 'node:fs/promises'
import { openProject } from '../packages/runtime/src/format.ts'
test('valley project and package agree on HUD, cave trigger and playable route', async () => {
  const file = async (ext: string) =>
    new Blob([new Uint8Array(await readFile('examples/Kaya-Vadisi.' + ext))])
  const project = await openProject(await file('poyproj'))
  const game = await openGame(await file('poygame'))
  assert.deepEqual(game.hud, project.level.hud)
  assert.deepEqual(game.land, project.level.land)
  const r = new Round(game)
  let triggered = false
  for (let i = 0; i < 700; i++) {
    r.step(1 / 60, (trail(r.z - 1) - r.x) * 0.85, -1)
    if (r.message.includes('Tünele')) triggered = true
  }
  assert.ok(triggered)
  assert.equal(r.status, 'won')
})
