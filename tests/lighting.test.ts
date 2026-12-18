import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lightingKey } from '../packages/runtime/src/lighting.ts'
import { preset } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame, openProject, validateSource } from '../packages/runtime/src/format.ts'

test('lighting invalidation ignores player motion and tracks static caster changes', async () => {
  const level = preset(),
    base = lightingKey(level)
  level.entities[0]!.x++
  assert.equal(lightingKey(level), base)
  const tree = level.entities.find((e) => e.kind === 'pine')!
  tree.z += 0.25
  assert.notEqual(lightingKey(level), base)
  const data =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  level.bake = { count: 1, resolution: 256, data, enabled: true, strength: 1, key: base }
  const stale = await openGame(new Blob([await buildGame(level)]))
  assert.equal(stale.bake, undefined)
  level.bake.key = lightingKey(level)
  const valid = await openGame(new Blob([await buildGame(level)]))
  assert.equal(valid.bake?.data, data)
  tree.material = {
    metalness: 1,
    roughness: 0.5,
    emission: '#000000',
    intensity: 0,
    opacity: 1,
    solid: true,
    wire: false,
    maps: { normal: 'a'.repeat(64) },
  }
  assert.throws(() => validateSource({ level, version: 1, selected: tree.id }))
})
test('PBR sample shares texture data and ships with an up-to-date ground map', async () => {
  const file = async (extension: string) =>
    new Blob([new Uint8Array(await readFile('examples/Celik-Vadisi.' + extension))])
  const project = await openProject(await file('poyproj'))
  const level = await openGame(await file('poygame'))
  assert.deepEqual(project.level, level)
  assert.equal(level.bake?.key, lightingKey(level))
  const crates = level.entities.filter((e) => e.kind === 'crate')
  assert.equal(crates.length, 2)
  assert.deepEqual(crates[0]?.material?.maps, crates[1]?.material?.maps)
  assert.equal(level.textures?.length, 3)
  crates.forEach((e) => {
    e.visible = false
  })
  const stripped = await openGame(new Blob([await buildGame(level)]))
  assert.equal(stripped.textures?.length, 0)
  assert.equal(stripped.bake, undefined)
})
