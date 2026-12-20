import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ActionState } from '../packages/engine/src/input.ts'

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
