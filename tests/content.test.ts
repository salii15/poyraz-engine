import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addDependencies,
  bundle,
  openAsset,
  saveAsset,
  openGame,
  buildGame,
  saveProject,
  openProject,
  pruneTextures,
  validateSource,
  type ContentItem,
  type Source,
} from '../packages/runtime/src/format.ts'
import { make, preset } from '../packages/runtime/src/presets.ts'

function sample() {
  const level = preset()
  const model = {
    id: 'a'.repeat(64),
    type: 'obj' as const,
    data: btoa('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'),
  }
  const image = {
    id: 'b'.repeat(64),
    name: 'one.png',
    data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=',
  }
  level.models = [model]
  level.textures = [image]
  const entity = {
    ...make('model'),
    model: model.id,
    material: {
      metalness: 0.5,
      roughness: 0.4,
      opacity: 1,
      emission: '#ffffff',
      intensity: 0,
      solid: false,
      wire: false,
      maps: { albedo: image.id, normal: image.id },
    },
  }
  const item: ContentItem = {
    id: 'entry',
    parent: 'ships',
    name: 'Ship',
    favorite: true,
    payload: { type: 'object', entity },
  }
  const doc: Source = {
    version: 1,
    level,
    selected: level.entities[0]!.id,
    content: { folders: [{ id: 'ships', name: 'Ships', parent: null }], items: [item] },
  }
  return { item, doc }
}
test('editor catalogue survives project packaging but unused resources stay out of games', async () => {
  const { doc } = sample()
  const saved = await openProject(new Blob([await saveProject(doc)]))
  assert.deepEqual(saved.content, doc.content)
  assert.equal(pruneTextures(saved.level, saved.content).textures?.length, 1)
  const game = await openGame(new Blob([await buildGame(saved.level)]))
  assert.equal(game.textures?.length, 0)
  assert.equal(game.models?.length, 0)
})
test('portable asset brings its dependencies once and rejects mismatches', async () => {
  const { item, doc } = sample()
  const copy = await openAsset(new Blob([await saveAsset(bundle(item, doc.level))]))
  assert.equal(copy.textures.length, 1)
  const other = addDependencies(addDependencies(preset(), copy), copy)
  assert.equal(other.models?.length, 1)
  assert.equal(other.textures?.length, 1)
  assert.throws(() => saveAsset({ ...copy, textures: [] }))
  assert.throws(() => addDependencies(other, { ...copy, model: { ...copy.model!, data: 'AAAA' } }))
})
test('reject cyclic or missing folders, missing dependencies and duplicate IDs', () => {
  const { doc, item } = sample()
  assert.throws(() => validateSource({ ...doc, level: preset() }))
  assert.throws(() => validateSource({ ...doc, content: { folders: [], items: [item] } }))
  assert.throws(() => validateSource({ ...doc, content: { ...doc.content, items: [item, item] } }))
  doc.content!.folders[0]!.parent = 'ships'
  assert.throws(() => validateSource(doc))
})
