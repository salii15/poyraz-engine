import { useMemo, useRef, useState } from 'react'
import { Boxes, Workflow, Palette, Box, Upload, RotateCcw } from 'lucide-react'
import {
  bodySettings,
  labels,
  type Source,
  type Level,
  type Entity,
  type Payload,
} from '@platform/runtime/format'
import { differences, componentNames, type ClassItem } from '@platform/runtime/prefab'
import { AssetPreview } from './assetPreview'
import { GraphEditor } from './graph'
import { EntityComponents } from './inspector'
import './classPage.css'

export type Publish = (master: ClassItem, source: Entity, level?: Level) => Promise<boolean>
export function ClassPage({
  doc,
  master,
  active,
  publish,
  close,
}: {
  doc: Source
  master: ClassItem
  active: boolean
  publish: Publish
  close: () => void
}) {
  const [initial] = useState(master.payload)
  const [draft, edit] = useState(initial.entity)
  const [images, store] = useState(doc.level.textures ?? [])
  const [graph, open] = useState(false)
  const [saving, wait] = useState(false)
  const side = useRef<HTMLDivElement>(null)
  const stale = initial.prefab.revision !== master.payload.prefab.revision
  const changes = differences(draft, initial.entity)
  const body = bodySettings(draft)
  const error = stale
    ? 'Yeni sürüm var. Sekmeyi kapatıp tekrar aç.'
    : draft.graph?.nodes.some((n) => n.op === 'impulse') && body.mode !== 'dynamic'
      ? 'Yukarı it için dinamik gövde gerekli.'
      : ''
  const model = doc.level.models?.find((m) => m.id === draft.model)
  const count = doc.level.entities.filter((e) => e.prefab === initial.prefab.id).length
  const textures = [
    ...(doc.level.textures ?? []),
    ...images.filter((i) => !doc.level.textures?.some((t) => t.id === i.id)),
  ]
  const level = { ...doc.level, entities: [draft], textures }
  const data = useMemo<Payload>(() => ({ type: 'object', entity: draft }), [draft])
  const library = doc.content?.items.flatMap(({ id, name, payload }) =>
    payload.type === 'texture' ? [{ id, name, ref: payload.ref }] : [],
  )
  function jump(where: string) {
    const el = side.current?.querySelector<HTMLElement>(where)
    if (el instanceof HTMLDetailsElement) el.open = true
    el?.scrollIntoView({ block: 'start' })
  }
  async function save() {
    if (saving || error || !changes.length) return
    wait(true)
    const done = await publish(master, draft, level)
    wait(false)
    if (done) close()
  }
  if (graph)
    return (
      <GraphEditor
        entity={draft}
        active={active}
        clips={model?.clips?.map((c) => c.name) ?? []}
        goal={doc.level.goal}
        close={() => open(false)}
        apply={(value) => {
          edit({ ...draft, graph: value })
          open(false)
        }}
      />
    )
  return (
    <section className="class-page">
      <header>
        <Boxes />
        <b>{master.name}</b>
        <small>v{initial.prefab.revision}</small>
        <button
          onClick={() => edit(initial.entity)}
          disabled={!changes.length || saving}
          title="Taslağı sıfırla"
          aria-label="Taslağı sıfırla"
        >
          <RotateCcw />
        </button>
        <button
          className="primary"
          onClick={() => void save()}
          disabled={!!error || saving || !changes.length}
        >
          <Upload />
          {saving ? 'Kaydediliyor…' : 'Ana prefabı güncelle'}
        </button>
      </header>
      <div className="class-stage">
        <nav>
          <button onClick={() => jump('.material-editor')}>
            <Palette />
            Materyal
          </button>
          <button onClick={() => jump('.body-settings')}>
            <Box />
            Fizik
          </button>
          <button onClick={() => open(true)}>
            <Workflow />
            Sınıf Blueprint’i
          </button>
        </nav>
        <div className="asset-art">
          <AssetPreview data={data} level={level} large />
        </div>
        <footer>
          <b>
            {draft.graph ? 'Blueprint sınıfı' : 'Prefab'} · {labels[draft.kind]}
          </b>
          <span>Bu sahnede {count} bağlı nesne</span>
          <span>
            {draft.graph ? draft.graph.nodes.length + ' düğüm' : 'Basit kural'} ·{' '}
            {{ dynamic: 'Dinamik', static: 'Sabit', sensor: 'Tetikleyici' }[body.mode]}
          </span>
        </footer>
      </div>
      <div className="class-settings inspector" ref={side}>
        <div className="class-info">
          <b>Sınıf varsayılanları</b>
          <p role="status">
            {error ||
              (changes.length
                ? changes.map((k) => componentNames[k]).join(' · ')
                : 'Güncellemeler tüm bağlı sahnelere uygulanır.')}
          </p>
        </div>
        <EntityComponents
          e={draft}
          level={level}
          library={library}
          set={edit}
          edit={(next) => {
            edit(next.entities[0]!)
            store(next.textures ?? [])
          }}
          graph={() => open(true)}
        />
      </div>
    </section>
  )
}
