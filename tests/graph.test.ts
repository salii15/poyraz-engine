import { test } from 'node:test'
import assert from 'node:assert/strict'
import { template, issue } from '../packages/runtime/src/graph.ts'
import { Round } from '../packages/runtime/src/simulation.ts'
import { preset, make } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame } from '../packages/runtime/src/format.ts'

test('score branch, timer and entry-only events survive export', async () => {
  const p = preset('forest', true)
  p.entities[0]!.graph = template('clock', 3)
  const gate = make('gate', 0, 3)
  gate.graph = template('gate', 3)
  p.entities.push(gate)
  const r = new Round(await openGame(new Blob([await buildGame(p)])))
  for (let i = 0; i < 190; i++) r.step(1 / 60, 0, 0)
  assert.equal(r.status, 'playing')
  assert.equal(r.score, 3)
  for (let i = 0; i < 40; i++) r.step(1 / 60, 1, 0)
  for (let i = 0; i < 40; i++) r.step(1 / 60, -1, 0)
  assert.equal(r.status, 'won')
})
test('contact does not fire on every step, cycle is rejected', () => {
  const p = preset('forest', true)
  const gift = make('crystal', 0, 3)
  const g = template('gift', 7)
  g.nodes.pop()
  g.edges.pop()
  gift.graph = g
  p.entities.push(gift)
  const r = new Round(p)
  for (let i = 0; i < 80; i++) r.step(1 / 60, 0, 0)
  assert.equal(r.score, 7)
  const id = g.nodes[1]!.id
  g.edges.push({ from: id, to: id, port: 'next' })
  assert.match(issue(g), /Cycle/i)
})
