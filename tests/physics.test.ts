import { test } from 'node:test'
import assert from 'node:assert/strict'
import { preset, make } from '../packages/runtime/src/presets.ts'
import { bodySettings } from '../packages/runtime/src/format.ts'
import { Round } from '../packages/runtime/src/simulation.ts'
import { template } from '../packages/runtime/src/graph.ts'
test('jump requires ground, body drops, rebounds and can be pushed', () => {
  const p = preset('forest', true)
  const e = make('crate', 0, 0)
  e.y = 3
  e.body = { ...bodySettings(e), mode: 'dynamic', bounce: 0.6 }
  p.entities.push(e)
  const r = new Round(p)
  const body = r.physics.bodies.get(e.id)!.body
  r.physics.jump(6)
  r.physics.jump(15)
  assert.equal(r.physics.player.body.velocity.y, 6)
  let up = false
  for (let i = 0; i < 200; i++) {
    r.step(1 / 60, 0, 0)
    if (body.velocity.y > 1) up = true
  }
  assert.ok(up)
  assert.ok(body.position.y < 0.7)
  assert.ok(r.physics.grounded)
  for (let i = 0; i < 60; i++) r.step(1 / 60, 0, -1)
  assert.ok(body.position.z < -0.5)
})
test('contact jump node drives the physical player', () => {
  const p = preset('forest', true)
  const e = make('bush', 0, 3)
  const g = template('hello')
  g.nodes[0]!.op = 'enter'
  g.nodes[1]!.op = 'jump'
  g.nodes[1]!.amount = 8
  e.graph = g
  p.entities.push(e)
  const r = new Round(p)
  for (let i = 0; i < 12; i++) r.step(1 / 60, 0, 0)
  assert.ok(r.physics.player.body.position.y > 1.8)
})
