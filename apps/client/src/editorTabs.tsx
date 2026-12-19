import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ClassPage, type Publish } from './ClassPage'
import { isClass } from '@platform/runtime/prefab'
import { Box, Boxes, Palette, Workflow, X, Check } from 'lucide-react'
import type { Bitmap, ContentItem, Entity, Level, Source, Payload } from '@platform/runtime/format'
import { make } from '@platform/runtime/presets'
import { GraphEditor } from './graph'
import { MaterialEditor } from './material'
import { AssetPreview } from './assetPreview'

type Mode = 'blueprint' | 'material' | 'class'
type DocumentTab = {
  key: string
  scope: 'entity' | 'widget' | 'asset'
  id: string
  mode: Mode
  initial: Entity
}
const title = (tab: DocumentTab) =>
  (tab.mode === 'class' ? 'Sınıf' : tab.mode === 'material' ? 'Materyal' : 'Blueprint') +
  ' · ' +
  tab.initial.name
function MaterialPage({
  entity,
  content,
  level,
  apply,
}: {
  entity: Entity
  content: Source['content']
  level: Level
  apply: (e: Entity, images: Bitmap[]) => void
}) {
  const [draft, edit] = useState(entity)
  const [local, store] = useState<Bitmap[]>(
    () =>
      level.textures?.filter((t) => Object.values(entity.material?.maps ?? {}).includes(t.id)) ??
      [],
  )
  const images = useMemo(
    () => [
      ...(level.textures ?? []),
      ...local.filter((image) => !level.textures?.some((t) => t.id === image.id)),
    ],
    [level.textures, local],
  )
  const library = useMemo(
    () =>
      content?.items.flatMap(({ id, name, payload }) =>
        payload.type === 'texture' ? [{ id, name, ref: payload.ref }] : [],
      ),
    [content],
  )
  const [sphere, shape] = useState(true)
  const data = useMemo<Payload>(
    () =>
      sphere
        ? { type: 'material', material: draft.material, color: draft.color }
        : { type: 'object', entity: draft },
    [draft, sphere],
  )
  const preview = { ...level, textures: images, entities: [draft] }
  return (
    <section className="material-page">
      <div className="material-stage">
        <header>
          <Palette />
          <b>{entity.name}</b>
          <button aria-pressed={sphere} onClick={() => shape(true)}>
            Küre
          </button>
          <button aria-pressed={!sphere} onClick={() => shape(false)}>
            Nesne
          </button>
        </header>
        <div className="asset-art">
          <AssetPreview data={data} large level={preview} />
        </div>
        <small>Sürükleyerek döndür · Uygula ile değişiklikleri kaydet</small>
      </div>
      <div className="material-fields inspector">
        <div className="material-top">
          <b>Yüzey ayarları</b>
          <button className="primary" onClick={() => apply(draft, images)}>
            <Check />
            Uygula
          </button>
        </div>
        <section>
          <label className="prop">
            Temel renk
            <input
              type="color"
              value={draft.color}
              onChange={(ev) => edit({ ...draft, color: ev.target.value })}
            />
          </label>
          <MaterialEditor
            standalone
            library={library}
            e={draft}
            level={preview}
            set={edit}
            edit={(next) => {
              edit(next.entities[0]!)
              const used = Object.values(next.entities[0]!.material?.maps ?? {})
              store(next.textures?.filter((t) => used.includes(t.id)) ?? [])
            }}
          />
        </section>
      </div>
    </section>
  )
}
export function useEditorTabs(
  doc: Source,
  change: (p: Level, id?: string, content?: Source['content']) => boolean | undefined,
  publish: Publish,
) {
  const [list, tabs] = useState<DocumentTab[]>([])
  const [active, activate] = useState('')
  const strip = useRef<HTMLElement>(null)
  const level = doc.level
  const exists = (tab: DocumentTab) =>
    (tab.scope === 'widget'
      ? level.widgets
      : tab.scope === 'asset'
        ? doc.content?.items
        : level.entities
    )?.some((e) => e.id === tab.id)
  useEffect(() => {
    if (list.some((t) => !exists(t))) {
      const next = list.filter(exists)
      tabs(next)
      if (!next.some((t) => t.key === active)) activate('')
    }
  }, [doc, list])
  useLayoutEffect(() => {
    strip.current
      ?.querySelector('[aria-selected=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])
  function open(mode: Mode, initial: Entity, scope: DocumentTab['scope'] = 'entity') {
    const id = initial.id,
      key = scope + '-' + id + '-' + mode
    tabs((all) =>
      all.some((t) => t.key === key) ? all : [...all, { key, scope, id, mode, initial }],
    )
    activate(key)
  }
  function item(asset: ContentItem) {
    if (isClass(asset))
      return open('class', { ...asset.payload.entity, id: asset.id, name: asset.name }, 'asset')
    const a = asset.payload
    const base = { ...make('rock', 0, 0, asset.id), name: asset.name }
    if (a.type === 'blueprint') open('blueprint', { ...base, graph: a.graph }, 'asset')
    if (a.type === 'material')
      open('material', { ...base, material: a.material, color: a.color }, 'asset')
  }
  function close(tab: DocumentTab) {
    tabs((list) => list.filter((t) => t.key !== tab.key))
    if (active === tab.key) activate('')
  }
  function apply(tab: DocumentTab, edited: Entity, images: Bitmap[] = []) {
    const patch =
      tab.mode === 'material'
        ? { material: edited.material, color: edited.color }
        : { graph: edited.graph }
    let content = doc.content
    let next = level
    if (tab.mode === 'material') {
      const needed = Object.values(edited.material?.maps ?? {})
      const textures = [...(level.textures ?? [])]
      for (const img of images)
        if (needed.includes(img.id) && !textures.some((t) => t.id === img.id)) textures.push(img)
      next = { ...level, textures }
    }
    if (tab.scope === 'entity')
      next = {
        ...next,
        entities: level.entities.map((o) => (o.id === tab.id ? { ...o, ...patch } : o)),
      }
    else if (tab.scope === 'widget')
      next = {
        ...next,
        widgets: level.widgets?.map((o) => (o.id === tab.id ? { ...o, graph: edited.graph } : o)),
      }
    else if (content) {
      const payload: Payload =
        tab.mode === 'material'
          ? { type: 'material', material: edited.material, color: edited.color }
          : { type: 'blueprint', graph: edited.graph! }
      content = {
        ...content,
        items: content.items.map((a) => (a.id === tab.id ? { ...a, payload } : a)),
      }
    }
    if (change(next, tab.scope === 'entity' ? tab.id : undefined, content)) close(tab)
  }
  const current = list.find((t) => t.key === active)
  const UI = list.length ? (
    <>
      <nav className="editor-strip" ref={strip} aria-label="Editör sekmeleri" role="tablist">
        <button role="tab" aria-selected={!active} onClick={() => activate('')}>
          <Box />
          Sahne
        </button>
        {list.map((t) => (
          <div key={t.key} data-mode={t.mode} data-active={active === t.key}>
            <button
              role="tab"
              title={title(t)}
              aria-selected={active === t.key}
              onClick={() => activate(t.key)}
            >
              {t.mode === 'class' ? <Boxes /> : t.mode === 'material' ? <Palette /> : <Workflow />}
              <span>{title(t)}</span>
            </button>
            <button
              title="Taslağı kapat"
              aria-label={title(t) + ' sekmesini kapat'}
              onClick={() => close(t)}
            >
              <X />
            </button>
          </div>
        ))}
        {current?.scope === 'entity' && (
          <button
            className="related"
            onClick={() =>
              open(
                current.mode === 'material' ? 'blueprint' : 'material',
                level.entities.find((o) => o.id === current.id) ?? current.initial,
              )
            }
          >
            {current.mode === 'material' ? (
              <>
                <Workflow />
                Blueprint aç
              </>
            ) : (
              <>
                <Palette />
                Materyal aç
              </>
            )}
          </button>
        )}
      </nav>
      {list.map((tab) => {
        const entity =
          tab.scope === 'entity'
            ? (level.entities.find((o) => o.id === tab.id) ?? tab.initial)
            : tab.initial
        const focused = active === tab.key
        const asset =
          tab.mode === 'class' ? doc.content?.items.find((i) => i.id === tab.id) : undefined
        return (
          <div
            className="editor-page"
            role="tabpanel"
            aria-label={title(tab)}
            key={tab.key}
            inert={!focused}
            data-focused={focused}
          >
            {tab.mode === 'class' ? (
              asset &&
              isClass(asset) && (
                <ClassPage
                  doc={doc}
                  master={asset}
                  active={focused}
                  publish={publish}
                  close={() => close(tab)}
                />
              )
            ) : tab.mode === 'blueprint' ? (
              <GraphEditor
                entity={entity}
                active={focused}
                widget={tab.scope === 'widget'}
                stored={tab.scope === 'asset'}
                clips={
                  level.models?.find((m) => m.id === entity.model)?.clips?.map((c) => c.name) ?? []
                }
                goal={level.goal}
                close={() => close(tab)}
                apply={(graph) => apply(tab, { ...entity, graph })}
              />
            ) : (
              <MaterialPage
                content={doc.content}
                level={level}
                entity={entity}
                apply={(e, images) => apply(tab, e, images)}
              />
            )}
          </div>
        )
      })}
    </>
  ) : null
  return {
    UI,
    open,
    item,
    active,
    home: () => activate(''),
    reset: () => {
      tabs([])
      activate('')
    },
  }
}
