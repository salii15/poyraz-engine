import { useEffect, useRef, useState } from 'react'
import { dragKey } from './contentIO'
import { LandMap } from './landMap'
import type { ReactNode } from 'react'
import { useLandPointer } from './landPointer'
import { tools, type Brush } from '@platform/runtime/brush'
import type { Land } from '@platform/runtime/land'
import { Engine, releaseTree } from '@platform/engine'
import { asset, initialCamera, World } from '@platform/runtime/world'
import { type Kind, type Entity, type Level, labels } from '@platform/runtime/format'
import { make } from '@platform/runtime/presets'
import * as T from 'three'
import {
  Activity,
  Magnet,
  MousePointer2,
  Move,
  RotateCw,
  Scaling,
  Focus,
  Maximize,
  Minimize,
  Orbit,
  Mouse,
  Box,
  Glasses,
} from 'lucide-react'
import type { XRPreviewMode } from '@platform/engine/xr'
import { useI18n } from './i18n'

// Each catalogue tile is rendered from the same mesh that the game uses.
export function thumbnails() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(176, 132)
  const scene = new T.Scene()
  const sun = new T.DirectionalLight('#fff1da', 2.3)
  sun.position.set(-3, 6, 5)
  scene.add(new T.HemisphereLight('#ffffff', '#ffe1cf', 1.77), sun)
  const camera = new T.OrthographicCamera(-1.33, 1.33, 1, -1, 0.1, 60)
  const result: Partial<Record<Kind, string>> = {}
  for (const kind of Object.keys(labels) as Kind[]) {
    if (kind === 'model') continue
    const obj = asset(make(kind), 'forest')
    const box = new T.Box3().setFromObject(obj)
    const size = box.getSize(new T.Vector3())
    const center = box.getCenter(new T.Vector3())
    camera.position.set(3, 2.8, 8).add(center)
    camera.lookAt(center)
    camera.zoom = 1.69 / Math.max(size.y + size.z * 0.21, size.x * 0.88 + size.z * 0.24)
    camera.updateProjectionMatrix()
    scene.add(obj)
    renderer.render(scene, camera)
    result[kind] = renderer.domElement.toDataURL()
    obj.removeFromParent()
    releaseTree(obj)
  }
  renderer.dispose()
  renderer.forceContextLoss()
  return result
}

