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
