import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  activate,
  place,
  project,
  preset,
  resize,
  validLayout,
  panes,
  type Layout,
} from '../apps/client/src/docking.ts'

const rect = { x: 0.62, y: 0.76, w: 0.35, h: 0.24 }
test('resize respects content sizes, preserves the preset and scales with the window', () => {
  const layout = preset('standard'),
    d = project(layout, 1200, 750).dividers[0]!
  const changed = resize(layout, d, 750)
  assert.equal(project(changed, 1200, 750).dividers[0]!.x, 750)
  assert.ok(project(changed, 1700, 750).dividers[0]!.x > 1000)
  assert.ok(
    project(resize(layout, d, 1500), 1200, 750).frames.find((g) => g.active === 'inspector')!.w >=
      241,
  )
  assert.deepEqual(layout, preset('standard'))
})
test('panels split, join, float and return without losing the active tab', () => {
  let l = place(preset('detail'), 'library', { side: 'tab', at: 'tree' })
  assert.equal(project(l, 1250, 740).dividers.length, 2)
  l = activate(l, 'tree')
  assert.equal(project(l, 1250, 740).frames.find((f) => f.tabs.includes('library'))?.active, 'tree')
  l = place(l, 'tree', { side: 'float', rect })
  const f = project(l, 900, 450).frames.at(-1)!
  assert.ok(f.x + f.w <= 900 && f.y + f.h <= 450)
  assert.equal(f.active, 'tree')
  l = place(l, 'tree', { side: 'bottom', at: 'inspector' })
  assert.equal(l.floats.length, 0)
  assert.equal(project(l, 1250, 740).dividers.length, 3)
  assert.ok(validLayout(JSON.parse(JSON.stringify(l))))
})
test('every relocation preserves the complete panel set and a docked workspace', () => {
  let l: Layout = preset('wide')
  for (const id of panes) l = place(l, id, { side: 'float', rect })
  assert.equal(l.floats.length, 3)
  for (const at of [...panes].reverse())
    for (const id of panes)
      for (const side of ['top', 'right', 'left', 'bottom', 'tab'] as const) {
        l = place(l, id, { side, at })
        assert.ok(validLayout(l))
        const { frames } = project(l, 860, 500)
        assert.ok(frames.every((f) => f.w > 0 && f.h > 0))
        assert.deepEqual(frames.flatMap((g) => g.tabs).sort(), [...panes].sort())
      }
})
test('reject corrupt, duplicate and missing panel data', () => {
  const l = place(preset('standard'), 'tree', { side: 'float', rect })
  for (const bad of [
    undefined,
    {},
    { ...l, floats: [] },
    { ...l, floats: [...l.floats, ...l.floats] },
    { ...l, floats: [{ ...l.floats[0], x: NaN }] },
    { ...l, root: { tabs: ['oops'], active: 'oops' } },
  ])
    assert.equal(validLayout(bad), false)
})

test('a deck workspace accepts exactly the deck view and settings', () => {
  const deck = preset('wide', true)
  assert.ok(validLayout(deck, true))
  assert.ok(!validLayout(deck))
  assert.ok(!validLayout(preset('wide'), true))
  const tabs = place(deck, 'view', { side: 'tab', at: 'inspector' })
  assert.ok(validLayout(tabs, true))
  assert.equal(project(tabs, 1200, 700).frames.length, 1)
})
