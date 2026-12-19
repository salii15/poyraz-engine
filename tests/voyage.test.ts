import test from 'node:test'
import assert from 'node:assert/strict'
import { dashboard, symbolNames, widget } from '../packages/runtime/src/widgets.ts'
import { highlands } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame, openProject, saveProject } from '../packages/runtime/src/format.ts'
import { arrange } from '../packages/runtime/src/layout.ts'
test('HUD instruments, icons and generated course survive a game export', async () => {
  const l = highlands()
  l.widgets = [...dashboard('deniz'), { ...widget('button'), symbol: 'kit' }]
  assert.equal(Object.keys(symbolNames).length, 40)
  const options = {
    pattern: 'route',
    kind: 'crate',
    x: 20,
    z: 50,
    angle: 90,
    count: 6,
    spacing: 3,
    snap: true,
    sea: false,
  } as const
  const batch = arrange(l, options)
  assert.equal(batch.error, '')
  assert.equal(batch.list.at(-1)?.kind, 'gate')
  assert.ok(arrange(l, { ...options, x: -1024 }).error)
  l.entities.push(...batch.list)
  const source = await openProject(
    new Blob([await saveProject({ version: 1, level: l, selected: l.entities[0]!.id })]),
  )
  assert.deepEqual(
    source.level.widgets?.map((w) => w.symbol),
    l.widgets?.map((w) => w.symbol),
  )
  const p = await openGame(new Blob([await buildGame(l)]))
  assert.equal(p.widgets![2]?.meter, 'depth')
  assert.equal(p.widgets!.at(-1)?.symbol, 'kit')
  assert.equal(p.entities.length, l.entities.length)
})

import { Round } from '../packages/runtime/src/simulation.ts'
import { training } from '../packages/runtime/src/presets.ts'
import { harmonics, waveHeight, waters } from '../packages/runtime/src/ocean.ts'
test('wave spectrum loses amplitude on shoals and ship follows a held course under power', async () => {
  const spectrum = harmonics(waters.shelf)
  assert.ok(
    Math.abs(waveHeight(spectrum, 2, 1, 4, 0.4)) < Math.abs(waveHeight(spectrum, 2, 1, 4, 10)),
  )
  const l = await openGame(new Blob([await buildGame(training('ship'))]))
  const round = new Round(l),
    rig = round.physics.rig!
  rig.courseLock = true
  for (let i = 0; i < 2200 && round.status === 'playing'; i++) {
    round.step(1 / 60, 0, i < 240 ? -1 : 0)
    assert.ok(Math.abs(rig.body.position.y - l.land!.sea!.height) < 2.6)
  }
  assert.equal(round.status, 'won')
  assert.equal(round.score, 3)
  rig.step(1 / 120, 0.25, 0, 9.81)
  assert.equal(rig.courseLock, false)
})

import { climateDefault, conditions, strike } from '../packages/runtime/src/climate.ts'
test('thunder follows lightning, automatic weather reaches a storm then clears', () => {
  const s = strike(0),
    start = -s.age
  assert.ok(strike(start + 0.01).flash > 0.8)
  assert.equal(strike(start + 0.01).rumble, 0)
  assert.ok(strike(start + s.delay + 0.001).rumble > 0.99)
  assert.equal(conditions(climateDefault, 360).storm, 1)
  assert.equal(conditions(climateDefault, 480).storm, 0)
})

import { mixes, soundState, type Listening } from '../packages/runtime/src/sound.ts'
test('ambient transitions, independent buses and cabin filter persist in exported scenes', async () => {
  const l = training('ship')
  l.audio = { ...mixes.wild, wind: 0 }
  l.climate = { ...climateDefault, mode: 'storm' }
  const p = await openGame(new Blob([await buildGame(l)]))
  const input: Listening = {
    climate: p.climate,
    sea: 1,
    depth: 1,
    power: 0.8,
    rpm: 0,
    motor: 'ship',
    speed: 20,
    score: 0,
    health: 100,
    inside: false,
  }
  const open = soundState(input, p.audio!, 1)
  assert.equal(open.name, 'Fırtına')
  assert.ok(open.wind === 0 && open.surf > 0 && open.rain > 0 && open.engine > 0)
  assert.ok(soundState({ ...input, inside: true }, p.audio!, 1).cutoff < open.cutoff)
  assert.equal(
    soundState({ ...input, climate: { ...climateDefault, mode: 'snow' } }, p.audio!, 1).rain,
    0,
  )
})
