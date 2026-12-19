import test from 'node:test'
import assert from 'node:assert/strict'
import { conditions, climateDefault, particleBudget } from '../packages/runtime/src/climate.ts'
test('weather fronts crossfade, day wraps and zero freezes time', () => {
  const c = { ...climateDefault, hour: 23, minutes: 1, interval: 20 }
  assert.equal(conditions(c, 60).hour, 23)
  assert.equal(conditions(c, 5).hour, 1)
  assert.equal(conditions({ ...c, minutes: 0 }, 15).hour, 23)
  assert.equal(conditions(c, 40).rain, c.strength)
  assert.equal(conditions(c, 35).rain, c.strength / 2)
  assert.equal(conditions(c, 80).snow, c.strength)
  assert.equal(particleBudget(true) * 5, particleBudget(false))
})

import { Round } from '../packages/runtime/src/simulation.ts'
import { highlands } from '../packages/runtime/src/presets.ts'
import { rigDefaults, type RigKind } from '../packages/runtime/src/rigConfig.ts'
import { polar } from '../packages/runtime/src/aero.ts'
function bench(kind: RigKind) {
  const level = highlands()
  level.vehicle = rigDefaults(kind)
  level.entities = level.entities.slice(0, 1)
  const l = level.land!
  l.relief = 0
  l.size = 2048
  l.nature.solid = false
  if (kind === 'boat') l.sea = { height: 4, swell: 1 }
  const r = new Round(level),
    rig = r.physics.rig!
  const advance = (frames: number, steer = 0, z = -1) => {
    for (let i = 0; i < frames; i++) r.step(1 / 60, steer, z)
  }
  return { r, rig, advance }
}
test('4x4 shifts, steers, prevents a moving exit, brakes, reverses and reboards', () => {
  const { r, rig, advance } = bench('truck')
  advance(240)
  assert.ok(rig.speed > 45 && rig.transmission.gear >= 2)
  r.toggleVehicle()
  assert.equal(rig.driving, true)
  advance(60, 0.35)
  assert.ok(r.x > 1)
  rig.brake = true
  advance(240, 0, 0)
  assert.ok(rig.speed <= 1)
  r.toggleVehicle()
  assert.equal(rig.driving, false)
  r.toggleVehicle()
  assert.equal(rig.driving, true)
  advance(60, 0, 1)
  assert.equal(rig.transmission.gear, -1)
  assert.ok(rig.speed > 5)
})
test('lift falls beyond stall, controls need airspeed and a powered takeoff climbs', () => {
  assert.ok(polar(0.52).stall && polar(0.52).cl < polar(0.22).cl)
  const { rig, advance } = bench('plane')
  advance(480)
  assert.ok(rig.body.position.y < 1.4)
  rig.pitch = 1
  advance(420)
  assert.ok(rig.airspeed > 95 && rig.body.position.y > 9 && rig.body.velocity.y > 2)
  rig.pitch = 0
  advance(120)
  assert.ok(rig.body.position.y > 23)
})
test('six buoyancy points keep a moving hull afloat through swells and rudder input', () => {
  const { r, rig, advance } = bench('boat')
  advance(480)
  assert.ok(r.z < -60 && rig.speed > 30)
  advance(240, 0.4)
  assert.ok(r.x > 9)
  assert.ok(Math.abs(rig.body.position.y - 4) < 0.7)
  rig.reset()
  r.toggleVehicle()
  assert.ok(rig.driving, 'cannot dismount under water')
})

import { training } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame, saveProject, openProject } from '../packages/runtime/src/format.ts'
for (const kind of ['plane', 'truck', 'boat'] as const) {
  test(kind + ' training project and package preserve controls and can finish', async () => {
    const level = training(kind)
    const project = await openProject(
      new Blob([await saveProject({ level, version: 1, selected: level.entities[0]!.id })]),
    )
    const game = await openGame(new Blob([await buildGame(project.level)]))
    assert.deepEqual(game.vehicle, level.vehicle)
    assert.deepEqual(game.climate, level.climate)
    const r = new Round(game),
      m = r.physics.rig!
    for (let i = 0; i < 1300 && r.status === 'playing'; i++) {
      m.pitch = i >= 480 && i < 920 ? 1 : 0
      // Helm correction counters the side wind and wave drift.
      r.step(
        1 / 60,
        kind === 'boat'
          ? -r.x * 0.015 - m.body.velocity.x * 0.044 + m.body.angularVelocity.y * 0.28
          : 0,
        -1,
      )
    }
    assert.equal(r.status, 'won')
    assert.equal(r.score, 3)
  })
}

import { Landscape } from '../packages/runtime/src/landscape.ts'
test('fixed mountain view reduces geometry on mobile without changing spawn data', () => {
  const l = training('truck')
  const landscape = new Landscape(l)
  function count(radius: number) {
    landscape.update(0, 3, radius)
    let triangles = 0
    for (const tile of landscape.tiles.values())
      for (const batch of tile.batches) {
        const g = batch.geometry
        triangles += (batch.count * (g.index?.count ?? g.getAttribute('position').count)) / 3
      }
    return { tiles: landscape.tiles.size, triangles }
  }
  try {
    const full = count(5),
      low = count(3)
    assert.equal(full.tiles, 121)
    assert.equal(low.tiles, 49)
    assert.ok(low.triangles > 0 && low.triangles < full.triangles * 0.5)
    assert.deepEqual(count(5), full)
  } finally {
    landscape.dispose()
  }
})
