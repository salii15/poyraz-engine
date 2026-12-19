import { get, set, del } from 'idb-keyval'
import { validateSource, type Source } from '@platform/runtime/format'
import { preset } from '@platform/runtime/presets'
const prefix = 'poyraz:project:'
const active = 'poyraz:current'
async function read(id: string) {
  const file = JSON.parse(localStorage.getItem(prefix + id) ?? 'null')
  if (file?.external) file.doc = await get(prefix + id)
  return { id, modified: Number(file.modified), doc: validateSource(file.doc) }
}
export async function write(id: string, doc: Source) {
  if (
    doc.content?.items.length ||
    doc.level.models?.length ||
    doc.level.textures?.length ||
    doc.level.bake ||
    doc.level.land ||
    doc.level.panorama
  ) {
    await set(prefix + id, doc)
    localStorage.setItem(prefix + id, JSON.stringify({ modified: Date.now(), external: true }))
  } else {
    const previous = localStorage.getItem(prefix + id)
    localStorage.setItem(prefix + id, JSON.stringify({ modified: Date.now(), doc }))
    if (previous?.includes('"external":true')) void del(prefix + id).catch(() => {})
  }
  localStorage.setItem(active, id)
}
export async function drafts() {
  try {
    const all = await Promise.all(
      Object.keys(localStorage)
        .filter((k) => k.startsWith(prefix))
        .map(async (k) => {
          try {
            return [await read(k.slice(prefix.length))]
          } catch {
            return []
          }
        }),
    )
    return all.flat().sort((a, b) => b.modified - a.modified)
  } catch {
    return []
  }
}
export async function initial(): Promise<{ id: string; doc: Source }> {
  const id = crypto.randomUUID()
  try {
    const last = localStorage.getItem(active)
    if (last) return await read(last)
    const legacy = localStorage.getItem('poyraz:studio:v1')
    if (legacy) return { id, doc: validateSource(JSON.parse(legacy)) }
  } catch {
    /* Preserve unreadable files and start in a separate slot. */
  }
  const level = preset()
  return { id, doc: { level, version: 1, selected: level.entities[0]!.id } }
}
export function removeDraft(id: string) {
  localStorage.removeItem(prefix + id)
  void del(prefix + id).catch(() => {})
}
