import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { openGame, openProject } from '../packages/runtime/src/format.ts'
import { make } from '../packages/runtime/src/presets.ts'
import { block } from '../packages/runtime/src/graph.ts'
import { Round } from '../packages/runtime/src/simulation.ts'
test('coast scenario roundtrip and checkpoint beyond normal scene bounds', async () => {
  const file = async (ext: string) =>
    new Blob([new Uint8Array(await readFile('examples/Kiyi-Tatbikati.' + ext))])
  const level = await openGame(await file('poygame'))
  assert.deepEqual(level, (await openProject(await file('poyproj'))).level)
  const round = new Round(level)
  for (let i = 0; i < 1000; i++) round.step(1 / 60, 0, -1, true)
  assert.equal(round.status, 'won')
  const drive = new Round(level)
  drive.toggleVehicle()
  const car = drive.physics.rover!
  assert.ok(car.driving)
  for (let i = 0; i < 140; i++) drive.step(1 / 60, 0, -1)
  assert.ok(car.speed > 20)
  drive.toggleVehicle()
  assert.ok(car.driving)
  car.brake = true
  for (let i = 0; i < 120; i++) drive.step(1 / 60, 0, 0)
  assert.ok(car.speed <= 3)
  drive.toggleVehicle()
  assert.ok(!car.driving)
  drive.toggleVehicle()
  for (let i = 0; i < 800; i++) drive.step(1 / 60, 0, -1)
  assert.equal(drive.score, 2)
  assert.equal(drive.status, 'won')
})
test('exit obstruction, Blueprint vehicle events, steering and reverse', async () => {
  const level = await openGame(
    new Blob([new Uint8Array(await readFile('examples/Kiyi-Tatbikati.poygame'))]),
  )
  const nodes = [
    block('board', 0, 0),
    block('bonus', 0, 0),
    block('dismount', 0, 0),
    block('bonus', 0, 0),
  ]
  level.entities[0]!.graph = {
    nodes,
    edges: [0, 2].map((i) => ({ from: nodes[i]!.id, to: nodes[i + 1]!.id, port: 'next' })),
  }
  const r = new Round({ ...level, entities: [...level.entities, make('crate', -1.05, 3.1)] })
  r.toggleVehicle()
  assert.equal(r.score, 1)
  r.toggleVehicle()
  assert.equal(r.score, 2)
  assert.ok(r.x > 2.5)
  r.toggleVehicle()
  for (let i = 0; i < 65; i++) r.step(1 / 60, 0.6, -1)
  assert.ok(r.x > 1.05)
  const reverse = new Round(level)
  reverse.toggleVehicle()
  for (let i = 0; i < 60; i++) reverse.step(1 / 60, 0, 1)
  assert.ok(reverse.z > 4)
})