const modes = {
  select: [MousePointer2, 'viewport.select'],
  move: [Move, 'viewport.move'],
  rotate: [RotateCw, 'viewport.rotate'],
  size: [Scaling, 'viewport.scale'],
} as const
type Mode = keyof typeof modes
const clamp = T.MathUtils.clamp
export const round = (v: number) => Math.round(v * 100) / 100
type Props = {
  previewHud?: ReactNode
  xrPreview?: XRPreviewMode
  cycleXrPreview?: () => void
  brush?: Brush
  sculpt: (land: Land) => void
  exitBrush: () => void
  instance: { current: World | null }
  level: Level
  selected: string
  paused: boolean
  choose: (id: string) => void
  change: (e: Entity) => void
  dropAsset: (id: string, x?: number, z?: number, hit?: string | null) => void
  drop: (k: Kind, x: number, z: number) => void
  focus: string
  expanded: boolean
  expand: () => void
}
export function Viewport(props: Props) {
  const { t, locale } = useI18n()
  const canvas = useRef<HTMLCanvasElement>(null)
  const runtime = useRef<{ world: World; engine: Engine } | null>(null)
  const terrainInput = useLandPointer(props.instance, props.brush, props.level.land, props.sculpt)
  const live = useRef(props)
  live.current = props
  const [snap, setSnap] = useState(false)
  const [mode, setMode] = useState<Mode>('select')
  const [error, setError] = useState('')
  const [meter, showMeter] = useState(false)
  const [sample, sampleFrame] = useState({
    main: 0,
    shadows: 0,
    calls: 0,
    depthCalls: 0,
    count: 0,
    tier: 0,
    levels: [0, 0, 0],
    proxy: 0,
  })
  const [preview, setPreview] = useState(false)
  const [fps, setFps] = useState(0)
  const gesture = useRef<{
    x: number
    y: number
    ent: Entity
    next?: Entity
    tool: Mode
    offset: T.Vector3
    pointer: number
  } | null>(null)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target instanceof HTMLElement && e.target.closest('input,select,textarea,dialog')) ||
        e.ctrlKey ||
        e.metaKey ||
        live.current.paused
      )
        return
      const k = ({ q: 'select', w: 'move', e: 'rotate', r: 'size' } as Record<string, Mode>)[
        e.key.toLowerCase()
      ]
      if (k) {
        if (live.current.brush) live.current.exitBrush()
        setMode(k)
      }
    }
    try {
      const world = new World(live.current.level, true)
      world.onError = setError
      const engine = new Engine(canvas.current!, world, {
        stats: (s) => {
          setFps(s.fps)
          const detail = world.details.get(world.selected)
          const shadows = world.meter.triangles
          sampleFrame({
            main: s.triangles - shadows,
            shadows,
            calls: s.calls - world.meter.calls,
            depthCalls: world.meter.calls,
            count: [...world.details.values()].filter((d) => d.proxyCount).length,
            tier: detail?.active ?? 0,
            levels: detail?.counts ?? [0, 0, 0],
            proxy: detail?.proxyCount ?? 0,
          })
        },
        error: (e) => setError(String(e)),
      })
      runtime.current = { world, engine }
      props.instance.current = world
      void engine.start()
      window.addEventListener('keydown', key)
      return () => {
        props.instance.current = null
        runtime.current = null
        engine.dispose()
        window.removeEventListener('keydown', key)
      }
    } catch (e) {
      setError(String(e))
    }
  }, [])
  useEffect(
    () => runtime.current?.world.sync(props.level, props.selected),
    [props.level, props.selected],
  )
  useEffect(() => runtime.current?.engine.refreshSize(), [props.level.graphics?.profile])
  useEffect(() => runtime.current?.engine.setPaused(props.paused), [props.paused])
  useEffect(() => {
    const w = runtime.current?.world
    const target = live.current.level.entities.find((e) => e.id === live.current.selected)
    if (w && props.focus && target)
      w.view = { ...initialCamera(), x: target.x, z: target.z, zoom: 2.25 }
  }, [props.focus])
  const bound = props.level.land ? props.level.land.size / 2 - 1 : 8
  const limit = props.level.coast ? 80 : bound
  function finish(cancel = false) {
    const w = runtime.current?.world
    if (!w) return
    const g = gesture.current
    if (g?.next && !cancel) props.change(g.next)
    else if (g) w.place(g.ent)
    gesture.current = null
    w.dragBlocked = false
  }
  return (
    <section
      id="main-viewport"
      tabIndex={-1}
      aria-label={t('viewport.aria')}
      className={'viewport' + (props.expanded ? ' expanded' : '')}
    >
      {props.previewHud}
      {props.xrPreview && props.xrPreview !== 'off' && (
        <div className={'xr-overlay ' + props.xrPreview} aria-hidden="true">
          <div className="xr-overlay-badge">
            {props.xrPreview === 'vr' ? t('xr.previewStereo') : t('xr.previewAR')}
            {props.level.xr?.enabled ? ` · ${props.level.xr.worldScale.toFixed(2)}x` : ''}
          </div>
        </div>
      )}
      <canvas
        ref={canvas}
        {...terrainInput}
        aria-label={t('viewport.aria')}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const w = runtime.current?.world,
            k = e.dataTransfer.getData('poyraz') as Kind
          if (!w) return
          const ray = w.ray(e.currentTarget, e.clientX, e.clientY)
          const p = w.ground(ray)
          const item = e.dataTransfer.getData(dragKey)
          const quant = snap || e.shiftKey ? Math.round : round
          const x = p ? clamp(quant(p.x), -bound, bound) : undefined
          const z = p ? clamp(quant(p.z), -limit, limit) : undefined
          if (item) props.dropAsset(item, x, z, w.pick(ray))
          else if (p && Object.hasOwn(labels, k)) props.drop(k, x!, z!)
        }}
        onPointerDown={(e) => {
          const w = runtime.current?.world
          if (!w || props.brush || e.button !== 0) return
          if (gesture.current) {
            finish(true)
            return
          }
          const ray = w.ray(e.currentTarget, e.clientX, e.clientY)
          const hit = w.pick(ray)
          const ent = props.level.entities.find((o) => o.id === hit)
          if (!ent) return
          const offset = w.ground(ray, ent.y)
          if (!offset) return
          offset.x -= ent.x
          offset.z -= ent.z
          props.choose(ent.id)
          w.dragBlocked = true
          gesture.current = {
            x: e.clientX,
            y: e.clientY,
            ent,
            tool: mode,
            offset,
            pointer: e.pointerId,
          }
        }}
        onPointerMove={(e) => {
          const g = gesture.current,
            w = runtime.current?.world
          if (!g || g.pointer !== e.pointerId || !w) return
          const delta = e.clientX - g.x
          if (Math.hypot(delta, e.clientY - g.y) < 4) return
          const next = { ...g.ent }
          const quant = (value: number, step = 1) =>
            round(snap || e.shiftKey ? Math.round(value / step) * step : value)
          if (g.tool === 'rotate') next.yaw = quant(next.yaw + delta, 15) % 360
          else if (g.tool === 'size')
            next.scale = clamp(quant(next.scale + delta * 0.013, 0.1), 0.3, 3)
          else {
            const p = w.ground(w.ray(e.currentTarget, e.clientX, e.clientY), next.y)
            if (!p) return
            next.x = clamp(quant(p.x - g.offset.x), -bound, bound)
            next.z = clamp(quant(p.z - g.offset.z), -limit, limit)
          }
          g.next = next
          w.place(next)
        }}
        onPointerUp={() => finish()}
        onPointerCancel={() => finish(true)}
      />
      {error && <div role="alert">{error}</div>}
      <div className="tools3d">
        {(Object.keys(modes) as Mode[]).map((k) => {
          const [Icon, key] = modes[k]
          const label = t(key)
          return (
            <button
              key={k}
              title={label}
              aria-label={label}
              aria-pressed={!props.brush && mode === k}
              onClick={() => {
                if (props.brush) props.exitBrush()
                setMode(k)
              }}
            >
              <Icon size={17} />
              <span>{label.split(' ')[0]}</span>
            </button>
          )
        })}
        <em />
        <button
          aria-label={t('viewport.snap')}
          title={t('viewport.snap.tip')}
          aria-pressed={snap}
          onClick={() => setSnap(!snap)}
        >
          <Magnet />
        </button>
        <button
          title={t('viewport.perf')}
          aria-label={t('viewport.perf')}
          aria-pressed={meter}
          onClick={() => {
            showMeter(!meter)
            setPreview(false)
            if (runtime.current) runtime.current.world.previewProxies = false
          }}
        >
          <Activity size={17} />
        </button>
        {props.cycleXrPreview && (
          <button
            title={t('xr.previewMode')}
            aria-label={t('xr.previewMode')}
            aria-pressed={!!props.xrPreview && props.xrPreview !== 'off'}
            onClick={props.cycleXrPreview}
          >
            <Glasses size={17} />
          </button>
        )}
        <button
          title={t('viewport.resetCam')}
          aria-label={t('viewport.resetCam')}
          onClick={() => {
            if (runtime.current) runtime.current.world.view = initialCamera()
          }}
        >
          <Focus size={18} />
        </button>
      </div>
      <button
        className="expand"
        title={props.expanded ? t('viewport.collapse') : t('viewport.expand')}
        aria-label={props.expanded ? t('viewport.collapse') : t('viewport.expand')}
        onClick={props.expand}
      >
        {props.expanded ? <Minimize /> : <Maximize />}
      </button>
      {meter && (
        <div className="render-meter">
          {runtime.current?.world.landscape &&
            (() => {
              const s = runtime.current.world.landscape.stats
              return (
                <small data-land={s.active}>
                  {t('viewport.terrainChunks', { active: s.active, total: s.total })}
                  <br />
                  {t('viewport.terrainStats', {
                    triangles: s.geometry.toLocaleString(locale),
                    instances: s.instances.toLocaleString(locale),
                  })}
                </small>
              )
            })()}
          <strong>{t('viewport.renderAnalysis', { fps })}</strong>
          <div>
            <span>{t('viewport.pass')}</span>
            <span>{t('viewport.triangles')}</span>
            <span>{t('viewport.draws')}</span>
            <span>{t('viewport.camera')}</span>
            <b data-main={sample.main}>{sample.main.toLocaleString(locale)}</b>
            <b>{sample.calls}</b>
            <span>{t('viewport.shadow')}</span>
            <b data-shadow={sample.shadows}>{sample.shadows.toLocaleString(locale)}</b>
            <b>{sample.depthCalls}</b>
          </div>
          <small>{t('viewport.selectedLod', { tier: sample.tier })}</small>
          <div>
            {sample.levels.map((n, i) => (
              <b key={i} data-active={sample.tier === i}>
                L{i} · {n}
              </b>
            ))}
          </div>
          <span>
            {t('viewport.proxy', {
              value: sample.proxy
                ? `${sample.proxy} ${t('viewport.triangles').toLowerCase()}`
                : t('viewport.none'),
            })}
          </span>
          <label>
            <input
              type="checkbox"
              checked={preview}
              onChange={(ev) => {
                setPreview(ev.target.checked)
                if (runtime.current) runtime.current.world.previewProxies = ev.target.checked
              }}
            />{' '}
            {t('viewport.showProxies', { count: sample.count })}
          </label>
        </div>
      )}
      {props.level.land && !meter && <LandMap land={props.level.land} world={props.instance} />}
      <div className="scene-status">
        <Box size={14} />
        {props.level.xr?.enabled ? '3D · XR' : '3D'} <i /> <b />
        {fps || '–'} FPS
      </div>
      {props.brush ? (
        <div className="land-active">
          <b>{tools[props.brush.mode]}</b> ·{' '}
          {props.brush.mode === 'path' ? t('viewport.clickDrag') : props.brush.radius + ' m'}
        </div>
      ) : (
        <div className="tips">
          {snap ? (
            <>
              <Magnet />
              {t('viewport.snapValues')}
            </>
          ) : (
            <>
              <Orbit size={15} /> {t('viewport.dragOrbit')}
            </>
          )}{' '}
          <span />
          <Mouse size={14} /> {t('viewport.scrollZoom')}
        </div>
      )}
    </section>
  )
}
