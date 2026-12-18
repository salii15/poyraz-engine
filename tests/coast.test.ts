import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { openGame, openProject } from '../packages/runtime/src/format.ts'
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
