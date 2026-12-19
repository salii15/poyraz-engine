import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildGame, saveProject, openGame, openProject } from '../packages/runtime/src/format.ts'
import { carrierLevel } from '../packages/runtime/src/presets.ts'
import { carrierBudget, standard, carrierPresets } from '../packages/runtime/src/carrier/config.ts'
test('carrier settings persist across both containers and respect mobile limits', async () => {
  for (const config of Object.values(carrierPresets)) {
    const level = carrierLevel(config)
    const source = await openProject(
      new Blob([await saveProject({ version: 1, level, selected: 'obj-0' })]),
    )
    const file = await buildGame(source.level)
    assert.equal(JSON.parse(new TextDecoder().decode(file.slice(36))).runtime, 11)
    assert.deepEqual((await openGame(new Blob([file]))).carrier, config)
  }
  assert.deepEqual(carrierBudget(standard, true), { low: true, crew: 4, parked: 8, pixels: 680000 })
  assert.throws(() => buildGame(carrierLevel({ ...standard, crew: 50 })))
})
