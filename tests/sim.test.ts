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
