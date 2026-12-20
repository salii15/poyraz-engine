import { get, set, keys, del } from 'idb-keyval'
import {
  bodySettings,
  openAsset,
  saveAsset,
  type AssetBundle,
  type Content,
  type ContentItem,
  type Entity,
  type Payload,
  type Bitmap,
  type Level,
} from '@platform/runtime/format'
import { make } from '@platform/runtime/presets'
import { importModel } from '@platform/runtime/model'
import { readTexture } from '@platform/runtime/textures'
import { template } from '@platform/runtime/graph'

export const blank: Content = { items: [], folders: [] }
export const names = {
  object: 'Object',
  material: 'Material',
  blueprint: 'Blueprint',
  texture: 'Texture',
}
export const dragKey = 'application/x-poyraz-asset'
export function snapshot(e: Entity, type: 'object' | 'material' | 'blueprint'): Payload {
  if (type === 'material') return { type, color: e.color, material: e.material }
  if (type === 'blueprint') return { type, graph: e.graph ?? template('hello') }
  if (e.kind === 'hero' && !e.model)
    throw Error('You can save the player material or Blueprint graph.')
  return {
    type,
    entity: { ...e, prefab: undefined, kind: e.kind === 'hero' ? 'model' : e.kind, visible: true },
  }
}
export function record(content: Content, name: string, payload: Payload, parent: string | null) {
  if (content.items.length >= 512) throw Error('Maximum of 512 assets can be stored.')
  const current = content.items.filter((i) => i.parent === parent)
  let unique = name.trim().slice(0, 56) || names[payload.type],
    n = 2
  while (current.some((a) => a.name === unique)) unique = name.slice(0, 48) + ' ' + n++
  const item: ContentItem = {
    id: crypto.randomUUID(),
    parent,
    name: unique,
    payload,
    favorite: false,
  }
  return { ...content, items: [item, ...content.items] }
}
export async function loadFile(file: File): Promise<AssetBundle> {
  if (/\.poyasset$/i.test(file.name)) return openAsset(file)
  const name =
    file.name
      .replace(/\.[^.]+$/, '')
      .trim()
      .slice(0, 56) || 'Asset'
  if (/\.(png|jpe?g|webp)$/i.test(file.name)) {
    const texture = await readTexture(file)
    return { version: 1, name, payload: { type: 'texture', ref: texture.id }, textures: [texture] }
  }
  const { data, size } = await importModel(file)
  const entity = make('model')
  const dim = (v: number) => Math.max(0.1, Math.round(v * 100) / 100)
  entity.name = name
  entity.model = data.id
  entity.body = {
    ...bodySettings(entity),
    size: dim(size.x),
    depth: dim(size.z),
    height: dim(size.y),
  }
  return { version: 1, name, model: data, textures: [], payload: { type: 'object', entity } }
}
export function imageUrl(t?: Bitmap) {
  return t ? 'data:image/png;base64,' + t.data : undefined
}
export function applyItem(item: ContentItem, e: Entity, p: Level): Entity {
  const a = item.payload
  if (a.type === 'material') return { ...e, color: a.color, material: a.material }
  if (a.type === 'texture')
    return {
      ...e,
      material: {
        metalness: 0,
        roughness: 0.86,
        opacity: 1,
        solid: false,
        wire: false,
        intensity: 0,
        emission: '#ffffff',
        ...e.material,
        maps: { ...e.material?.maps, albedo: a.ref },
      },
    }
  if (a.type === 'blueprint') {
    const clips = p.models?.find((m) => m.id === e.model)?.clips
    if (a.graph.nodes.some((b) => b.op === 'playClip' && !clips?.[b.clip ?? 0]))
      throw Error('Target is missing the required animation clip.')
    if (
      a.graph.nodes.some((b) => b.op === 'impulse') &&
      e.kind !== 'hero' &&
      e.body?.mode !== 'dynamic'
    )
      throw Error('This graph requires a dynamic physics body.')
    return { ...e, graph: a.graph }
  }
  throw Error('Drag objects directly into the scene.')
}

// Immutable copies are independent of the source project and its lifetime.
const prefix = 'poyraz:shared:'
export async function share(asset: AssetBundle) {
  const name = encodeURIComponent(asset.name)
  await set(
    prefix + crypto.randomUUID() + ':' + asset.payload.type + ':' + name,
    new Blob([await saveAsset(asset)]),
  )
}
export async function sharedList() {
  return (await keys<string>())
    .filter((id) => typeof id === 'string' && id.startsWith(prefix))
    .map((id) => {
      const [, type, name] = id.slice(prefix.length).split(':')
      return { id, type: type as Payload['type'], name: decodeURIComponent(name ?? '') }
    })
}
export async function readShared(id: string) {
  if (!id.startsWith(prefix)) throw Error('Shared asset not found.')
  const blob = await get<Blob>(id)
  if (!blob) throw Error('Shared asset has been removed.')
  return openAsset(blob)
}
export async function removeShared(id: string) {
  if (id.startsWith(prefix)) await del(id)
}
