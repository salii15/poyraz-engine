import { createStore, get, getMany, keys, promisifyRequest } from 'idb-keyval'
import { type AssetBundle } from '@platform/runtime/format'
import { type ClassItem } from '@platform/runtime/prefab'

const store = createStore('poyraz-prefabs-v1', 'classes')
export const channelName = 'poyraz-prefab-changed'
export type ClassInfo = { id: string; name: string; revision: number; blueprint: boolean }
const infoKey = (id: string) => 'info:' + id
export async function classes() {
  const ids = (await keys<string>(store)).filter((k) => k.startsWith('info:'))
  return (await getMany<ClassInfo>(ids, store))
    .filter((v): v is ClassInfo => !!v)
    .sort((a, b) => a.name.localeCompare(b.name))
}
export async function classAsset(id: string) {
  const data = await get<AssetBundle>('data:' + id, store)
  if (!data) throw Error('Prefab not found in library.')
  return data
}
// Read small revision records first. A scene only fetches resources it needs.
export async function changesFor(items: ClassItem[]) {
  const meta = await getMany<ClassInfo>(
    items.map((i) => infoKey(i.payload.prefab.id)),
    store,
  )
  return Promise.all(
    items.flatMap((i, index) => {
      const current = meta[index]
      return current && current.revision > i.payload.prefab.revision ? [classAsset(current.id)] : []
    }),
  )
}
export async function publishClass(asset: AssetBundle) {
  const { payload } = asset
  if (payload.type !== 'object' || !payload.prefab) throw Error('Expected a prefab asset.')
  const { id, revision } = payload.prefab
  const info: ClassInfo = {
    id,
    revision,
    name: payload.entity.name,
    blueprint: !!payload.entity.graph,
  }
  // Compare and replace inside one transaction. A stale browser tab cannot overwrite a newer edit.
  await store('readwrite', async (s) => {
    const previous = await promisifyRequest<ClassInfo | undefined>(s.get(infoKey(id)))
    if (previous && previous.revision !== revision - 1)
      throw Error('Master prefab has changed. Reopen the latest class.')
    const done = promisifyRequest(s.transaction)
    s.put(info, infoKey(id))
    s.put(asset, 'data:' + id)
    await done
  })
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(channelName)
    channel.postMessage(id)
    channel.close()
  }
}
