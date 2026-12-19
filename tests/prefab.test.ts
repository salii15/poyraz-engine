import { test } from 'node:test'
import assert from 'node:assert/strict'
import { make, preset } from '../packages/runtime/src/presets.ts'
import {
  bodySettings,
  bundle,
  buildGame,
  openAsset,
  openGame,
  openProject,
  saveAsset,
  saveProject,
  validateSource,
  type Source,
} from '../packages/runtime/src/format.ts'
import {
  createClass,
  instantiate,
  detach,
  differences,
  revise,
  restore,
  upgrade,
  type ClassItem,
} from '../packages/runtime/src/prefab.ts'
import { template } from '../packages/runtime/src/graph.ts'

function fixture() {
  const crate = make('crate')
  const item: ClassItem = {
    id: 'local',
    favorite: true,
    name: 'BP_Crate',
    parent: null,
    payload: createClass(
      { ...crate, graph: template('gift', 2), body: bodySettings(crate) },
      'BP_Crate',
      'crate-class',
    ),
  }
  const level = preset()
  const a = { ...instantiate(item, 'a'), x: 3, yaw: 45 },
    b = { ...instantiate(item, 'b'), color: '#ffffee' }
  level.entities.push(a, b)
  const doc: Source = { version: 1, level, content: { folders: [], items: [item] }, selected: a.id }
  return { doc, item, a, b }
}
test('class defaults migrate every instance, preserve local edits and support reset or detach', () => {
  const { doc, item, a, b } = fixture()
  const next = revise(item, {
    ...a,
    color: '#12abab',
    scale: 2,
    graph: template('gift', 7),
    body: undefined,
  })
  const pack = bundle(next, doc.level)
  const updated = upgrade(doc, pack)
  const [first, second] = updated.level.entities.slice(-2)
  assert.equal(first!.x, 3)
  assert.equal(first!.yaw, 45)
  assert.equal(first!.color, '#12abab')
  assert.equal(second!.color, b.color)
  assert.equal(second!.scale, 2)
  assert.equal(first!.body, undefined)
  assert.deepEqual(second!.graph, next.payload.entity.graph)
  assert.deepEqual(differences(second!, next.payload.entity), ['color'])
  assert.deepEqual(differences(restore(second!, next.payload.entity), next.payload.entity), [])
  assert.equal(upgrade(updated, pack), updated)
  assert.equal(upgrade(updated, bundle(item, doc.level)), updated)
  assert.equal(doc.level.entities.at(-2), a)
  const independent = detach(b)
  const other = {
    ...doc,
    level: { ...doc.level, entities: [...doc.level.entities.slice(0, -1), independent] },
  }
  assert.equal(upgrade(other, pack).level.entities.at(-1), independent)
})
test('class and project archives keep links, game export needs no editor catalogue', async () => {
  const { doc, item } = fixture()
  const opened = await openProject(new Blob([await saveProject(doc)]))
  assert.equal(opened.level.entities.at(-1)?.prefab, 'crate-class')
  const asset = await openAsset(new Blob([await saveAsset(bundle(item, doc.level))]))
  assert.deepEqual(asset.payload, item.payload)
  const playable = await openGame(new Blob([await buildGame(opened.level)]))
  assert.equal(playable.entities.at(-1)?.prefab, undefined)
  assert.deepEqual(playable.entities.at(-1)?.graph, item.payload.entity.graph)
})
test('reject orphan, nested, mismatched and duplicate class definitions', () => {
  const { doc, item, a } = fixture()
  assert.throws(() => validateSource({ ...doc, content: undefined }))
  assert.throws(() =>
    validateSource({ ...doc, content: { folders: [], items: [item, { ...item, id: 'other' }] } }),
  )
  assert.throws(() => bundle({ ...item, payload: { ...item.payload, entity: a } }, doc.level))
  assert.throws(() => revise(item, make('pine')))
  assert.throws(() => createClass(make('hero'), 'Hero'))
})

test('updating a class migrates textures, keeping those used by local material overrides', () => {
  const { doc, item, a, b } = fixture()
  const image = {
    name: 'red.png',
    id: 'a'.repeat(64),
    data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=',
  }
  const mat = {
    metalness: 0.5,
    roughness: 0.8,
    opacity: 1,
    emission: '#ffffff',
    intensity: 0,
    solid: false,
    wire: false,
    maps: { albedo: image.id },
  }
  const painted = revise(item, { ...a, material: mat })
  const next = upgrade(doc, bundle(painted, { ...doc.level, textures: [image] }))
  assert.equal(next.level.textures?.length, 1)
  assert.equal(next.level.entities.at(-1)?.material?.maps?.albedo, image.id)
  const clear = bundle(revise(painted, a), next.level)
  const reset = upgrade(next, clear)
  assert.equal(reset.level.textures?.length, 0)
  const changed = {
    ...next,
    level: {
      ...next.level,
      entities: next.level.entities.map((e) =>
        e.id === b.id ? { ...e, material: { ...mat, roughness: 0.1 } } : e,
      ),
    },
  }
  const updated = upgrade(changed, clear)
  assert.equal(updated.level.entities.at(-1)?.material?.roughness, 0.1)
  assert.equal(updated.level.textures?.length, 1)
  assert.equal(updated.level.entities.at(-2)?.material, undefined)
  validateSource(updated)
})
