import { Hangar } from './hangar'
import { Workbar, useLayout, HudPanel } from './workbench'
import { defaultBrush } from '@platform/runtime/brush'
import { pruneTextures } from '@platform/runtime/format'
import { coast } from './coast'
import { importModel } from '@platform/runtime/model'
import { bodySettings, type ModelData } from '@platform/runtime/format'
import { initial, drafts, write, removeDraft } from './workspace'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  FileBox,
  ArrowUpFromLine,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HardDrive,
  Trash2,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Gamepad2,
  Gem,
  Globe2,
  Grid2X2,
  Layers3,
  Package,
  Play,
  Plus,
  Redo2,
  Save,
  Search,
  TreePine,
  Undo2,
  X,
  Settings,
  DoorOpen,
  Bot,
  Mountain,
  Flower2,
  Boxes,
  FilePlus2,
} from 'lucide-react'
import {
  buildGame,
  checkPlayable,
  labels,
  openProject,
  saveProject,
  type Entity,
  type Kind,
  type Level,
  type Source,
} from '@platform/runtime/format'
import { SceneKit } from './sceneKit'
import { CarFront, Plane, Ship } from 'lucide-react'
import {
  carrierLevel,
  training,
  make,
  preset,
  highlands,
  landscapes,
  landscapePreset,
} from '@platform/runtime/presets'
import { Player } from './player'
import { useDesigner } from './designer'
import { Viewport, thumbnails, round } from './viewport'
import { GraphEditor } from './graph'
import { Inspector } from './inspector'
import './studio.css'
import './workbench.css'
const icons = {
  model: FileBox,
  hero: Bot,
  gate: DoorOpen,
  crystal: Gem,
  pine: TreePine,
  rock: Mountain,
  chest: Package,
  crate: Box,
  pillar: Boxes,
  bush: TreePine,
  mushroom: Flower2,
  fence: Grid2X2,
  spike: Mountain,
}
const library: Kind[] = [
  'pine',
  'rock',
  'crystal',
  'chest',
  'gate',
  'mushroom',
  'fence',
  'crate',
  'bush',
  'pillar',
  'spike',
]
const templates = [
  ['carrier','Poyraz 07 · Uçak gemisi'],
  ['coast', 'Kıyı Tatbikatı'],
  ['land', 'Çam Geçidi'],
  ['ridge', 'Kuzey Sırtı'],
  ['truck', 'Dağ Sürüşü'],
  ['plane', 'Uçuş Okulu'],
  ['boat', 'Açık Deniz'],
  ['ship', 'Fener Boğazı'],
  ...(Object.keys(landscapes) as (keyof typeof landscapes)[]).map(
    (k) => [k, landscapes[k]] as const,
  ),
  ['forest', 'Kristal Vadisi'],
  ['snow', 'Karlı Zirveler'],
  ['desert', 'Kanyon Koşusu'],
  ['empty', 'Boş sahne'],
] as const

// Reuse the byte count for unchanged terrain patches across history snapshots.
const patchSizes = new WeakMap<object, number>()
function terrainBytes(level: Level) {
  if (!level.land) return 0
  let total = (level.land.heightmap?.data.length ?? 0) + JSON.stringify(level.land.paths).length
  for (const tile of Object.values(level.land.tiles)) {
    const size = patchSizes.get(tile) ?? JSON.stringify(tile).length
    patchSizes.set(tile, size)
    total += size + 14
  }
  return total
}
function source(level: Level): Source {
  return { level, version: 1, selected: level.entities[0]!.id }
}

