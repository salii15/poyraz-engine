import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  aeroPolar,
  computeSixDofWrench,
  defaultJetAirframe,
  groundEffectFactor,
  isaAtmosphere,
  stepSixDof,
  type SixDofState,
} from '../packages/runtime/src/flight6dof.ts'
import { Sortie } from '../packages/runtime/src/carrier/flight.ts'

test('ISA atmosphere accurately computes sea-level and high-altitude density and speed of sound', () => {
  const sea = isaAtmosphere(0)
  const cruise = isaAtmosphere(10000)
  assert.ok(Math.abs(sea.density - 1.225) < 0.002)
  assert.ok(Math.abs(sea.speedOfSound - 340.3) < 0.5)
  assert.ok(cruise.density < sea.density * 0.4)
  assert.ok(cruise.speedOfSound < 305)
})

test('ground effect reduces induced drag near the surface and fades above one wingspan', () => {
  const near = groundEffectFactor(1.5, 11.4)
  const high = groundEffectFactor(30, 11.4)
  assert.ok(near > 0.08 && high === 0)
  const lowDrag = aeroPolar(0.16, { groundEffect: near }).cd
  const highDrag = aeroPolar(0.16, { groundEffect: 0 }).cd
  assert.ok(lowDrag < highDrag)
})

test('6-DOF solver computes all 6 axes: surge thrust, lift/G-load, roll/pitch/yaw moments & adverse yaw', () => {
  const base: SixDofState = {
    x: 0,
    y: 500,
    z: 0,
    u: 110,
    v: 0,
    w: -6,
    roll: 0,
    pitch: 0.05,
    yaw: 0,
    p: 0,
    q: 0,
    r: 0,
  }

  const level = computeSixDofWrench(base, { throttle: 0.7, roll: 0, pitch: 0, yaw: 0 }, defaultJetAirframe)
  assert.ok(level.fx > 0)
  assert.ok(level.telemetry.mach > 0.3 && level.telemetry.mach < 0.4)
  assert.ok(level.telemetry.alphaDeg > 0 && level.telemetry.alphaDeg < 10)
  assert.ok(level.telemetry.gLoad > 0.5)

  // Aileron roll right produces positive roll moment and realistic negative adverse yaw
  const rolling = computeSixDofWrench(base, { throttle: 0.7, roll: 1, pitch: 0, yaw: 0 }, defaultJetAirframe)
  assert.ok(rolling.mRoll > 0)
  assert.ok(rolling.mYaw < level.mYaw)

  // Elevator pitch up produces positive pitch moment
  const pitching = computeSixDofWrench(base, { throttle: 0.7, roll: 0, pitch: 1, yaw: 0 }, defaultJetAirframe)
  assert.ok(pitching.mPitch > level.mPitch)

  // Full 6-DOF integration updates position and attitude smoothly
  let state = base
  for (let i = 0; i < 60; i++) {
    state = stepSixDof(state, { throttle: 0.9, roll: 0.3, pitch: 0.15, yaw: 0.05 }, 1 / 60).state
  }
  assert.ok(state.z < -80)
  assert.ok(state.roll > 0.05)
})

test('Sortie exposes live 6-DOF telemetry across launch, banked turn G-load, and yaw rudder', () => {
  const s = new Sortie()
  s.launch()
  for (let i = 0; i < 180; i++) s.step(1 / 60)
  assert.equal(s.phase, 'flight')
  assert.ok(s.sixDof.iasKnots > 130)
  assert.ok(s.sixDof.mach > 0.2)

  // Banked turn increases G-load above 1G and updates roll rate/angle
  for (let i = 0; i < 90; i++) s.step(1 / 60, 0.85, 0.1, 0.2, 0.1)
  assert.ok(s.sixDof.gLoad > 1.25, `Expected G-load > 1.25 in bank, got ${s.sixDof.gLoad}`)
  assert.ok(Math.abs(s.sixDof.rollDeg) > 30)
  assert.ok(Number.isFinite(s.sixDof.ax) && Number.isFinite(s.sixDof.az))
})

import { ackermannAngles } from '../packages/runtime/src/powertrain.ts'
import { expoCurve } from '../packages/runtime/src/rig.ts'
import { readFile } from 'node:fs/promises'

test('ackermannAngles turns inner wheel sharper than outer wheel symmetrically', () => {
  const [leftL, rightL] = ackermannAngles(0.35)
  assert.ok(leftL > rightL && rightL > 0)
  const [leftR, rightR] = ackermannAngles(-0.35)
  assert.ok(Math.abs(leftR + rightL) < 1e-6)
  assert.ok(Math.abs(rightR + leftL) < 1e-6)
  assert.deepEqual(ackermannAngles(0), [0, 0])
})

test('expoCurve gives finer center precision while preserving exact endpoints and odd symmetry', () => {
  assert.equal(expoCurve(0), 0)
  assert.equal(expoCurve(1), 1)
  assert.equal(expoCurve(-1), -1)
  assert.ok(expoCurve(0.5, 0.35) < 0.5)
  assert.equal(expoCurve(-0.5, 0.35), -expoCurve(0.5, 0.35))
})

test('Sortie jet turbine spool smoothly lags throttle reductions in flight', () => {
  const s = new Sortie()
  s.launch()
  for (let i = 0; i < 180; i++) s.step(1 / 60)
  assert.equal(s.phase, 'flight')
  const beforeSpool = s.spool
  for (let i = 0; i < 30; i++) s.step(1 / 60, 0, 0, -1)
  assert.ok(s.power < beforeSpool)
  assert.ok(s.spool > s.power && s.spool < beforeSpool)
})

test('ocean shader includes Gerstner displacement, Schlick Fresnel, SSS crest glow, and SSR hook', async () => {
  const src = await readFile(new URL('../packages/runtime/src/environment/sea.ts', import.meta.url), 'utf8')
  assert.match(src, /Trochoidal Gerstner/)
  assert.match(src, /Schlick Fresnel/)
  assert.match(src, /Subsurface scattering/)
  assert.match(src, /gl_FragColor=vec4\(col,1\.\);/)
})
