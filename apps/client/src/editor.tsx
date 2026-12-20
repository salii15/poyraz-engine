import { usePrefabs, PrefabTools } from './prefabs'
import { instantiate, isClass } from '@platform/runtime/prefab'
import { validLinks } from '@platform/runtime/format'
import { ContentBrowser } from './ContentBrowser'
import { blank, record, snapshot, applyItem, dragKey } from './contentIO'
import type { ContentItem } from '@platform/runtime/format'
import { useLayout, LayoutManager } from './layouts'
import { Dock } from './Dock'
import { Hangar } from './hangar'
import { QuickFind, type Command } from './quickFind'
import { Search, Focus } from 'lucide-react'
import { modes, type Mode, Workbar, HudPanel } from './workbench'
import { defaultBrush } from '@platform/runtime/brush'
import { dependencies, pruneTextures, type Content } from '@platform/runtime/format'
import { FilterField, matches, templates, createScene, SceneCards, type Template } from './catalog'
import { importModel } from '@platform/runtime/model'
import { bodySettings, type ModelData } from '@platform/runtime/format'
import { initial, drafts, write, removeDraft } from './workspace'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  ChevronsUp,
  ChevronsDown,
  PanelsTopLeft,
  SlidersHorizontal,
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
import { make } from '@platform/runtime/presets'
import { Player } from './player'
import { useDesigner } from './designer'
import { Viewport, thumbnails, round } from './viewport'
import { useEditorTabs } from './editorTabs'
import { Inspector } from './inspector'
import { LanguagePicker, useI18n } from './i18n'
import type { XRPreviewMode } from '@platform/engine/xr'
import './studio.css'
import './workbench.css'
import './usability.css'
import './dock.css'
import './layouts.css'
import './editorTabs.css'
import './xr.css'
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
function fits(next: Level) {
  const size = [...(next.models ?? []), ...(next.textures ?? [])].reduce(
    (sum, a) => sum + a.data.length,
    0,
  )
  return (
    size + terrainBytes(next) + (next.panorama?.data.length ?? 0) + (next.bake?.data.length ?? 0) <=
      23 * 1024 * 1024 &&
    (next.models?.length ?? 0) <= 20 &&
    (next.textures?.length ?? 0) <= 64
  )
}
function source(level: Level): Source {
  return { level, version: 1, selected: level.entities[0]!.id }
}

