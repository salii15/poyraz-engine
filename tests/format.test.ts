import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  saveProject,
  openProject,
  openGame,
  buildGame,
  validateSource,
} from '../packages/runtime/src/format.ts'
import { preset } from '../packages/runtime/src/presets.ts'
test('project keeps editor state, player strips hidden scenery and rejects source', async () => {
  const level = preset()
  level.entities.at(-1)!.visible = false
  const src = { level, version: 1 as const, selected: 'obj-1' }
  const file = new Blob([await saveProject(src)])
  assert.deepEqual(await openProject(file), src)
  await assert.rejects(openGame(file))
  const data = new Blob([await buildGame(level)])
  await assert.rejects(openProject(data))
  assert.equal((await openGame(data)).entities.length, level.entities.length - 1)
})
test('reject corrupted or excessive input and non-data rules', async () => {
  const level = preset()
  const bytes = await buildGame(level)
  bytes[50] = 0
  await assert.rejects(openGame(new Blob([bytes])))
  await assert.rejects(openProject(new Blob([new Uint8Array(524289)])))
  assert.throws(() =>
    validateSource({ version: 1, selected: '', level: { ...level, script: 'invalid' } }),
  )
  assert.throws(() => buildGame({ ...level, goal: 999 }))
  assert.throws(() => buildGame(preset('forest', true)))
})
test('all three game presets compile and reload', async () => {
  for (const t of ['forest', 'desert', 'snow'] as const) {
    const level = preset(t)
    assert.deepEqual(await openGame(new Blob([await buildGame(level)])), level)
  }
})
