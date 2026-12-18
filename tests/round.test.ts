import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Round } from '../packages/runtime/src/simulation.ts'
import { preset, make } from '../packages/runtime/src/presets.ts'
test('one shot pickups, score lock and victory', () => {
  const level = preset('forest', true)
  level.entities.push(make('gate', 0, 3), make('crystal', 0, 0))
  level.goal = 1
  const r = new Round(level)
  r.step(0.01, 0, 0)
  assert.equal(r.locked, true)
  for (let i = 0; i < 39; i++) r.step(1 / 60, 0, -1)
  assert.equal(r.score, 1)
  for (let i = 0; i < 40; i++) r.step(1 / 60, 0, 1)
  assert.equal(r.status, 'won')
})
test('obstacles stop movement and hazard ends the round', () => {
  const l = preset('forest', true)
  l.entities.push(make('crate', 0, 1))
  const r = new Round(l)
  for (let i = 0; i < 60; i++) r.step(1 / 60, 0, -1)
  assert.ok(r.z > 1.9)
  l.entities[1]!.rule = 'hurt'
  r.step(0.1, 0, -1)
  assert.equal(r.status, 'lost')
})
