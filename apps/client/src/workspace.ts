import { validateSource, type Source } from '@platform/runtime/format'
import { preset } from '@platform/runtime/presets'
const prefix = 'poyraz:project:'
const active = 'poyraz:current'
function read(id: string) {
  const file = JSON.parse(localStorage.getItem(prefix + id) ?? 'null')
  return { id, modified: Number(file.modified), doc: validateSource(file.doc) }
}
export function write(id: string, doc: Source) {
  localStorage.setItem(prefix + id, JSON.stringify({ modified: Date.now(), doc }))
  localStorage.setItem(active, id)
}
export function drafts() {
  try {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(prefix))
      .flatMap((k) => {
        try {
          return [read(k.slice(prefix.length))]
        } catch {
          return []
        }
      })
      .sort((a, b) => b.modified - a.modified)
  } catch {
    return []
  }
}
export function initial(): { id: string; doc: Source } {
  const id = crypto.randomUUID()
  try {
    const last = localStorage.getItem(active)
    if (last) return read(last)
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
}
