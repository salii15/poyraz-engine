import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { buildGame, openGame, openProject } from '../packages/runtime/src/format.ts'

const directory = new URL('../examples/', import.meta.url)
const files = readdirSync(directory)
  .filter((name) => !name.startsWith('.'))
  .sort()
const stems = (suffix: string) =>
  files.filter((name) => name.endsWith(suffix)).map((name) => name.slice(0, -suffix.length))
const projects = stems('.poyproj')

test('every example has both a Studio project and an Arcade package', () => {
  assert.ok(projects.length > 0)
  assert.deepEqual(stems('.poygame'), projects)
})

async function sample(name: string) {
  return new Blob([new Uint8Array(await readFile(new URL(name, directory)))])
}

for (const name of projects) {
  test('example export matches the playable level for ' + name, async () => {
    const source = await openProject(await sample(name + '.poyproj'))
    const shipped = await openGame(await sample(name + '.poygame'))
    // Compare decoded levels so changes to the container alone do not break examples.
    const rebuilt = await openGame(new Blob([await buildGame(source.level)]))
    assert.deepEqual(rebuilt, shipped)
  })
}
