import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Sortie, deckMotion } from '../packages/runtime/src/carrier/flight.ts'
test('launch transfers ship speed, gear clears deck, circuit returns and manual input disengages', () => {
  const s = new Sortie()
  s.step(0.01)
  assert.equal(s.speed, 0)
  s.launch()
  for (let i = 0; i < 180; i++) s.step(1 / 60)
  assert.equal(s.phase, 'flight')
  assert.ok(s.z < -65 && s.z > -105 && s.y > 19)
  s.circuit = true
  let left = false,
    right = false
  for (let i = 0; i < 60 * 115; i++) {
    s.step(1 / 60)
    if (i > 3000) {
      left ||= s.x < -480
      right ||= s.x > 480
    }
  }
  assert.ok(left && right)
  assert.ok(s.y > 150 && s.y < 180)
  s.step(0.016, -1)
  assert.equal(s.circuit, false)
  for (let i = 0; i < 600; i++) s.step(1 / 60, 0, -1)
  assert.equal(s.phase, 'lost')
  assert.notDeepEqual(deckMotion(0), deckMotion(4))
})
