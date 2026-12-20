import { useState, useEffect, useRef, useMemo, type DragEvent } from 'react'
import {
  Boxes,
  Folder,
  FolderOpen,
  Star,
  Share2,
  Upload,
  FolderPlus,
  Pencil,
  Trash2,
  Download,
  Box,
  ChevronRight,
  ArrowUp,
  X,
  Workflow,
  Palette,
  Image as ImageIcon,
} from 'lucide-react'
import {
  addDependencies,
  bundle,
  saveAsset,
  type AssetBundle,
  type Content,
  type ContentItem,
  type Entity,
  type Level,
  type Payload,
} from '@platform/runtime/format'
import { findClass, isClass } from '@platform/runtime/prefab'
import { classes, classAsset, channelName, type ClassInfo } from './classLibrary'
import { AssetPreview } from './assetPreview'
import {
  dragKey,
  names,
  record,
  loadFile,
  snapshot,
  share,
  readShared,
  removeShared,
  sharedList,
} from './contentIO'
import { matches } from './catalog'
import './content.css'

const icons = { object: Box, texture: ImageIcon, material: Palette, blueprint: Workflow }
const folderKey = 'application/x-poyraz-folder'
type Props = {
  level: Level
  entity: Entity
  content: Content
  query: string
  reset: () => void
  change: (content: Content, level?: Level) => boolean | undefined
  editItem: (item: ContentItem) => void
  createPrefab: (parent: string | null) => Promise<ContentItem | undefined>
  useItem: (item: ContentItem) => void
  notify: (message: string) => void
}
type Row = Content['folders'][number]
type Action = { kind: 'folder' | 'rename' | 'remove'; row?: Row } | { kind: 'unshare'; row: Row }
export function ContentBrowser(props: Props) {
  const { level, content, entity, query, change, notify, reset } = props
  const [section, go] = useState(content.items.length || content.folders.length ? '@all' : '@scene')
  const [selected, select] = useState('')
  const [filter, byType] = useState('all')
  const [dialog, ask] = useState<Action>()
  const [value, input] = useState('')
  const [busy, wait] = useState(false)
  const [shared, setShared] = useState<Awaited<ReturnType<typeof sharedList>>>([])
  const [masters, setMasters] = useState<ClassInfo[]>([])
  const [preview, show] = useState<ContentItem>()
  const upload = useRef<HTMLInputElement>(null)
  const live = useRef(props)
  live.current = props
  const directory = content.folders.find((f) => f.id === section)
  const parent = directory?.id ?? null
  const library = section === '@classes'
  const favorites = section === '@stars',
    common = section === '@shared',
    scene = section === '@scene'
  const fromScene = useMemo(
    () =>
      level.entities
        .filter((e) => e.kind !== 'hero' || e.model)
        .map((e) => ({
          name: e.name,
          id: 'scene:' + e.id,
          parent: null,
          favorite: false,
          payload: snapshot(e, 'object'),
        })),
    [level.entities],
  )
  const all = scene ? fromScene : content.items
  const visible = all.filter(
    (i) =>
      (filter === 'all' || (isClass(i) ? filter === 'prefab' : filter === i.payload.type)) &&
      matches(
        query,
        i.name + ' ' + (isClass(i) ? 'Prefab Blueprint class' : names[i.payload.type]),
      ) &&
      (favorites ? i.favorite : !parent || i.parent === parent),
  )
  const active = visible.find((i) => i.id === selected) ?? visible[0]
  const path: Row[] = []
  for (let f = directory; f;) {
    path.unshift(f)
    const id = f.parent
    f = content.folders.find((row) => row.id === id)
  }
  function navigate(id: string) {
    go(id)
    select('')
    reset()
    byType('all')
  }
  function error(e: unknown) {
    notify(e instanceof Error ? e.message : String(e))
  }
  function refresh() {
    void sharedList().then(setShared).catch(error)
  }
  useEffect(() => {
    if (common) refresh()
  }, [common])
  useEffect(() => {
    if (!library) return
    const load = () => void classes().then(setMasters).catch(error)
    load()
    const channel =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(channelName)
    if (channel) channel.onmessage = load
    return () => channel?.close()
  }, [library])
  function openLocal(item: ContentItem) {
    navigate(item.parent ?? '@all')
    select(item.id)
  }
  function add(name: string, payload: Payload, asset?: AssetBundle, folder = parent) {
    try {
      const { content, level, change } = live.current
      if (payload.type === 'object' && payload.prefab) {
        const existing = findClass(content, payload.prefab.id)
        if (existing) {
          openLocal(existing)
          notify('This prefab is already linked to the project.')
          return
        }
      }
      const next = record(
        content,
        name,
        payload,
        content.folders.some((f) => f.id === folder) ? folder : null,
      )
      if (change(next, asset ? addDependencies(level, asset) : level)) {
        navigate(next.items[0]!.parent ?? '@all')
        select(next.items[0]!.id)
        notify(next.items[0]!.name + ' added to content.')
      }
    } catch (e) {
      error(e)
    }
  }
  async function transfer(work: () => Promise<AssetBundle>, dest = parent) {
    if (busy) return
    wait(true)
    try {
      const asset = await work()
      if (upload.current?.isConnected) add(asset.name, asset.payload, asset, dest)
    } catch (e) {
      error(e)
    } finally {
      wait(false)
    }
  }
  function saveSelected(type: 'object' | 'material' | 'blueprint') {
    try {
      add(
        (entity.name + (type === 'object' ? '' : ' · ' + names[type])).slice(0, 56),
        snapshot(entity, type),
      )
    } catch (e) {
      error(e)
    }
  }
  function update(item: ContentItem) {
    change({ ...content, items: content.items.map((i) => (i.id === item.id ? item : i)) })
  }
  function move(row: Row, dest: string | null) {
    if (dest === row.parent) return
    for (let next = dest; next; next = content.folders.find((f) => f.id === next)?.parent ?? null) {
      if (row.id === next) return notify('Cannot move a folder into itself.')
    }
    if ('payload' in row) update({ ...(row as ContentItem), parent: dest })
    else
      change({
        ...content,
        folders: content.folders.map((f) => (f.id === row.id ? { ...f, parent: dest } : f)),
      })
  }
  function drop(ev: DragEvent, dest: string | null) {
    ev.preventDefault()
    ev.stopPropagation()
    const id = ev.dataTransfer.getData(folderKey) || ev.dataTransfer.getData(dragKey)
    const row = [...content.folders, ...content.items].find((f) => f.id === id)
    const src = fromScene.find((i) => i.id === id)
    if (row) move(row, dest)
    else if (src) add(src.name, src.payload, undefined, dest)
    else if (ev.dataTransfer.files[0])
      void transfer(() => loadFile(ev.dataTransfer.files[0]!), dest)
  }
  function confirm() {
    if (!dialog) return
    const name = value.trim()
    const row = dialog.row
    if (dialog.kind === 'unshare') {
      void removeShared(dialog.row.id).then(refresh).catch(error)
    } else if (dialog.kind === 'folder') {
      if (!name) return
      if (content.folders.length >= 128) return notify('Maximum of 128 folders allowed.')
      const id = crypto.randomUUID()
      if (change({ ...content, folders: [...content.folders, { id, name, parent }] })) navigate(id)
    } else if (row && dialog.kind === 'rename') {
      if (!name) return
      if ('payload' in row) update({ ...(row as ContentItem), name })
      else
        change({
          ...content,
          folders: content.folders.map((f) => (f.id === row.id ? { ...f, name } : f)),
        })
    } else if (row) {
      const item = content.items.find((i) => i.id === row.id)
      if (
        item &&
        isClass(item) &&
        level.entities.some((e) => e.prefab === item.payload.prefab.id)
      ) {
        ask(undefined)
        return notify('Unlink connected objects from this prefab first.')
      }
      if ([...content.items, ...content.folders].some((f) => f.parent === row.id))
        return notify('Move or delete the folder contents first.')
      change({
        folders: content.folders.filter((f) => f.id !== row.id),
        items: content.items.filter((i) => i.id !== row.id),
      })
      if (row.id === parent) navigate(row.parent ?? '@all')
    }
    ask(undefined)
  }
  async function publish(item: ContentItem, download = false) {
    try {
      const asset = bundle(item, level)
      if (download) {
        const blob = new Blob([await saveAsset(asset)])
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = item.name.replace(/[^\p{L}\p{N} _-]/gu, '_') + '.poyasset'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      } else {
        await share(asset)
        notify('Copied to Shared Shelf. You can import it from other projects.')
      }
    } catch (e) {
      error(e)
    }
  }
  function tools(row: Row) {
    return (
      <>
        <button
          title="Rename"
          aria-label={'Rename ' + row.name}
          onClick={() => {
            ask({ kind: 'rename', row })
            input(row.name)
          }}
        >
          <Pencil />
        </button>
        <button
          title="Delete"
          aria-label={'Delete ' + row.name}
          onClick={() => ask({ kind: 'remove', row })}
        >
          <Trash2 />
        </button>
      </>
    )
  }
  function folders(parent: string | null, depth = 0): React.ReactNode {
    return content.folders
      .filter((f) => f.parent === parent)
      .map((f) => (
        <div key={f.id}>
          <button
            draggable
            onDragStart={(ev) => ev.dataTransfer.setData(folderKey, f.id)}
            onDragOver={(ev) => ev.preventDefault()}
            onDrop={(ev) => drop(ev, f.id)}
            onClick={() => navigate(f.id)}
            aria-pressed={section === f.id}
            style={{ paddingLeft: 8 + depth * 12 }}
            title={f.name}
          >
            {section === f.id ? <FolderOpen /> : <Folder />}
            <span>{f.name}</span>
          </button>
          {folders(f.id, depth + 1)}
        </div>
      ))
  }
  const type = active?.payload.type
  return (
    <div
      className="content-browser"
      onDragOver={(ev) => ev.preventDefault()}
      onDrop={(ev) => drop(ev, parent)}
    >
      <input
        ref={upload}
        hidden
        type="file"
        aria-label="Asset file"
        accept=".fbx,.glb,.obj,.png,.jpg,.jpeg,.webp,.poyasset"
        onChange={(ev) => {
          const file = ev.target.files?.[0]
          ev.target.value = ''
          if (file) void transfer(() => loadFile(file))
        }}
      />
      <div className="asset-toolbar">
        <button
          className="primary"
          onClick={() => {
            ask({ kind: 'folder' })
            input('')
          }}
        >
          <FolderPlus />
          New Folder
        </button>
        <button onClick={() => upload.current?.click()} disabled={busy}>
          <Upload />
          {busy ? 'Importing…' : 'Import'}
        </button>
        <select
          aria-label="Create from selection"
          value=""
          onChange={(ev) => {
            if (ev.target.value === 'prefab')
              void props.createPrefab(parent).then((item) => {
                if (item) openLocal(item)
              })
            else saveSelected(ev.target.value as 'object' | 'material' | 'blueprint')
          }}
        >
          <option value="" disabled>
            + Create from selection
          </option>
          <option value="prefab" disabled={entity.kind === 'hero' || !!entity.prefab}>
            Create Prefab
          </option>
          <option value="object" disabled={entity.kind === 'hero' && !entity.model}>
            Object Copy
          </option>
          <option value="material">Material</option>
          <option value="blueprint" disabled={!entity.graph}>
            Blueprint
          </option>
        </select>
        <select
          disabled={library}
          aria-label="Asset type"
          value={filter}
          onChange={(ev) => byType(ev.target.value)}
        >
          <option value="all">All types</option>
          <option value="prefab">Prefab</option>
          {Object.entries(names).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <span title={entity.name}>Selected · {entity.name}</span>
      </div>
      <aside className="asset-tree">
        <button
          aria-pressed={section === '@all'}
          onClick={() => navigate('@all')}
          onDragOver={(ev) => ev.preventDefault()}
          onDrop={(ev) => drop(ev, null)}
        >
          <FolderOpen />
          Project <small>{content.items.length}</small>
        </button>
        <button aria-pressed={favorites} onClick={() => navigate('@stars')}>
          <Star />
          Favorites
        </button>
        <button aria-pressed={scene} onClick={() => navigate('@scene')}>
          <Box />
          In Scene
        </button>
        <button aria-pressed={common} onClick={() => navigate('@shared')}>
          <Share2 />
          Shared Shelf
        </button>
        <button aria-pressed={library} onClick={() => navigate('@classes')}>
          <Boxes />
          Prefabs
        </button>
        <h4>Folders</h4>
        {folders(null)}
      </aside>
      <div className="asset-main">
        <div className="asset-path">
          {directory && (
            <button title="Parent folder" onClick={() => navigate(directory.parent ?? '@all')}>
              <ArrowUp />
            </button>
          )}
          <button aria-label="Go to content root" onClick={() => navigate('@all')}>
            Content
          </button>
          {path.map((f) => (
            <button key={f.id} onClick={() => navigate(f.id)}>
              <ChevronRight />
              {f.name}
            </button>
          ))}
          {directory && tools(directory)}
          {library
            ? ' / Prefabs'
            : favorites
              ? ' / Favorites'
              : common
                ? ' / Shared Shelf'
                : scene
                  ? ' / In Scene'
                  : ''}
          <small>
            {(() => {
              const n = library ? masters.length : common ? shared.length : visible.length
              return `${n} ${n === 1 ? 'asset' : 'assets'}`
            })()}
          </small>
        </div>

        {library ? (
          <div className="asset-shared">
            <p>Classes stored in this browser · Linked scenes update when a master prefab changes.</p>
            {!masters.length && <p>Select an object and click Create Prefab in the inspector.</p>}
            {masters
              .filter((m) => matches(query, m.name))
              .map((m) => {
                const local = findClass(content, m.id)
                const Icon = m.blueprint ? Workflow : Boxes
                return (
                  <div key={m.id}>
                    <Icon />
                    <strong>{m.name}</strong>
                    <small className="pf-info">
                      {m.blueprint ? 'Blueprint Class' : 'Prefab'} · v{m.revision}
                    </small>
                    <button
                      onClick={() =>
                        local ? openLocal(local) : void transfer(() => classAsset(m.id))
                      }
                    >
                      {local ? 'Show in Project' : 'Link to Project'}
                    </button>
                  </div>
                )
              })}
          </div>
        ) : common ? (
          <div className="asset-shared">
            <p>Copy assets shared in this browser into other projects.</p>
            {shared
              .filter((s) => matches(query, s.name) && (filter === 'all' || filter === s.type))
              .map((s) => {
                const Icon = icons[s.type] ?? Box
                return (
                  <div key={s.id}>
                    <Icon />
                    <strong>{s.name}</strong>
                    <small>{names[s.type]}</small>
                    <button onClick={() => transfer(() => readShared(s.id))}>
                      Copy to Project
                    </button>
                    <button
                      title="Remove from shelf"
                      onClick={() => ask({ kind: 'unshare', row: { ...s, parent: null } })}
                    >
                      <Trash2 />
                    </button>
                  </div>
                )
              })}
          </div>
        ) : (
          <div className="asset-grid">
            {!scene &&
              !favorites &&
              content.folders
                .filter((f) => f.parent === parent && matches(query, f.name))
                .map((f) => (
                  <button
                    key={f.id}
                    className="asset-folder"
                    draggable
                    onDragStart={(ev) => ev.dataTransfer.setData(folderKey, f.id)}
                    onDragOver={(ev) => ev.preventDefault()}
                    onDrop={(ev) => drop(ev, f.id)}
                    onClick={() => navigate(f.id)}
                  >
                    <Folder fill="currentColor" />
                    <span>{f.name}</span>
                  </button>
                ))}
            {visible.map((item) => {
              const Icon = isClass(item) ? Boxes : icons[item.payload.type]
              return (
                <div
                  key={item.id}
                  className="asset-card"
                  data-type={isClass(item) ? 'prefab' : item.payload.type}
                  data-selected={active?.id === item.id}
                >
                  <button
                    draggable
                    data-asset={item.id}
                    title={item.name}
                    onClick={() => select(item.id)}
                    onDoubleClick={() => (isClass(item) ? props.editItem(item) : show(item))}
                    onDragStart={(ev) => {
                      ev.dataTransfer.setData(dragKey, item.id)
                      if (!scene) ev.dataTransfer.effectAllowed = 'copyMove'
                    }}
                  >
                    <div className="asset-art">
                      <AssetPreview data={item.payload} level={level} />
                    </div>
                    <strong>{item.name}</strong>
                    <small>
                      <Icon />
                      {isClass(item)
                        ? (item.payload.entity.graph ? 'BP Class' : 'Prefab') +
                          ' · v' +
                          item.payload.prefab.revision
                        : names[item.payload.type]}
                    </small>
                  </button>
                  {!scene && (
                    <button
                      className="star-item"
                      aria-label={'Favorite ' + item.name}
                      aria-pressed={item.favorite}
                      onClick={() => update({ ...item, favorite: !item.favorite })}
                    >
                      <Star fill={item.favorite ? 'currentColor' : 'none'} />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
        {!common && !library && (
          <div className="asset-actions">
            {active ? (
              <>
                <button className="primary" onClick={() => props.useItem(active)}>
                  {isClass(active)
                    ? 'Add Linked Instance'
                    : type === 'object'
                      ? 'Add to Scene'
                      : 'Apply to Selection'}
                </button>
                <button onClick={() => show(active)}>Preview</button>
                {scene ? (
                  <button onClick={() => add(active.name, active.payload)}>Save to Content</button>
                ) : (
                  <>
                    {isClass(active) && (
                      <button onClick={() => props.editItem(active)}>
                        <Boxes />
                        Edit Class
                      </button>
                    )}
                    {(type === 'material' || type === 'blueprint') && (
                      <button onClick={() => props.editItem(active)}>Edit in Tab</button>
                    )}
                    <button onClick={() => publish(active)}>
                      <Share2 />
                      Share
                    </button>
                    <button
                      title="Download .poyasset"
                      aria-label="Download asset"
                      onClick={() => publish(active, true)}
                    >
                      <Download />
                    </button>
                    {tools(active)}
                    <select
                      aria-label="Move to folder"
                      value={active.parent ?? ''}
                      onChange={(ev) => move(active, ev.target.value || null)}
                    >
                      <option value="">Project Root</option>
                      {content.folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </>
            ) : (
              <small>Drop files here or select an object from In Scene.</small>
            )}
          </div>
        )}
      </div>
      {(dialog || preview) && (
        <div
          className="asset-popup"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) {
              ask(undefined)
              show(undefined)
            }
          }}
        >
          {dialog ? (
            <form
              onSubmit={(ev) => {
                ev.preventDefault()
                confirm()
              }}
            >
              <strong>
                {dialog.kind === 'folder'
                  ? 'New Folder'
                  : dialog.kind === 'rename'
                    ? 'Rename'
                    : `Remove ${dialog.row?.name}?`}
              </strong>
              {(dialog.kind === 'rename' || dialog.kind === 'folder') && (
                <input
                  autoFocus
                  required
                  maxLength={56}
                  aria-label="Item name"
                  value={value}
                  onChange={(ev) => input(ev.target.value)}
                />
              )}
              <div>
                <button type="button" onClick={() => ask(undefined)}>
                  Cancel
                </button>
                <button className="primary">
                  {dialog.kind === 'remove' || dialog.kind === 'unshare' ? 'Remove' : 'Confirm'}
                </button>
              </div>
            </form>
          ) : (
            preview && (
              <div className="asset-view">
                <header>
                  <b>{preview.name}</b>
                  <small>{names[preview.payload.type]}</small>
                  <button aria-label="Close preview" onClick={() => show(undefined)}>
                    <X />
                  </button>
                </header>
                <div className="asset-art">
                  <AssetPreview data={preview.payload} level={level} large />
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}
