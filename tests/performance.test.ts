import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ActionState } from '../packages/engine/src/input.ts'
import { FrameMetrics } from '../packages/engine/src/metrics.ts'
import { hudChanged, type HudLike } from '../packages/runtime/src/hudDiff.ts'

test('ActionState performs O(1) reference-counted multi-key action lookups without drift', () => {
  const state = new ActionState({
    ShiftLeft: 'sprint',
    ShiftRight: 'sprint',
    KeyW: 'up',
  })

  assert.equal(state.held('sprint'), false)
  assert.equal(state.press('ShiftLeft'), true)
  assert.equal(state.press('ShiftLeft'), true) // duplicate keydown repeat ignored
  assert.equal(state.press('ShiftRight'), true)
  assert.equal(state.held('sprint'), true)

  // Releasing one key while the other is held keeps the action active
  state.release('ShiftLeft')
  assert.equal(state.held('sprint'), true)

  // Releasing the second key clears the action
  state.release('ShiftRight')
  assert.equal(state.held('sprint'), false)

  // Unbound keys are ignored and reset clears everything
  assert.equal(state.press('KeyZ'), false)
  state.press('KeyW')
  assert.equal(state.held('up'), true)
  state.reset()
  assert.equal(state.held('up'), false)
})

test('FrameMetrics computes rolling avgMs, p95Ms, and over-budget counts with ring-buffer wraparound', () => {
  const metrics = new FrameMetrics(20, 16.67)
  let t = 1000
  metrics.record(t)
  // 19 normal 16ms frames + 1 spike of 40ms
  for (let i = 0; i < 19; i++) {
    t += 16
    metrics.record(t)
  }
  t += 40
  metrics.record(t)

  const snap = metrics.snapshot()
  assert.equal(snap.samples, 20)
  assert.equal(snap.overBudget, 1)
  assert.equal(snap.p95Ms, 40)
  assert.ok(snap.avgMs > 16 && snap.avgMs < 18)

  metrics.reset()
  assert.equal(metrics.snapshot().samples, 0)
})

test('hudChanged detects scalar, inventory, and instrument changes without JSON serialization', () => {
  const base: HudLike = {
    health: 100,
    inventory: { key: 1 },
    instruments: { speed: '42 km/h', heading: '090°' },
    driving: false,
    speed: 0,
    nearby: false,
    score: 2,
    status: 'playing',
    locked: false,
    boost: false,
    message: '',
  }
  assert.equal(hudChanged(undefined, base), true)
  assert.equal(hudChanged(base, { ...base, inventory: { key: 1 }, instruments: { speed: '42 km/h', heading: '090°' } }), false)
  assert.equal(hudChanged(base, { ...base, score: 3 }), true)
  assert.equal(hudChanged(base, { ...base, inventory: { key: 2 } }), true)
  assert.equal(hudChanged(base, { ...base, instruments: { speed: '45 km/h', heading: '090°' } }), true)
})
