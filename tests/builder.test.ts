import { test } from 'node:test'
import assert from 'node:assert/strict'
import { widget, widgetsSchema, clickGraph, widgetKit } from '../packages/runtime/src/widgets.ts'
import { Round } from '../packages/runtime/src/simulation.ts'
import { preset } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame, saveProject, openProject } from '../packages/runtime/src/format.ts'

test('interface and click graphs round trip and drive a fresh simulation', async () => {
  const p = preset(),
    button = widget('button')
  const hit = clickGraph('heal')
  hit.nodes[1]!.op = 'damage'
  button.graph = hit
  const bag = widget('inventory'),
    give = widget('button')
  give.graph = clickGraph('reward')
  give.graph.nodes[1]!.item = 'potion'
  p.widgets = [button, give, bag, widget('health')]
  const project = await openProject(
    new Blob([await saveProject({ version: 1, selected: p.entities[0]!.id, level: p })]),
  )
  const game = await openGame(new Blob([await buildGame(project.level)]))
  assert.deepEqual(game.widgets, project.level.widgets)
  const r = new Round(game)
  r.press(button.id)
  assert.equal(r.health, 75)
  r.press(give.id)
  assert.equal(r.inventory.potion, 1)
  r.press(bag.id, 'potion')
  assert.equal(r.inventory.potion, 0)
  assert.equal(r.health, 100)
  r.press(button.id)
  r.press(bag.id, 'potion')
  assert.equal(r.health, 75)
  for (let i = 0; i < 3; i++) r.press(button.id)
  assert.equal(r.status, 'lost')
  assert.equal(new Round(game).health, 100)
})
test('UI rejects invalid geometry, duplicate ids and non-click events', () => {
  const w = widget('button')
  assert.ok(widgetsSchema.safeParse(widgetKit('glass')).success)
  for (const ws of [[w, w], [{ ...w, x: 101 }], [{ ...w, w: 1 }]])
    assert.ok(!widgetsSchema.safeParse(ws).success)
  w.graph!.nodes[0]!.op = 'timer'
  assert.ok(!widgetsSchema.safeParse([w]).success)
})
