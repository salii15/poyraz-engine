import { useEffect, useRef, useState } from 'react'
import { Boxes, Link2Off, RotateCcw, Upload, Workflow, Plus } from 'lucide-react'
import {
  bundle,
  type Source,
  type Entity,
  type Level,
  type AssetBundle,
  type Content,
} from '@platform/runtime/format'
import {
  createClass,
  isClass,
  findClass,
  revise,
  upgrade,
  differences,
  restore,
  detach,
  componentNames,
  type ClassItem,
} from '@platform/runtime/prefab'
import { channelName, changesFor, publishClass } from './classLibrary'
import { record, blank } from './contentIO'
import './prefabs.css'

export function usePrefabs(
  project: string,
  doc: Source,
  selected: Entity,
  change: (level: Level, id: string, content: Content) => boolean | undefined,
  replace: (s: Source) => void,
  fits: (l: Level) => boolean,
  notify: (msg: string) => void,
) {
  const [busy, setBusy] = useState(false)
  const live = useRef({ project, doc, change })
  live.current = { project, doc, change }
  const classes = doc.content?.items.filter(isClass) ?? []
  const signature = classes
    .map((c) => c.payload.prefab.id + ':' + c.payload.prefab.revision)
    .join(',')
  function migrate(source: Source, asset: AssetBundle) {
    const next = upgrade(source, asset)
    if (!fits(next.level))
      throw Error('Update exceeds project size limit. Free up space and reopen the project.')
    return next
  }
  function error(err: unknown) {
    notify(err instanceof Error ? err.message : String(err))
  }
  useEffect(() => {
    if (!signature) return
    let disposed = false
    async function refresh() {
      try {
        const changes = await changesFor(classes)
        if (disposed || live.current.project !== project || !changes.length) return
        let updated = live.current.doc
        const failures: string[] = []
        for (const asset of changes) {
          try {
            updated = migrate(updated, asset)
          } catch (err) {
            failures.push(asset.name + ' · ' + String(err))
          }
        }
        if (updated !== live.current.doc) replace(updated)
        if (failures.length) notify(failures[0]!)
      } catch (err) {
        if (!disposed) error(err)
      }
    }
    void refresh()
    const channel =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(channelName)
    if (channel) channel.onmessage = () => void refresh()
    window.addEventListener('focus', refresh)
    return () => {
      disposed = true
      channel?.close()
      window.removeEventListener('focus', refresh)
    }
  }, [project, signature])

  async function create(parent: string | null = null) {
    if (busy || selected.prefab || selected.kind === 'hero') return
    setBusy(true)
    try {
      const data = createClass(selected, selected.name)
      const content = record(doc.content ?? blank, selected.name, data, parent)
      const item = content.items[0]!
      await publishClass(bundle(item, doc.level))
      if (live.current.project !== project) return
      const latest = live.current.doc
      if (latest !== doc) {
        notify('Scene changed. You can link the saved class from the Prefabs section.')
        return
      }
      const entities = doc.level.entities.map((e) =>
        e.id === selected.id ? { ...e, prefab: data.prefab.id } : e,
      )
      if (change({ ...doc.level, entities }, selected.id, content)) {
        notify(`${item.name} saved as prefab. Object linked to class.`)
        return item
      }
    } catch (err) {
      error(err)
    } finally {
      setBusy(false)
    }
  }
  async function publish(master: ClassItem, source: Entity, level = doc.level) {
    if (busy) return false
    setBusy(true)
    try {
      const asset = bundle(revise(master, source), level)
      migrate(doc, asset)
      await publishClass(asset)
      if (live.current.project !== project) return false
      const current = live.current.doc
      const next = migrate(current, asset)
      if (next !== current) replace(next)
      notify(`${master.name} updated. Linked scenes will use the new version.`)
      return true
    } catch (err) {
      error(err)
      return false
    } finally {
      setBusy(false)
    }
  }
  return { master: findClass(doc.content, selected.prefab), busy, create, publish }
}

type Library = ReturnType<typeof usePrefabs>
export function PrefabTools({
  library,
  open,
  entity,
  level,
  set,
}: {
  library: Library
  open: (item: ClassItem) => void
  entity: Entity
  level: Level
  set: (e: Entity) => void
}) {
  const { master, busy, create, publish } = library
  if (!master)
    return (
      <div className="pf-create">
        <button disabled={busy} onClick={() => void create()}>
          <Boxes /> Create Prefab <Plus />
        </button>
      </div>
    )
  const base = master.payload.entity
  const changes = differences(entity, base)
  const count = level.entities.filter((e) => e.prefab === entity.prefab).length
  const Icon = base.graph ? Workflow : Boxes
  return (
    <section className="pf-instance" aria-label="Prefab link">
      <header>
        <Icon />
        <b title={base.name}>{base.name}</b>
        <small>v{master.payload.prefab.revision}</small>
        <button onClick={() => open(master)} title="Edit master class">
          Open Class
        </button>
      </header>
      <p>
        {base.graph ? 'Blueprint Class' : 'Prefab'} · {count} linked{' '}
        {count === 1 ? 'instance' : 'instances'}
      </p>
      {!!changes.length && (
        <div className="pf-overrides">
          {changes.map((k) => (
            <button
              key={k}
              title={`Revert ${componentNames[k]} to class default`}
              onClick={() => set(restore(entity, base, [k]))}
            >
              {componentNames[k]} <RotateCcw />
            </button>
          ))}
        </div>
      )}
      {changes.length > 0 && (
        <button
          disabled={busy}
          className="pf-publish"
          onClick={() => void publish(master, entity)}
          title="Push modified components to all linked scenes"
        >
          <Upload />
          Update Master Prefab
        </button>
      )}
      <div className="pf-actions">
        <button disabled={!changes.length || busy} onClick={() => set(restore(entity, base))}>
          <RotateCcw />
          Reset
        </button>
        <button disabled={busy} onClick={() => set(detach(entity))}>
          <Link2Off />
          Unlink
        </button>
      </div>
    </section>
  )
}
