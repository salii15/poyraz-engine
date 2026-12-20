import {
  addDependencies,
  pruneTextures,
  validLinks,
  type AssetBundle,
  type Content,
  type ContentItem,
  type Entity,
  type Payload,
  type Source,
} from './format.ts'

type ObjectData = Extract<Payload, { type: 'object' }>
export type ClassData = ObjectData & { prefab: NonNullable<ObjectData['prefab']> }
export type ClassItem = ContentItem & { payload: ClassData }
export function isClass(item: ContentItem): item is ClassItem {
  return item.payload.type === 'object' && !!item.payload.prefab
}
export function findClass(content: Content | undefined, id?: string) {
  return id
    ? content?.items.find(
        (item): item is ClassItem => isClass(item) && item.payload.prefab.id === id,
      )
    : undefined
}

// Position, label and visibility always belong to the level. Everything else is
// inherited until the instance diverges from the previous class default.
export const componentNames = {
  scale: 'Scale',
  color: 'Color',
  material: 'Material',
  body: 'Physics',
  motion: 'Animation',
  graph: 'Blueprint',
  rule: 'Rule',
  points: 'Points',
  spin: 'Spin',
  lod: 'LOD',
  shadow: 'Shadow',
} as const
export type Component = keyof typeof componentNames
const components = Object.keys(componentNames) as Component[]
function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const x = a as Record<string, unknown>,
    y = b as Record<string, unknown>
  return [...Object.keys(x), ...Object.keys(y).filter((k) => !(k in x))].every((k) =>
    equal(x[k], y[k]),
  )
}
export function differences(instance: Entity, master: Entity) {
  return components.filter((key) => !equal(instance[key], master[key]))
}
export function detach(e: Entity) {
  const copy = { ...e }
  delete copy.prefab
  return copy
}
export function createClass(e: Entity, name: string, id: string = crypto.randomUUID()): ClassData {
  if (e.kind === 'hero') throw Error('Player cannot be converted into a class.')
  return {
    type: 'object',
    prefab: { id, revision: 1 },
    entity: { ...detach(e), id, name, visible: true, x: 0, y: 0, z: 0, yaw: 0 },
  }
}
export function instantiate(item: ClassItem, id: string = crypto.randomUUID()): Entity {
  return { ...item.payload.entity, id, name: item.name, prefab: item.payload.prefab.id }
}
export function restore(e: Entity, defaults: Entity, fields: Component[] = components) {
  const copy = { ...e }
  for (const key of fields) {
    if (defaults[key] === undefined) delete copy[key]
    else Object.assign(copy, { [key]: defaults[key] })
  }
  return copy
}
export function revise(item: ClassItem, changes: Entity): ClassItem {
  const old = item.payload
  if (changes.kind !== old.entity.kind || changes.model !== old.entity.model)
    throw Error('Cannot change the model type of a class.')
  return {
    ...item,
    payload: {
      ...old,
      entity: restore(old.entity, changes),
      prefab: { ...old.prefab, revision: old.prefab.revision + 1 },
    },
  }
}
// The project embeds a last-known-good snapshot. Replace it and migrate instances
// together so missing dependencies or a full project cannot cause partial updates.
export function upgrade(doc: Source, asset: AssetBundle): Source {
  const data = asset.payload
  if (data.type !== 'object' || !data.prefab) throw Error('Expected a prefab asset.')
  const { id, revision } = data.prefab
  const old = findClass(doc.content, id)
  if (!old || !doc.content || revision <= old.payload.prefab.revision) return doc
  const base = old.payload.entity
  if (base.kind !== data.entity.kind || base.model !== data.entity.model)
    throw Error('Class model does not match.')
  const content = {
    ...doc.content,
    items: doc.content.items.map((i) => (i.id === old.id ? { ...old, payload: data } : i)),
  }
  const entities = doc.level.entities.map((e) => {
    if (e.prefab !== id) return e
    const overrides = differences(e, base)
    return restore(
      e,
      data.entity,
      components.filter((k) => !overrides.includes(k)),
    )
  })
  const trimmed = pruneTextures({ ...doc.level, entities }, content)
  const level = addDependencies(trimmed, asset)
  if (!validLinks(level, content)) throw Error('Invalid prefab references.')
  return { ...doc, content, level }
}
