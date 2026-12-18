import { mkdir, writeFile } from 'node:fs/promises'
import { preset } from '../packages/runtime/src/presets.ts'
import { buildGame, saveProject, openProject, openGame } from '../packages/runtime/src/format.ts'
import assert from 'node:assert/strict'

await mkdir('examples', { recursive: true })
for (const [theme, name] of [
  ['forest', 'Kristal-Vadisi'],
  ['snow', 'Karli-Zirveler'],
  ['desert', 'Kanyon-Kosusu'],
]) {
  const level = preset(theme)
  const source = { level, selected: level.entities[0].id, version: 1 }
  const game = await buildGame(level)
  const project = await saveProject(source)
  assert.deepEqual(await openGame(new Blob([game])), level)
  assert.deepEqual(await openProject(new Blob([project])), source)
  await writeFile('examples/' + name + '.poyproj', project)
  await writeFile('examples/' + name + '.poygame', game)
}
