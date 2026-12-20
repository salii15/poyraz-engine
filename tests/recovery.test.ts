import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Sortie } from '../packages/runtime/src/carrier/flight.ts'
import { cableCrossing, follow, inbound } from '../packages/runtime/src/carrier/recovery.ts'
test('tangent paths align on final from different headings without teleporting', () => {
  for (const heading of [-3, -1, 0, 1, 2.5]) {
    const p = { x: 820, z: -200, heading }
    const path = inbound(p, 480)
    follow(p, path.legs, path.length + 1)
    assert.ok(Math.hypot(p.x + 7, p.z - 780) < 0.001)
    assert.ok(Math.abs(p.heading) < 1e-5)
  }
})
function run(s: Sortie, seconds: number, fps = 90) {
  for (let i = 0; i < seconds * fps; i++) s.step(1 / fps)
}
test('return, deployment, touchdown and cable arrest even in storm conditions', () => {
  for (const fps of [30, 60, 90]) {
    const s = new Sortie()
    s.waveGain = 2.2
    s.launch()
    run(s, 10, fps)
    s.returnToShip()
    run(s, 150, fps)
    assert.equal(s.phase, 'parked', s.notice)
    assert.ok(s.z > -30 && s.z < 45 && s.wire > 0 && s.speed === 0)
  }
})
test('training entry, missed hook, gear up and excessive sink', () => {
  const s = new Sortie()
  s.finalApproach()
  run(s, 14)
  assert.equal(s.phase, 'parked')
  s.finalApproach(false)
  s.hook = false
  run(s, 13)
  assert.equal(s.notice, 'Go-around')
  assert.equal(s.phase, 'flight')
  s.finalApproach(false)
  s.gear = false
  s.z = 100
  s.y = s.surface + 0.01
  s.step(0.01)
  assert.equal(s.phase, 'lost')
  const hard = new Sortie()
  hard.finalApproach(false)
  hard.z = 116
  hard.y = hard.surface + 0.01
  hard.climb = -0.3
  hard.step(0.01)
  assert.equal(hard.notice, 'Hard landing')
  assert.equal(cableCrossing(99, 95, -7), 1)
  assert.equal(cableCrossing(99, 95, 6), 0)
})