function Editor({ opened }: { opened: Awaited<ReturnType<typeof initial>> }) {
  const { t, locale } = useI18n()
  const [id, setId] = useState(opened.id)
  const [doc, setDoc] = useState(opened.doc)
  const [xrPreview, setXrPreview] = useState<XRPreviewMode>('off')
  const [listing, list] = useState<Awaited<ReturnType<typeof drafts>>>([])
  const [deleting, confirmDelete] = useState('')
  const [saved, save] = useState(true)
  const [interfaceMode, design] = useState(false)
  const studioLayout = useLayout()
  const deckLayout = useLayout(true)
  const layout = doc.level.carrier ? deckLayout : studioLayout
  const [playing, play] = useState(false)
  const [brush, applyBrush] = useState(defaultBrush)
  const [landTab, openLand] = useState(!!opened.doc.level.land)
  const [world, toggle] = useState(!!opened.doc.level.land)
  const [expanded, expand] = useState(false)
  const [search, filter] = useState('')
  const [query, setQuery] = useState('')
  const [large, enlarge] = useState(false)
  const [tab, switchTab] = useState('objects')
  const [panel, setPanel] = useState('')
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
  function openPanel(name: string) {
    if (name === 'graph' || name === 'widget' || name === 'material') {
      setPanel('')
      expand(false)
      if (name === 'widget' && designer.chosen) {
        editors.open(
          'blueprint',
          {
            ...p.entities.find((o) => o.kind === 'hero')!,
            id: designer.chosen.id,
            name: designer.chosen.label,
            graph: designer.chosen.graph,
          },
          'widget',
        )
      } else editors.open(name === 'material' ? 'material' : 'blueprint', e)
    } else setPanel(name)
  }
  const designer = useDesigner(interfaceMode, doc.level, change, openPanel, setPhone)
  const p = doc.level,
    e = p.entities.find((o) => o.id === doc.selected) ?? p.entities[0]!
  const prefabs = usePrefabs(id, doc, e, change, setDoc, fits, notify)
  const editors = useEditorTabs(doc, change, prefabs.publish)
  useEffect(() => {
    try {
      setPreviews(thumbnails())
    } catch {
      notify(t('studio.previewError'))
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
          notify(t('studio.saveError'))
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
  function change(level: Level, id = e.id, content: Content | undefined = doc.content) {
    if (!validLinks(level, content)) {
      notify('Unlink connected objects from this prefab first.')
      return
    }
    const next = pruneTextures(level, content)
    const keep = new Set(content?.items.map((a) => dependencies(a.payload).model))
    for (const entity of next.entities) keep.add(entity.model)
    const models = next.models?.filter((m) => keep.has(m.id)) ?? []
    for (const model of p.models ?? [])
      if (keep.has(model.id) && !models.some((m) => m.id === model.id)) models.push(model)
    if (!fits({ ...next, models })) {
      if (p.land) viewWorld.current?.landscape?.sync(p.land)
      notify('Package budget is full. This change was not saved.')
      return
    }
    commit({
      level: { ...next, models: models.length ? models : undefined },
      selected: id,
      version: 1,
      content,
    })
    return true
  }
  useEffect(() => {
    if (!interfaceMode && !p.carrier && !collapsed)
      document.getElementById('node-' + e.id)?.scrollIntoView({ block: 'nearest' })
  }, [e.id, phone, interfaceMode, collapsed, p.carrier])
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
      notify('Maximum of 20 models allowed.')
      return
    }
    const models =
      model && !(p.models ?? []).some((m) => m.id === model.id)
        ? [...(p.models ?? []), model]
        : p.models
    if (models && models.reduce((n, m) => n + m.data.length, 0) > 23 * 1024 * 1024) {
      notify('Total model package size is too large.')
      return
    }
    if (p.entities.length >= 120) {
      notify('Scene limit is 120 objects in this version.')
      return
    }
    layout.reveal('view')
    enlarge(false)
    const content = model
      ? record(doc.content ?? blank, o.name, snapshot(o, 'object'), null)
      : doc.content
    if (!change({ ...p, models, entities: [...p.entities, o] }, o.id, content)) return

    toggle(false)
    filter('')
    collapse(false)
    openPanel('')
    setPhone('')
  }
  function useContentItem(item: ContentItem, x?: number, z?: number, target = e) {
    try {
      if (item.payload.type === 'object') {
        const object = isClass(item)
          ? instantiate(item)
          : {
              ...item.payload.entity,
              id: crypto.randomUUID(),
              name: item.name,
              visible: true,
            }
        add(object.kind, x, z, object)
      } else {
        const next = applyItem(item, target, p)
        update(next)
        toggle(false)
        enlarge(false)
        setPhone('')
        notify(item.name + ' → ' + target.name)
      }
    } catch (err) {
      notify((err as Error).message)
    }
  }
  function dropAsset(id: string, x?: number, z?: number, target?: string | null) {
    const scene = id.startsWith('scene:') ? p.entities.find((o) => o.id === id.slice(6)) : undefined
    const item =
      scene && (scene.kind !== 'hero' || scene.model)
        ? {
            name: scene.name,
            id,
            parent: null,
            favorite: false,
            payload: snapshot(scene, 'object'),
          }
        : doc.content?.items.find((i) => i.id === id)
    if (!item) return
    const hit = p.entities.find((o) => o.id === target)
    if (item.payload.type !== 'object' && !hit) return notify('Drop onto an object in the scene.')
    useContentItem(item, x, z, hit)
  }
  function add(kind: Kind, x?: number, z?: number, copy?: Entity) {
    if (kind === 'hero' || (kind === 'model' && !copy)) return
    const n = p.entities.filter((ent) => ent.kind === kind).length
    const o = copy ? { ...copy, x: x ?? 0, z: z ?? 0 } : make(kind, x ?? 0, z ?? 0)
    if (copy && p.entities.some((ent) => ent.name === o.name))
      o.name = o.name.slice(0, 48) + ' ' + (n + 1)
    if (!copy && n) o.name += ' ' + (n + 1)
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
        name: e.name.slice(0, 50) + ' Copy',
        id: crypto.randomUUID(),
        x: e.x < 6 ? round(e.x + 1.6) : round(e.x - 1.6),
      })
  }
  function remove() {
    if (e.kind !== 'hero')
      change(
        {
          ...p,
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
      notify(game ? 'Game package exported.' : 'Project file downloaded.')
    } catch (err) {
      openPanel('')
      notify((err as Error).message)
    }
  }
  function switchProject(next: Source, nextId: string) {
    undo.current = []
    redo.current = []
    setFocus('')
    expand(false)
    editors.reset()
    setId(nextId)
    setDoc(next)
    design(false)
    openLand(!!next.level.land)
    applyBrush(defaultBrush)
    toggle(!!next.level.land)
    filter('')
    setPhone('')
    openPanel('')
    enlarge(false)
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
      if (editors.active) {
        if (ev.key === 'Escape') editors.home()
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
          ev.preventDefault()
          document
            .querySelector<HTMLButtonElement>('.editor-page[data-focused=true] button.primary')
            ?.click()
        }
        return
      }
      if (
        (ev.ctrlKey || ev.metaKey) &&
        ev.key.toLowerCase() === 'k' &&
        (!panel || panel === 'find')
      ) {
        ev.preventDefault()
        openPanel(panel ? '' : 'find')
        return
      }
      if (ev.key === 'Escape') {
        if (panel === 'find' || panel === 'layouts') {
          openPanel('')
          return
        }
        openPanel('')
        setPhone('')
        enlarge(false)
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
      else if (ev.key.toLowerCase() === 'f' && !p.carrier && !interfaceMode) {
        setFocus(crypto.randomUUID())
        setPhone('')
      } else if (ev.key === 'F5') {
        ev.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  function setTab(name: string) {
    setQuery('')
    if (name === 'content') enlarge(true)
    switchTab(name)
  }
  async function startTemplate(t: Template) {
    openPanel('loading')
    try {
      propose(source(await createScene(t)))
    } catch (error) {
      openPanel('')
      notify(String(error))
    }
  }
  const items = p.entities.filter((o) => matches(search, o.name))
  const showTemplates = () => {
    expand(false)
    if (p.carrier) {
      openPanel('newScene')
      return
    }
    design(false)
    openPanel('')
    layout.reveal('library')
    setTab('templates')
    setPhone('library')
  }

  function go(m: Mode) {
    expand(false)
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
    enlarge(false)
    layout.reveal(m === 'light' || m === 'terrain' ? 'inspector' : 'view')
    design(m === 'ui')
    if (m === 'terrain' && !p.land) {
      showTemplates()
      notify(t('studio.openTerrainHint'))
      return
    }
    openLand(m === 'terrain')
    toggle(m === 'terrain' || m === 'light')
    setPhone(
      m === 'scene' || (m === 'terrain' && phone === 'inspector' && landTab) ? '' : 'inspector',
    )
    requestAnimationFrame(() => document.querySelector('.inspector')?.scrollTo(0, 0))
  }
  function showProjects() {
    void drafts().then(list)
    confirmDelete('')
    openPanel('drafts')
  }
  function locate(id: string) {
    filter('')
    collapse(false)
    select(id)
    layout.reveal('view')
    setFocus(crypto.randomUUID())
    setPhone('')
  }
  function manageLayouts() {
    enlarge(false)
    expand(false)
    openPanel('layouts')
  }
  function commands(): Command[] {
    const list: Command[] = [
      { group: t('studio.group.project'), name: t('studio.play'), icon: Play, shortcut: 'F5', run },
      { group: t('studio.group.project'), name: t('studio.myProjects'), icon: HardDrive, run: showProjects },
      {
        group: t('studio.group.project'),
        name: t('studio.newProject'),
        tags: 'templates scenes xr',
        icon: FilePlus2,
        run: showTemplates,
      },
      {
        group: t('studio.group.project'),
        name: t('studio.openProject'),
        icon: FolderOpen,
        shortcut: 'Ctrl O',
        run: () => file.current?.click(),
      },
      {
        group: t('studio.group.project'),
        name: t('studio.saveProject'),
        icon: Save,
        shortcut: 'Ctrl S',
        run: () => download(),
      },
      {
        group: t('studio.group.project'),
        name: t('studio.export'),
        tags: 'package poygame export',
        icon: ArrowUpFromLine,
        run: () => openPanel('export'),
      },
    ]
    if (window.matchMedia('(min-width:851px)').matches)
      list.unshift({
        name: t('layout.manage'),
        tags: 'panel layout workspace',
        group: t('studio.group.studio'),
        icon: PanelsTopLeft,
        run: manageLayouts,
      })
    if (!p.carrier) {
      list.unshift(
        ...(Object.keys(modes) as Mode[]).map((m) => ({
          name: t(modes[m][0]),
          icon: modes[m][1],
          group: t('studio.group.mode'),
          run: () => go(m),
        })),
      )
      if (!interfaceMode) {
        list.unshift(
          {
            group: t('studio.group.scene'),
            name: t('studio.contentBrowser'),
            tags: 'content browser assets favorites',
            icon: FolderOpen,
            run: () => {
              layout.reveal('library')
              setTab('content')
              setPhone('library')
            },
          },
          {
            group: t('studio.group.scene'),
            name: t('studio.focusSelection'),
            icon: Focus,
            shortcut: 'F',
            run: () => locate(e.id),
          },
          { group: t('studio.group.scene'), name: t('studio.sceneKit'), icon: Grid2X2, run: () => openPanel('kit') },
          {
            group: t('studio.group.scene'),
            name: t('studio.importModel'),
            tags: 'glb obj fbx',
            icon: FileBox,
            run: () => modelFile.current?.click(),
          },
        )
        list.push(
          ...library.map((k) => ({
            name: t('studio.addSuffix', { name: t('kind.' + k, undefined, labels[k]) }),
            icon: icons[k],
            group: t('studio.group.library'),
            run: () => add(k),
          })),
        )
      }
      list.push(
        ...p.entities.map((o) => ({
          name: o.name,
          group: t('studio.group.goTo'),
          icon: icons[o.kind],
          run: () => locate(o.id),
        })),
      )
    }
    list.push(
      ...templates.map(([tpl, keyOrName, tags]) => ({
        name: t(keyOrName, undefined, keyOrName),
        tags,
        group: t('studio.group.template'),
        icon: PanelsTopLeft,
        run: () => startTemplate(tpl),
      })),
    )
    return list
  }
  return (
    <div
      className="studio"
      inert={playing}
      data-panel={phone}
      data-layout={layout.layout}
      data-gallery={!p.carrier && !interfaceMode && large}
    >
      <a className="skip-link" href="#main-viewport">
        {t('a11y.skipToViewport', undefined, 'Skip to 3D viewport')}
      </a>
      {editors.UI}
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
            title={saved ? t('studio.saved') : t('studio.saveUnavailable')}
            className="saved"
          >
            {saved ? <HardDrive /> : <X />}
          </span>
        </div>
        <div className="group center">
          <button
            title={t('studio.undo') + ' (Ctrl+Z)'}
            aria-label={t('studio.undo')}
            disabled={!undo.current.length}
            onClick={() => travel(true)}
          >
            <Undo2 />
          </button>
          <button
            title={t('studio.redo') + ' (Ctrl+Y)'}
            aria-label={t('studio.redo')}
            disabled={!redo.current.length}
            onClick={() => travel(false)}
          >
            <Redo2 />
          </button>
          <em />
          <button
            className="play-btn"
            title={t('studio.play') + ' (F5)'}
            onClick={run}
            aria-label={t('studio.play')}
          >
            <Play fill="currentColor" />
            <span>{t('studio.play')}</span>
          </button>
        </div>
        <div className="group right">
          <LanguagePicker compact />
          <button
            className="quick-open"
            title={t('studio.quickFind') + ' (Ctrl+K)'}
            aria-label={t('studio.quickFind')}
            aria-keyshortcuts="Control+k Meta+k"
            onClick={() => openPanel('find')}
          >
            <Search />
            <span>{t('studio.quickFind')}</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            className="open-file"
            title={t('studio.openProject')}
            aria-label={t('studio.openProject')}
            onClick={() => file.current?.click()}
          >
            <FolderOpen />
          </button>
          <button
            title={t('studio.saveProject')}
            aria-label={t('studio.saveProject')}
            onClick={() => void download()}
          >
            <Save />
            <span>{t('studio.save')}</span>
          </button>
          <em />
          <button
            className="primary"
            aria-label={t('studio.export')}
            onClick={() => openPanel('export')}
          >
            <ArrowUpFromLine />
            <span>{t('studio.export')}</span>
          </button>
        </div>
        <input
          hidden
          ref={file}
          type="file"
          accept=".poyproj"
          aria-label={t('studio.projectFile')}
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
      {p.carrier ? (
        <Hangar
          workspace={deckLayout}
          manage={manageLayouts}
          templates={showTemplates}
          config={p.carrier}
          apply={(carrier) => change({ ...p, carrier })}
          playing={playing}
          run={run}
        />
      ) : (
        <>
          <Workbar
            {...layout}
            manage={manageLayouts}
            change={(v) => {
              enlarge(false)
              layout.change(v)
            }}
            active={
              editors.active.includes('blueprint')
                ? 'behavior'
                : interfaceMode
                  ? 'ui'
                  : world
                    ? landTab && p.land
                      ? 'terrain'
                      : 'light'
                    : 'scene'
            }
            go={go}
          />
          <Dock
            data={layout.data}
            update={layout.update}
            designer={interfaceMode}
            large={large}
            shrink={() => enlarge(false)}
          >
            {interfaceMode ? (
              designer.tree
            ) : (
              <aside className="tree panel">
                <div className="panelhead">
                  <h2>
                    <Layers3 />
                    {t('studio.scene')}
                  </h2>
                  <button
                    title={t('studio.addObject')}
                    aria-label={t('studio.addObject')}
                    onClick={() => openPanel('add')}
                  >
                    <Plus />
                  </button>
                </div>
                <FilterField placeholder={t('studio.searchScene')} value={search} update={filter} />
                <button className="root" onClick={() => collapse(!collapsed)}>
                  {collapsed ? <ChevronRight /> : <ChevronDown />}
                  <Globe2 />
                  {t('studio.mainScene')}<small>{p.entities.length}</small>
                </button>
                <div className="nodes">
                  {(!collapsed || search) &&
                    items.map((o) => {
                      const Icon = o.prefab ? Boxes : icons[o.kind]
                      return (
                        <div
                          className={
                            'node ' +
                            (o.id === e.id ? 'selected ' : '') +
                            (o.visible ? '' : 'hidden')
                          }
                          key={o.id}
                          id={'node-' + o.id}
                          onDragOver={(ev) => {
                            if (ev.dataTransfer.types.includes(dragKey)) ev.preventDefault()
                          }}
                          onDrop={(ev) => {
                            ev.preventDefault()
                            dropAsset(ev.dataTransfer.getData(dragKey), undefined, undefined, o.id)
                          }}
                        >
                          <button
                            onClick={() => {
                              select(o.id)
                              setPhone('')
                            }}
                            onDoubleClick={() => setFocus(crypto.randomUUID())}
                            title={o.name}
                          >
                            <Icon className={o.prefab ? 'pf-node' : 'ic-' + o.kind} />
                            <span>{o.name}</span>
                          </button>
                          <button
                            aria-label={(o.visible ? 'Hide ' : 'Show ') + o.name}
                            onClick={() => update({ ...o, visible: !o.visible })}
                          >
                            {o.visible ? <Eye /> : <EyeOff />}
                          </button>
                        </div>
                      )
                    })}
                  {!items.length && <p>No results found.</p>}
                </div>
              </aside>
            )}
            <Viewport
              previewHud={interfaceMode ? designer.board : null}
              xrPreview={xrPreview}
              cycleXrPreview={() =>
                setXrPreview((m) => (m === 'off' ? 'vr' : m === 'vr' ? 'ar' : 'off'))
              }
              instance={viewWorld}
              key={id}
              level={p}
              selected={e.id}
              paused={playing || !!editors.active}
              brush={world && landTab && p.land ? brush : undefined}
              sculpt={(land) => change({ ...p, land })}
              exitBrush={() => {
                toggle(false)
                openLand(false)
              }}
              choose={(id) => {
                filter('')
                collapse(false)
                select(id)
              }}
              change={update}
              drop={add}
              dropAsset={dropAsset}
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
                prefabTools={
                  <PrefabTools
                    open={editors.item}
                    library={prefabs}
                    entity={e}
                    level={p}
                    set={update}
                  />
                }
                playing={playing}
                instance={viewWorld}
                level={p}
                e={e}
                graph={() => openPanel('graph')}
                materialTab={() => openPanel('material')}
                thumb={previews[e.kind]}
                world={world}
                xrPreview={xrPreview}
                setXrPreview={setXrPreview}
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
              <section
                data-catalog={tab === 'content'}
                className={'library panel browser' + (large ? ' large' : '')}
              >
                <div className="shelfbar">
                  <div className="tabs">
                    <button
                      className="content-tab"
                      aria-label={t('studio.contentBrowser')}
                      title={t('studio.contentBrowser')}
                      aria-pressed={tab === 'content'}
                      onClick={() => setTab('content')}
                    >
                      <FolderOpen />
                      <span>{t('studio.contentBrowser')}</span>
                    </button>
                    <button aria-pressed={tab === 'objects'} onClick={() => setTab('objects')}>
                      <Boxes />
                      {t('studio.objects')}
                    </button>
                    <button
                      title={t('studio.sceneKit')}
                      aria-label={t('studio.sceneKit')}
                      onClick={() => openPanel('kit')}
                    >
                      <Grid2X2 />
                      {t('studio.sceneKit')}
                    </button>
                    <button aria-pressed={tab === 'templates'} onClick={() => setTab('templates')}>
                      <PanelsTopLeft />
                      {t('studio.templates')}
                    </button>
                  </div>
                  <input
                    hidden
                    ref={modelFile}
                    aria-label="3D model file"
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
                          entity.name +
                            ' · ' +
                            Math.round(triangles).toLocaleString() +
                            ' triangles',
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
                    aria-label="Import model"
                    title="Import FBX, GLB, or OBJ file"
                    onClick={() => modelFile.current?.click()}
                  >
                    <FileBox />
                    <span>Import Model</span>
                  </button>
                  <FilterField
                    placeholder={
                      tab === 'content'
                        ? 'Search assets'
                        : tab === 'objects'
                          ? 'Search objects'
                          : 'Search templates'
                    }
                    value={query}
                    update={setQuery}
                  />
                  <button
                    className="scroll-shelf"
                    aria-label="Scroll left"
                    onClick={() => shelf.current?.scrollBy({ left: -310, behavior: 'smooth' })}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    className="scroll-shelf"
                    aria-label="Scroll right"
                    onClick={() => shelf.current?.scrollBy({ left: 310, behavior: 'smooth' })}
                  >
                    <ChevronRight />
                  </button>
                  <button
                    className="resize-shelf"
                    title={large ? 'Collapse library' : 'Expand library'}
                    aria-expanded={large}
                    onClick={() => enlarge(!large)}
                  >
                    {large ? <ChevronsDown /> : <ChevronsUp />}
                  </button>
                  <button
                    className="dismiss-shelf"
                    aria-label="Close library"
                    onClick={() => setPhone('')}
                  >
                    <X />
                  </button>
                </div>
                {tab === 'content' ? (
                  <ContentBrowser
                    key={id}
                    level={p}
                    content={doc.content ?? blank}
                    query={query}
                    reset={() => setQuery('')}
                    entity={e}
                    change={(content, level = p) => change(level, e.id, content)}
                    createPrefab={prefabs.create}
                    editItem={editors.item}
                    useItem={useContentItem}
                    notify={notify}
                  />
                ) : (
                  <div
                    key={tab + query}
                    ref={shelf}
                    className={tab === 'objects' ? 'shelf' : 'shelf scenes'}
                  >
                    {tab === 'objects' ? (
                      library
                        .filter((k) => matches(query, labels[k]))
                        .map((k) => (
                          <button
                            className="tile"
                            key={k}
                            draggable
                            onDragStart={(ev) => {
                              ev.dataTransfer.setData('poyraz', k)
                              if (large) requestAnimationFrame(() => enlarge(false))
                            }}
                            onClick={() => add(k)}
                            title={'Add ' + labels[k]}
                          >
                            <img draggable={false} alt="" src={previews[k]} />
                            <span>{labels[k]}</span>
                          </button>
                        ))
                    ) : (
                      <SceneCards query={query} choose={startTemplate} />
                    )}
                  </div>
                )}
              </section>
            )}
          </Dock>
          <div className="phonebar">
            {[
              ['tree', interfaceMode ? 'Layers' : 'Scene'],
              ['library', interfaceMode ? 'Components' : 'Objects'],
              ['inspector', 'Properties'],
            ].map(([id, name]) => (
              <button
                key={id}
                aria-pressed={phone === id}
                onClick={() => setPhone(phone === id ? '' : id!)}
              >
                {id === 'tree' ? <Layers3 /> : id === 'library' ? <Boxes /> : <SlidersHorizontal />}
                {name}
              </button>
            ))}
          </div>
        </>
      )}
      {panel === 'layouts' ? (
        <LayoutManager workspace={layout} close={() => openPanel('')} />
      ) : panel === 'find' ? (
        <QuickFind commands={commands()} close={() => openPanel('')} />
      ) : (
        panel && (
          <div
            className="shade"
            onPointerDown={(ev) => {
              if (ev.target === ev.currentTarget) openPanel('')
            }}
          >
            {panel === 'project' ? (
              <div className="menu">
                <button onClick={showProjects}>
                  <HardDrive />
                  {t('studio.myProjects')}
                </button>
                <button onClick={() => openPanel('name')}>
                  <Settings />
                  Rename project
                </button>
                <button onClick={showTemplates}>
                  <FilePlus2 />
                  {t('studio.newProject')}
                </button>
                <button
                  onClick={() => {
                    openPanel('')
                    file.current?.click()
                  }}
                >
                  <FolderOpen />
                  {t('studio.openProject')}
                </button>
                <button onClick={() => void download()}>
                  <Download />
                  {t('studio.saveProject')}
                </button>
                <button onClick={() => window.open('?player', '_blank', 'noopener')}>
                  <Gamepad2 />
                  Poyraz Arcade
                </button>
              </div>
            ) : (
              <div role="dialog" className="modal">
                <button className="close" aria-label="Close" onClick={() => openPanel('')}>
                  <X />
                </button>
                {panel === 'newScene' && (
                  <>
                    <h2>{t('studio.newProject')}</h2>
                    <div className="scene-gallery">
                      <SceneCards query="" choose={startTemplate} />
                    </div>
                  </>
                )}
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
                {panel === 'loading' && <h2>Preparing…</h2>}
                {panel === 'drafts' && (
                  <>
                    <h2>My Projects</h2>
                    <p>
                      Local projects stored in this browser. Download with Save to transfer to
                      another device.
                    </p>
                    {listing.map((row) => (
                      <div className="draft" key={row.id}>
                        <button
                          onClick={() => switchProject(row.doc, row.id)}
                          disabled={id === row.id}
                        >
                          <strong>{row.doc.level.name}</strong>
                          <small>
                            {id === row.id ? 'Open · ' : ''}
                            {new Date(row.modified).toLocaleString(locale)}
                          </small>
                        </button>
                        {row.id !== id && (
                          <button
                            title="Delete local project"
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
                            {deleting === row.id ? 'Delete?' : <Trash2 />}
                          </button>
                        )}
                      </div>
                    ))}
                    <button className="primary" onClick={showTemplates}>
                      <Plus />
                      New Project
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
                    <h2>Project Name</h2>
                    <input name="name" autoFocus maxLength={56} required defaultValue={p.name} />
                    <button className="primary">
                      <Check />
                      Apply
                    </button>
                  </form>
                )}
                {panel === 'add' && (
                  <>
                    <h2>Add Object</h2>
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
                    <h2>Export Game Package</h2>
                    <p>{p.name}.poygame</p>
                    <p>
                      Download the playable package for Web, iOS, Android, and WebXR (AR/VR) in
                      Poyraz Arcade. Save the .poyproj file separately to continue editing later.
                    </p>
                    <button className="primary" onClick={() => void download(true)}>
                      <Download />
                      Download Package
                    </button>
                    <button onClick={() => window.open('?player', '_blank', 'noopener')}>
                      Open Poyraz Arcade
                    </button>
                  </>
                )}
                {panel === 'replace' && pending && (
                  <>
                    <h2>Open {pending.level.name}?</h2>
                    <p>
                      {saved
                        ? 'A separate project will be created. You can return to the current draft from My Projects.'
                        : 'Local storage is full or unavailable. Save the current project first.'}
                    </p>
                    <button
                      className="primary"
                      onClick={() => {
                        switchProject(pending, crypto.randomUUID())
                      }}
                    >
                      Open Project
                    </button>
                    <button onClick={() => void download()}>Save Current Project</button>
                  </>
                )}
              </div>
            )}
          </div>
        )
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
