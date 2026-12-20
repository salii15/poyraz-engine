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
import {
  generate,
  recipe,
  applyRelief,
  talus,
  hydraulic,
  forms,
} from '../packages/runtime/src/erosion.ts'
import { landSchema, lattice } from '../packages/runtime/src/land.ts'
import { dab, defaultBrush } from '../packages/runtime/src/brush.ts'
import { heightSchema } from '../packages/runtime/src/height.ts'
test('both erosion passes conserve material and smooth a steep ridge', () => {
  const f = Float32Array.from(
    { length: 4096 },
    (_, i) => Math.abs((i % 64) - 32) + Math.cos(i * 0.13),
  )
  const mass = () => f.reduce((a, b) => a + b, 0),
    start = mass(),
    original = f.slice()
  hydraulic(f, 64, 1, 80, 76)
  assert.ok(Math.abs(mass() - start) < 0.01)
  assert.notDeepEqual(original, f)
  const peak = Math.max(...f)
  talus(f, 64, 1, 28, 8)
  assert.ok(Math.abs(mass() - start) < 0.01)
  assert.ok(Math.max(...f) < peak)
})
test('reproducible generated and eroded surfaces round trip as 16-bit heights', () => {
  const l = landSchema.parse({ size: 256 })
  const config = { ...recipe, resolution: 257 as const }
  const a = generate(l, config)
  assert.equal(generate(l, config).map.data === a.map.data, true)
  assert.notEqual(generate(l, { ...config, seed: 212 }).map.data === a.map.data, true)
  for (const form of Object.keys(forms) as (keyof typeof forms)[]) {
    const { field, map } = generate(l, { ...config, form })
    assert.ok(heightSchema.safeParse(map).success)
    const m = applyRelief(l, map, false)
    assert.ok(Math.abs(lattice(m, 0, 0) - field[128 * 257 + 128]!) < 0.002)
  }
})
test('erosion of existing heights keeps paint, scatter and the undo snapshot', () => {
  const base = landSchema.parse({ size: 256, relief: 0 })
  const hill = dab(base, defaultBrush, { x: 0, z: 0 }, 0)
  const l = dab(hill, { ...defaultBrush, mode: 'paint' }, { x: 0, z: 0 }, 0)
  const { map } = generate(l, { ...recipe, form: 'current', resolution: 257, rain: 0, thermal: 0 })
  const m = applyRelief(l, map, true)
  assert.ok(l.tiles['0,0']!.heights)
  assert.equal(m.tiles['0,0']!.heights, undefined)
  assert.deepEqual(m.tiles['0,0']!.paint, l.tiles['0,0']!.paint)
  assert.ok(Math.abs(lattice(m, 0, 0) - lattice(l, 0, 0)) < 0.001)
})
import { readFile } from 'node:fs/promises'
import { trail } from '../packages/runtime/src/land.ts'
test('ridge kit starts injured, requires a crystal to heal, then still wins', async () => {
  const game = await openGame(
    new Blob([new Uint8Array(await readFile('examples/North-Ridge.poygame'))]),
  )
  const id = game.widgets!.find((w) => w.kind === 'button')!.id
  const r = new Round(game)
  r.step(1 / 60, 0, 0)
  assert.equal(r.health, 75)
  r.press(id)
  assert.equal(r.health, 75)
  assert.ok(r.message.includes('kristal'))
  let used = false
  for (let i = 0; i < 850; i++) {
    r.step(1 / 60, (trail(r.z - 1) - r.x) * 0.85, -1)
    if (!used && r.inventory.gem > 0) {
      r.press(id)
      used = true
    }
  }
  assert.equal(r.health, 100)
  assert.equal(r.status, 'won', 'z ' + r.z + ' score ' + r.score)
  assert.equal(r.inventory.gem, 2)
})
