import test from 'node:test'
import assert from 'node:assert/strict'
import { harmonics, orbitalVelocity, waveHeight, waters } from '../packages/runtime/src/ocean.ts'
test('surface particle velocity follows the displaced water and decays underwater', () => {
  const bands = harmonics(waters.ocean)
  for (const bed of [0.6, 10]) {
    const at = (t: number) => waveHeight(bands, 2, 12, t, bed)
    const flow = orbitalVelocity(bands, 2, 12, 4, bed, 0)
    assert.ok(Math.abs(flow.vy - (at(4.0001) - at(3.9999)) / 0.0002) < 1e-6)
    const deep = orbitalVelocity(bands, 2, 12, 4, bed, 80)
    assert.ok(Math.hypot(deep.vx, deep.vy, deep.vz) < 0.001)
  }
})
