import { test } from 'node:test'
import assert from 'node:assert/strict'
import { preset } from '../packages/runtime/src/presets.ts'
import { Round } from '../packages/runtime/src/simulation.ts'
import { block } from '../packages/runtime/src/graph.ts'
import { autoMotion } from '../packages/runtime/src/motion.ts'

test('locomotion, sprint, jump, landing, one shot events and timed clips', () => {
  const level = preset('forest', true)
  const hero = level.entities[0]!
  const nodes = [
    block('walk', 0, 0),
    block('sprint', 0, 0),
    block('land', 0, 0),
    block('bonus', 0, 0),
    block('run', 0, 0),
    { ...block('playClip', 0, 0), clip: 2 },
  ]
  hero.graph = {
    nodes,
    edges: [0, 2, 4].map((i) => ({ from: nodes[i]!.id, to: nodes[i + 1]!.id, port: 'next' })),
  }
  const r = new Round(level)
  const step = (x = 0) => r.step(1 / 60, x, 0)
  step(1)
  assert.equal(r.state, 'walk')
  step(1)
  assert.equal(r.state, 'run')
  assert.equal(r.overrides.get(hero.id)?.clip, 2)
  r.jump()
  step()
  assert.equal(r.state, 'airborne')
  for (let i = 0; i < 120; i++) step()
  assert.equal(r.state, 'idle')
  assert.equal(r.score, 1)
  assert.equal(r.overrides.size, 0)
  assert.deepEqual(
    autoMotion(['AN_Jump', 'AN_Run', 'AN_Idle', 'AN_Walk'].map((name) => ({ name, duration: 1 }))),
    { idle: 2, walk: 3, run: 1, airborne: 0 },
  )
})