function Editor({ opened }: { opened: Awaited<ReturnType<typeof initial>> }) {
  const [id, setId] = useState(opened.id)
  const [doc, setDoc] = useState(opened.doc)
  const [listing, list] = useState<Awaited<ReturnType<typeof drafts>>>([])
  const [deleting, confirmDelete] = useState('')
  const [saved, save] = useState(true)
  const [interfaceMode, design] = useState(false)
  const layout = useLayout()
  const [playing, play] = useState(false)
  const [brush, applyBrush] = useState(defaultBrush)
  const [landTab, openLand] = useState(!!opened.doc.level.land)
  const [world, toggle] = useState(!!opened.doc.level.land)
  const [expanded, expand] = useState(false)
  const [search, filter] = useState('')
  const [tab, setTab] = useState('objects')
  const [panel, openPanel] = useState('')
  const [message, notify] = useState('')
  const [pending, replace] = useState<Source>()
  const [focus, setFocus] = useState('')
  const [collapsed, collapse] = useState(false)
  const [previews, setPreviews] = useState<Partial<Record<Kind, string>>>({})
  const [phone, setPhone] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const viewWorld = useRef<import('@platform/runtime/world').World | null>(null)
  const modelFile = useRef<HTMLInputElement>(null)
  const shelf = useRef<HTMLDivElement>(null)
  const undo = useRef<Source[]>([]),
    redo = useRef<Source[]>([])
  const designer = useDesigner(interfaceMode, doc.level, change, openPanel, setPhone)
  const p = doc.level,
    e = p.entities.find((o) => o.id === doc.selected) ?? p.entities[0]!
  useEffect(() => {
    try {
      setPreviews(thumbnails())
    } catch {
      notify('Önizlemeler yüklenemedi.')
    }
  }, [])
  useEffect(() => {
    let valid = true
    void write(id, doc)
      .then(() => {
        if (valid) save(true)
      })
      .catch(() => {
        if (valid) {
          save(false)
          notify('Yerel kayıt başarısız. Projeyi dosyaya kaydedin.')
        }
      })
    return () => {
      valid = false
    }
  }, [doc, id])
  useEffect(() => {
    const id = setTimeout(() => notify(''), 3100)
    return () => clearTimeout(id)
  }, [message])
  const sliding = useRef(false)
  const slideStarted = useRef(false)
  useEffect(() => {
    const start = (ev: PointerEvent) => {
      sliding.current = ev.target instanceof HTMLInputElement && ev.target.type === 'range'
      slideStarted.current = false
    }
    const stop = () => {
      sliding.current = false
    }
    window.addEventListener('pointerdown', start, true)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerdown', start, true)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [])
  function commit(next: Source) {
    if (sliding.current && slideStarted.current) {
      setDoc(next)
      return
    }
    slideStarted.current = sliding.current
    undo.current = [...undo.current.slice(-59), doc]
    redo.current = []
    setDoc(next)
  }
  function change(level: Level, id = e.id) {
    const next = pruneTextures(level)
    const size = [...(next.models ?? []), ...(next.textures ?? [])].reduce(
      (sum, a) => sum + a.data.length,
      0,
    )
    if (
      size +
        terrainBytes(next) +
        (next.panorama?.data.length ?? 0) +
        (next.bake?.data.length ?? 0) >
        23 * 1024 * 1024 ||
      (next.textures?.length ?? 0) > 64
    ) {
      if (p.land) viewWorld.current?.landscape?.sync(p.land)
      notify('Paket bütçesi dolu. Bu değişiklik kaydedilmedi.')
      return
    }
    commit({ level: next, selected: id, version: 1 })
  }
  function select(id: string) {
    design(false)
    setDoc({ ...doc, selected: id })
    toggle(false)
  }
  function update(entity: Entity) {
    change({ ...p, entities: p.entities.map((o) => (o.id === entity.id ? entity : o)) }, entity.id)
  }
  function travel(back: boolean) {
    const a = back ? undo : redo,
      b = back ? redo : undo
    const n = a.current.pop()
    if (n) {
      b.current.push(doc)
      setDoc(n)
      openPanel('')
    }
  }
  function append(o: Entity, model?: ModelData) {
    if (o.model && p.entities.filter((e) => e.model).length >= 20) {
      notify('En fazla 20 model kullanılabilir.')
      return
    }
    const models =
      model && !(p.models ?? []).some((m) => m.id === model.id)
        ? [...(p.models ?? []), model]
        : p.models
    if (models && models.reduce((n, m) => n + m.data.length, 0) > 23 * 1024 * 1024) {
      notify('Modellerin toplam paket boyutu çok büyük.')
      return
    }
    if (p.entities.length >= 120) {
      notify('Bu sürümde sahne sınırı 120 nesne.')
      return
    }
    change({ ...p, models, entities: [...p.entities, o] }, o.id)
    toggle(false)
    filter('')
    collapse(false)
    openPanel('')
    setPhone('')
    requestAnimationFrame(() =>
      document.getElementById('node-' + o.id)?.scrollIntoView({ block: 'nearest' }),
    )
  }
  function add(kind: Kind, x?: number, z?: number) {
    if (kind === 'hero' || kind === 'model') return
    const n = p.entities.filter((ent) => ent.kind === kind).length
    const o = make(kind, x ?? 0, z ?? 0)
    if (n) o.name += ' ' + (n + 1)
    if (x === undefined) {
      for (let i = 0; i < 120; i++) {
        const a = i * 2.4,
          r = Math.sqrt(i) * 0.69
        const bound = p.land ? p.land.size / 2 - 1 : 8,
          center = p.land ? viewWorld.current?.view : undefined
        o.x = round(Math.max(-bound, Math.min(bound, (center?.x ?? 0) + Math.cos(a) * r)))
        o.z = round(Math.max(-bound, Math.min(bound, (center?.z ?? 0) + Math.sin(a) * r)))
        if (p.entities.every((item) => Math.hypot(item.x - o.x, item.z - o.z) > 1.21)) break
      }
    }
    append(o)
  }
  function duplicate() {
    if (e.kind !== 'hero')
      append({
        ...e,
        name: e.name.slice(0, 47) + ' kopyası',
        id: crypto.randomUUID(),
        x: e.x < 6 ? round(e.x + 1.6) : round(e.x - 1.6),
      })
  }
  function remove() {
    if (e.kind !== 'hero')
      change(
        {
          ...p,
          models: p.models?.filter((m) =>
            p.entities.some((o) => o.model === m.id && o.id !== e.id),
          ),
          entities: p.entities.filter((o) => o.id !== e.id),
        },
        p.entities.find((o) => o.kind === 'hero')!.id,
      )
  }
  function run() {
    try {
      checkPlayable(p)
      play(true)
      openPanel('')
      setPhone('')
    } catch (err) {
      notify((err as Error).message)
    }
  }
  async function download(game = false) {
    try {
      const bytes = game ? await buildGame(p) : await saveProject(doc)
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
      const a = document.createElement('a')
      a.href = url
      a.download = p.name.replace(/[^\p{L}\p{N} _-]/gu, '_') + (game ? '.poygame' : '.poyproj')
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 4000)
      openPanel('')
      notify(game ? 'Oyun paketi oluşturuldu.' : 'Proje dosyası indirildi.')
    } catch (err) {
      openPanel('')
      notify((err as Error).message)
    }
  }
  function switchProject(next: Source, nextId: string) {
    undo.current = []
    redo.current = []
    setId(nextId)
    setDoc(next)
    design(false)
    openLand(!!next.level.land)
    applyBrush(defaultBrush)
    toggle(!!next.level.land)
    filter('')
    setPhone('')
    openPanel('')
    setTab('objects')
    collapse(false)
  }
  function propose(next: Source) {
    replace(next)
    openPanel('replace')
  }
  useEffect(() => {
    function keydown(ev: KeyboardEvent) {
      if (playing) return
      if (ev.key === 'Escape') {
        openPanel('')
        setPhone('')
        expand(false)
        return
      }
      if (panel) return
      if (ev.target instanceof HTMLElement && ev.target.closest('input,select,textarea')) return
      if (ev.ctrlKey || ev.metaKey) {
        const k = ev.key.toLowerCase()
        if (!['s', 'z', 'y', 'd', 'o'].includes(k)) return
        ev.preventDefault()
        if (k === 's') void download()
        if (k === 'd' && !p.carrier) interfaceMode ? designer.duplicate() : duplicate()
        if (k === 'o') file.current?.click()
        if (k === 'z' || k === 'y') travel(k === 'z' && !ev.shiftKey)
      } else if (ev.key === 'Delete' && !p.carrier) interfaceMode ? designer.remove() : remove()
      else if (ev.key === 'F5') {
        ev.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  const items = p.entities.filter((o) =>
    o.name.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')),
  )
  const showTemplates = () => {
    if(p.carrier){openPanel('newScene');return}
    design(false)
    openPanel('')
    setTab('templates')
    setPhone('library')
  }
  return (
    <div className="studio" inert={playing} data-panel={phone} data-layout={layout.layout}>
      <header className="topbar">
        <div className="group">
          <div className="wordmark">
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
              <path d="M2 9 18 1 34 9 18 17Z" fill="#a6daff" />
              <path d="M2 13 18 21 34 13V20L18 28 2 20Z" fill="#539ff9" />
              <path d="M2 24 18 32 34 24V28L18 36 2 28Z" fill="#3271de" />
            </svg>
            <b>Poyraz</b>
          </div>
          <em />
          <button
            className="project"
            onClick={() => openPanel(panel === 'project' ? '' : 'project')}
          >
            <span>{p.name}</span>
            <ChevronDown />
          </button>
          <span
            title={saved ? 'Bu tarayıcıda kaydedildi' : 'Yerel kayıt kullanılamıyor'}
            className="saved"
          >
            {saved ? <HardDrive /> : <X />}
          </span>
        </div>
        <div className="group center">
          <button
            title="Geri al"
            aria-label="Geri al"
            disabled={!undo.current.length}
            onClick={() => travel(true)}
          >
            <Undo2 />
          </button>
          <button
            title="Yinele"
            aria-label="Yinele"
            disabled={!redo.current.length}
            onClick={() => travel(false)}
          >
            <Redo2 />
          </button>
          <em />
          <button className="play-btn" onClick={run} aria-label="Oyna">
            <Play fill="currentColor" />
            <span>Oyna</span>
          </button>
        </div>
        <div className="group right">
          <button title="Proje aç" aria-label="Proje aç" onClick={() => file.current?.click()}>
            <FolderOpen />
          </button>
          <button
            title="Projeyi kaydet"
            aria-label="Projeyi kaydet"
            onClick={() => void download()}
          >
            <Save />
            <span>Kaydet</span>
          </button>
          <em />
          <button className="primary" aria-label="Dışa aktar" onClick={() => openPanel('export')}>
            <ArrowUpFromLine />
            <span>Dışa aktar</span>
          </button>
        </div>
        <input
          hidden
          ref={file}
          type="file"
          accept=".poyproj"
          aria-label="Proje dosyası"
          onChange={async (ev) => {
            const f = ev.target.files?.[0]
            ev.target.value = ''
            if (f)
              try {
                propose(await openProject(f))
              } catch (err) {
                notify((err as Error).message)
              }
          }}
        />
      </header>
      {p.carrier ? <Hangar config={p.carrier} apply={carrier=>change({...p,carrier})} playing={playing} run={run}/> : <>
      <Workbar
        {...layout}
        active={
          panel === 'graph'
            ? 'behavior'
            : interfaceMode
              ? 'ui'
              : world
                ? landTab && p.land
                  ? 'terrain'
                  : 'light'
                : 'scene'
        }
        go={(m) => {
          if (m === 'behavior') {
            openPanel(
              interfaceMode &&
                designer.chosen &&
                ['inventory', 'button', 'menu'].includes(designer.chosen.kind)
                ? 'widget'
                : 'graph',
            )
            return
          }
          design(m === 'ui')
          if (m === 'terrain' && !p.land) {
            showTemplates()
            notify('Açık dünya için bir arazi şablonu seçin.')
            return
          }
          openLand(m === 'terrain')
          toggle(m === 'terrain' || m === 'light')
          setPhone(
            m === 'scene' || (m === 'terrain' && phone === 'inspector' && landTab)
              ? ''
              : 'inspector',
          )
          requestAnimationFrame(() => document.querySelector('.inspector')?.scrollTo(0, 0))
        }}
      />
      {interfaceMode ? (
        designer.tree
      ) : (
        <aside className="tree panel">
          <div className="panelhead">
            <h2>
              <Layers3 />
              Sahne
            </h2>
            <button title="Nesne ekle" aria-label="Nesne ekle" onClick={() => openPanel('add')}>
              <Plus />
            </button>
          </div>
          <label className="search">
            <Search />
            <input
              placeholder="Sahnede ara"
              value={search}
              onChange={(e) => filter(e.target.value)}
            />
            {search && (
              <button onClick={() => filter('')}>
                <X />
              </button>
            )}
          </label>
          <button className="root" onClick={() => collapse(!collapsed)}>
            {collapsed ? <ChevronRight /> : <ChevronDown />}
            <Globe2 />
            Ana sahne<small>{p.entities.length}</small>
          </button>
          <div className="nodes">
            {(!collapsed || search) &&
              items.map((o) => {
                const Icon = icons[o.kind]
                return (
                  <div
                    className={
                      'node ' + (o.id === e.id ? 'selected ' : '') + (o.visible ? '' : 'hidden')
                    }
                    key={o.id}
                    id={'node-' + o.id}
                  >
                    <button
                      onClick={() => {
                        select(o.id)
                        setPhone('')
                      }}
                      onDoubleClick={() => setFocus(crypto.randomUUID())}
                      title={o.name}
                    >
                      <Icon className={'ic-' + o.kind} />
                      <span>{o.name}</span>
                    </button>
                    <button
                      aria-label={o.name + (o.visible ? ' gizle' : ' göster')}
                      onClick={() => update({ ...o, visible: !o.visible })}
                    >
                      {o.visible ? <Eye /> : <EyeOff />}
                    </button>
                  </div>
                )
              })}
            {!items.length && <p>Sonuç bulunamadı.</p>}
          </div>
        </aside>
      )}
      <Viewport
        previewHud={interfaceMode ? designer.board : null}
        instance={viewWorld}
        key={id}
        level={p}
        selected={e.id}
        paused={playing || panel === 'graph' || panel === 'widget'}
        brush={world && landTab && p.land ? brush : undefined}
        sculpt={(land) => change({ ...p, land })}
        exitBrush={() => {
          toggle(false)
          openLand(false)
        }}
        choose={select}
        change={update}
        drop={add}
        focus={focus}
        expanded={expanded}
        expand={() => expand(!expanded)}
      />
      {interfaceMode ? (
        <HudPanel
          key={designer.chosen?.id}
          controls={designer.inspector}
          level={p}
          edit={change}
          close={() => {
            design(false)
            setPhone('')
          }}
        />
      ) : (
        <Inspector
          playing={playing}
          instance={viewWorld}
          level={p}
          e={e}
          graph={() => openPanel('graph')}
          thumb={previews[e.kind]}
          world={world}
          terrain={world && landTab && p.land ? { brush, apply: applyBrush } : undefined}
          openLand={() => {
            toggle(true)
            openLand(true)
          }}
          toggle={(v) => {
            toggle(v)
            openLand(false)
          }}
          set={update}
          edit={change}
          duplicate={duplicate}
          remove={remove}
          focus={() => {
            setFocus(crypto.randomUUID())
            setPhone('')
          }}
        />
      )}
      {interfaceMode ? (
        designer.library
      ) : (
        <section className="library panel">
          <div className="shelfbar">
            <div className="tabs">
              <button aria-pressed={tab === 'objects'} onClick={() => setTab('objects')}>
                <Boxes />
                Nesneler
              </button>
              <button
                title="Sahne kurucu"
                aria-label="Sahne kurucu"
                onClick={() => openPanel('kit')}
              >
                <Grid2X2 />
                Kurucu
              </button>
              <button aria-pressed={tab === 'templates'} onClick={() => setTab('templates')}>
                <Grid2X2 />
                Hazır sahneler
              </button>
            </div>
            <input
              hidden
              ref={modelFile}
              aria-label="3B model dosyası"
              type="file"
              accept=".obj,.glb,.fbx"
              onChange={async (ev) => {
                const file = ev.target.files?.[0]
                ev.target.value = ''
                if (!file) return
                try {
                  openPanel('loading')
                  const { data, size, triangles } = await importModel(file)
                  const entity = make('model', 0, 0)
                  entity.name =
                    file.name
                      .replace(/\.[^.]+$/, '')
                      .trim()
                      .slice(0, 56) || 'Model'
                  entity.model = data.id
                  const dim = (v: number) => Math.max(0.1, round(v))
                  entity.body = {
                    ...bodySettings(entity),
                    size: dim(size.x),
                    depth: dim(size.z),
                    height: dim(size.y),
                  }
                  append(entity, data)
                  notify(
                    entity.name + ' · ' + Math.round(triangles).toLocaleString('tr-TR') + ' üçgen',
                  )
                } catch (err) {
                  notify((err as Error).message)
                } finally {
                  openPanel('')
                }
              }}
            />
            <button
              className="import3d"
              aria-label="Model aktar"
              title="FBX, GLB veya OBJ dosyası içe aktar"
              onClick={() => modelFile.current?.click()}
            >
              <FileBox />
              <span>Model aktar</span>
            </button>
            <small>
              {tab === 'objects' ? 'Tıkla veya sahneye sürükle' : 'Başlangıç şablonu seç'}
            </small>
            <button
              aria-label="Geri kaydır"
              onClick={() => shelf.current?.scrollBy({ left: -310, behavior: 'smooth' })}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="İleri kaydır"
              onClick={() => shelf.current?.scrollBy({ left: 310, behavior: 'smooth' })}
            >
              <ChevronRight />
            </button>
          </div>
          <div key={tab} ref={shelf} className="shelf">
            {tab === 'objects'
              ? library.map((k) => (
                  <button
                    className="tile"
                    key={k}
                    draggable
                    onDragStart={(ev) => ev.dataTransfer.setData('poyraz', k)}
                    onClick={() => add(k)}
                    title={labels[k] + ' ekle'}
                  >
                    <img draggable={false} src={previews[k]} />
                    <span>{labels[k]}</span>
                  </button>
                ))
              : templates.map(([t, name]) => (
                  <button
                    key={t}
                    className={'tile template ' + t}
                    onClick={() =>
                      t==='carrier'?propose(source(carrierLevel())):
                      t === 'truck' || t === 'plane' || t === 'boat' || t === 'ship'
                        ? propose(source(training(t)))
                        : t === 'sky' || t === 'isle' || t === 'summit' || t === 'delta'
                          ? propose(source(landscapePreset(t)))
                          : t === 'coast' || t === 'ridge'
                            ? void coast(t === 'ridge')
                                .then((p) => propose(source(p)))
                                .catch((e) => notify(String(e)))
                            : t === 'land'
                              ? propose(source(highlands()))
                              : propose(source(preset(t === 'empty' ? 'forest' : t, t === 'empty')))
                    }
                  >
                    {t === 'empty' ? (
                      <Plus />
                    ) : t === 'carrier' ? <Plane/> : t === 'truck' ? (
                      <CarFront />
                    ) : t === 'plane' ? (
                      <Plane />
                    ) : t === 'boat' || t === 'ship' ? (
                      <Ship />
                    ) : t in landscapes || t === 'ridge' ? (
                      <span className={'vista ' + t} aria-hidden />
                    ) : (
                      <img
                        src={
                          previews[
                            t === 'desert'
                              ? 'pillar'
                              : t === 'forest' || t === 'land'
                                ? 'pine'
                                : 'gate'
                          ]
                        }
                      />
                    )}
                    <span>{name}</span>
                  </button>
                ))}
          </div>
        </section>
      )}
      <div className="phonebar">
        {[
          ['tree', interfaceMode ? 'Katmanlar' : 'Sahne'],
          ['library', interfaceMode ? 'Bileşenler' : 'Nesneler'],
          ['inspector', 'Özellikler'],
        ].map(([id, name]) => (
          <button
            key={id}
            aria-pressed={phone === id}
            onClick={() => setPhone(phone === id ? '' : id!)}
          >
            {name}
          </button>
        ))}
      </div>
      </>}
      {panel && (
        <div
          className="shade"
          onPointerDown={(ev) => {
            if (ev.target === ev.currentTarget) openPanel('')
          }}
        >
          {panel === 'widget' && designer.chosen ? (
            <GraphEditor
              widget
              clips={[]}
              entity={{
                ...p.entities.find((o) => o.kind === 'hero')!,
                name: designer.chosen.label,
                graph: designer.chosen.graph,
              }}
              goal={p.goal}
              close={() => openPanel('')}
              apply={(graph) => {
                designer.bind(graph)
                openPanel('')
              }}
            />
          ) : panel === 'graph' ? (
            <GraphEditor
              clips={p.models?.find((m) => m.id === e.model)?.clips?.map((c) => c.name) ?? []}
              entity={e}
              goal={p.goal}
              close={() => openPanel('')}
              apply={(graph) => {
                update({ ...e, graph })
                openPanel('')
              }}
            />
          ) : panel === 'project' ? (
            <div className="menu">
              <button
                onClick={() => {
                  void drafts().then(list)
                  confirmDelete('')
                  openPanel('drafts')
                }}
              >
                <HardDrive />
                Projelerim
              </button>
              <button onClick={() => openPanel('name')}>
                <Settings />
                Proje adını değiştir
              </button>
              <button onClick={showTemplates}>
                <FilePlus2 />
                Yeni proje
              </button>
              <button
                onClick={() => {
                  openPanel('')
                  file.current?.click()
                }}
              >
                <FolderOpen />
                Proje aç
              </button>
              <button onClick={() => void download()}>
                <Download />
                Proje indir
              </button>
              <button onClick={() => window.open('?player', '_blank', 'noopener')}>
                <Gamepad2 />
                Paket oynatıcı
              </button>
            </div>
          ) : (
            <div role="dialog" className="modal">
              <button className="close" aria-label="Kapat" onClick={() => openPanel('')}>
                <X />
              </button>
              {panel==='newScene'&&<>
               <h2>Yeni proje</h2>
               <button onClick={()=>propose(source(carrierLevel()))}>Poyraz 07 · Uçak gemisi</button>
               <button onClick={()=>propose(source(preset('forest',true)))}>Boş sahne</button>
               <button onClick={()=>propose(source(training('ship')))}>Fener Boğazı</button>
              </>}
              {panel === 'kit' && (
                <SceneKit
                  level={p}
                  center={p.land ? (viewWorld.current?.view ?? e) : e}
                  apply={(next, id) => {
                    change(next, id)
                    openPanel('')
                    toggle(false)
                    setPhone('')
                    filter('')
                  }}
                />
              )}
              {panel === 'loading' && <h2>Model işleniyor…</h2>}
              {panel === 'drafts' && (
                <>
                  <h2>Projelerim</h2>
                  <p>
                    Bu tarayıcıdaki yerel projeler. Başka bir cihaza taşımak için Kaydet ile indir.
                  </p>
                  {listing.map((row) => (
                    <div className="draft" key={row.id}>
                      <button
                        onClick={() => switchProject(row.doc, row.id)}
                        disabled={id === row.id}
                      >
                        <strong>{row.doc.level.name}</strong>
                        <small>
                          {id === row.id ? 'Açık · ' : ''}
                          {new Date(row.modified).toLocaleString('tr-TR')}
                        </small>
                      </button>
                      {row.id !== id && (
                        <button
                          title="Yerel projeyi sil"
                          onClick={() => {
                            if (deleting !== row.id) {
                              confirmDelete(row.id)
                              return
                            }
                            removeDraft(row.id)
                            void drafts().then(list)
                            confirmDelete('')
                          }}
                        >
                          {deleting === row.id ? 'Silinsin mi?' : <Trash2 />}
                        </button>
                      )}
                    </div>
                  ))}
                  <button className="primary" onClick={showTemplates}>
                    <Plus />
                    Yeni proje
                  </button>
                </>
              )}
              {panel === 'name' && (
                <form
                  onSubmit={(ev) => {
                    ev.preventDefault()
                    const name = String(new FormData(ev.currentTarget).get('name')).trim()
                    if (name) {
                      change({ ...p, name })
                      openPanel('')
                    }
                  }}
                >
                  <h2>Proje adı</h2>
                  <input name="name" autoFocus maxLength={56} required defaultValue={p.name} />
                  <button className="primary">
                    <Check />
                    Uygula
                  </button>
                </form>
              )}
              {panel === 'add' && (
                <>
                  <h2>Nesne ekle</h2>
                  <div className="tiles">
                    {library.map((k) => (
                      <button className="tile" key={k} onClick={() => add(k)}>
                        <img src={previews[k]} />
                        {labels[k]}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {panel === 'export' && (
                <>
                  <h2>Oyun paketini oluştur</h2>
                  <p>{p.name}.poygame</p>
                  <p>
                    Poyraz Arcade ile web, iOS ve Android’de çalıştırılacak oyun verilerini indir.
                    Düzenlemeye devam etmek için proje dosyasını ayrıca kaydet.
                  </p>
                  <button className="primary" onClick={() => void download(true)}>
                    <Download />
                    Paketi indir
                  </button>
                  <button onClick={() => window.open('?player', '_blank', 'noopener')}>
                    Paket oynatıcıyı aç
                  </button>
                </>
              )}
              {panel === 'replace' && pending && (
                <>
                  <h2>{pending.level.name} açılsın mı?</h2>
                  <p>
                    {saved
                      ? 'Ayrı bir proje oluşturulacak. Mevcut taslağa Projelerim menüsünden dönebilirsin.'
                      : 'Yerel depolama dolu veya kapalı. Önce mevcut projeyi indir.'}
                  </p>
                  <button
                    className="primary"
                    onClick={() => {
                      switchProject(pending, crypto.randomUUID())
                    }}
                  >
                    Projeyi aç
                  </button>
                  <button onClick={() => void download()}>Geçerli projeyi kaydet</button>
                </>
              )}
            </div>
          )}
        </div>
      )}
      {message && (
        <div role="status" className="notice">
          {message}
        </div>
      )}
      {playing && createPortal(<Player level={p} close={() => play(false)} />, document.body)}
    </div>
  )
}
void initial().then((opened) =>
  createRoot(document.getElementById('root')!).render(<Editor opened={opened} />),
)
