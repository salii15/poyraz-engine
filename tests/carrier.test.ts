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

test('turns are symmetric and the circuit can recover a straight outbound leg', () => {
  const left = new Sortie()
  const right = new Sortie()
  for (const s of [left, right]) {
    s.launch()
    for (let i = 0; i < 90 * 10; i++) s.step(1 / 90)
  }
  const initial = left.z
  for (let i = 0; i < 90 * 4; i++) {
    left.step(1 / 90, -1, 0, -0.5)
    right.step(1 / 90, 1, 0, -0.5)
  }
  assert.ok(left.x < -10 && right.x > 10)
  assert.ok(Math.abs(left.heading + right.heading) < 0.0001)
  assert.ok(left.z < initial)
  right.circuit = true
  for (let i = 0; i < 90 * 110; i++) right.step(1 / 90)
  assert.equal(right.phase, 'flight')
  assert.ok(Math.abs(Math.hypot(right.x, right.z) - 730) < 160)
})

test('sea state scales carrier motion without phase discontinuity', () => {
  const calm = deckMotion(12, 1)
  const storm = deckMotion(12, 2)
  assert.equal(storm.roll, calm.roll * 2)
  assert.equal(storm.pitch, calm.pitch * 2)
  assert.equal(storm.heave, calm.heave * 2)
})
