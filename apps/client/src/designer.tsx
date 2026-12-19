import { useState, useRef, useLayoutEffect, type PointerEvent as PE } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Gauge,
  BoxSelect,
  PanelTop,
  Backpack,
  MousePointerClick,
  HeartPulse,
  Gem,
  Text,
  Menu,
  Monitor,
  Smartphone,
  Grid3X3,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Workflow,
  Layers3,
  Plus,
} from 'lucide-react'
import {
  widget,
  dashboard,
  dashboards,
  dial,
  meters,
  instruments,
  symbolNames,
  type SymbolKey,
  type Meter,
  widgetKit,
  menuDefaults,
  interactive,
  themesUI,
  widgetNames,
  type WidgetKind,
  type Widget,
} from '@platform/runtime/widgets'
import type { Level } from '@platform/runtime/format'
import type { Graph } from '@platform/runtime/graph'
import { symbols } from './symbols'
import { Face, placement } from './widgets'
import { HudPreview } from './workbench'
import './designer.css'

const icons = {
  health: HeartPulse,
  button: MousePointerClick,
  inventory: Backpack,
  menu: Menu,
  score: Gem,
  panel: PanelTop,
  text: Text,
  icon: Compass,
  gauge: Gauge,
}
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const round = (v: number) => Math.round(v * 10) / 10
const minimum = (w: Widget) =>
  w.kind === 'inventory'
    ? ([180, 70] as const)
    : w.kind === 'health'
      ? ([145, 46] as const)
      : ([80, 36] as const)

export function useDesigner(
  active: boolean,
  level: Level,
  edit: (l: Level) => void,
  open: (name: string) => void,
  phone: (id: string) => void,
) {
  const widgets = level.widgets ?? []
  const [id, select] = useState('')
  const strip = useRef<HTMLDivElement>(null)
  const [shelf, showShelf] = useState('components')
  const [search, filter] = useState('')
  const [grid, snap] = useState(true)
  const [mobile, portrait] = useState(false)
  const [draft, preview] = useState<Widget>()
  const chosen = widgets.find((w) => w.id === id)
  const replace = (list: Widget[]) => edit({ ...level, widgets: list })
  function patch(values: Partial<Widget>) {
    if (chosen) replace(widgets.map((w) => (w === chosen ? { ...w, ...values } : w)))
  }
  const remove = () => {
    if (chosen) {
      replace(widgets.filter((w) => w !== chosen))
      select('')
    }
  }
  const add = (w: Widget) => {
    if (widgets.length >= 32) return
    replace([...widgets, w])
    select(w.id)
    phone('')
  }
  const duplicate = () => {
    if (chosen)
      add({
        ...chosen,
        id: crypto.randomUUID(),
        menu: chosen.menu ? { ...chosen.menu, start: false } : undefined,
        x: (chosen.x + 5) % 100,
        y: (chosen.y + 7) % 100,
      })
  }
  function shift(n: number) {
    if (!chosen) return
    const next = widgets.filter((w) => w !== chosen)
    next.splice(clamp(widgets.indexOf(chosen) + n, 0, next.length), 0, chosen)
    replace(next)
  }
  const viewport = useRef<HTMLDivElement>(null),
    area = useRef<HTMLDivElement>(null)
  const [factor, scale] = useState(0.5)
  const width = mobile ? 390 : 1280,
    height = mobile ? 844 : 720
  useLayoutEffect(() => {
    const el = viewport.current
    if (!el) return
    const observer = new ResizeObserver(() =>
      scale(Math.min((el.clientWidth - 24) / width, (el.clientHeight - 24) / height)),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [mobile, active, level.name, open])
  function drag(e: PE, w: Widget, action: 'add' | 'move' | 'size') {
    if (e.button !== 0 || !area.current) return
    e.preventDefault()
    e.stopPropagation()
    const target = e.currentTarget,
      rect = area.current.getBoundingClientRect(),
      pointer = e.pointerId
    target.setPointerCapture(pointer)
    if (action !== 'add') select(w.id)
    const startX = e.clientX,
      startY = e.clientY
    const W = area.current.clientWidth,
      H = area.current.clientHeight
    const quant = (v: number) => (grid ? Math.round(v / 8) * 8 : Math.round(v))
    const inside = (p: PointerEvent) =>
      p.clientX >= rect.left &&
      p.clientX <= rect.right &&
      p.clientY >= rect.top &&
      p.clientY <= rect.bottom
    function compute(p: PointerEvent) {
      const dx = (p.clientX - startX) / factor,
        dy = (p.clientY - startY) / factor
      const visibleWidth = (size: number) =>
        Math.min(
          size,
          W <= 500 && ['health', 'inventory', 'menu', 'button'].includes(w.kind) ? W * 0.46 : W,
        )
      const left = ((W - visibleWidth(w.w)) * w.x) / 100,
        top = ((H - w.h) * w.y) / 100
      const [minW, minH] = minimum(w)
      const nw =
        action === 'size' ? clamp(quant(w.w + dx), minW, Math.min(640, Math.floor(W - left))) : w.w
      const nh =
        action === 'size' ? clamp(quant(w.h + dy), minH, Math.min(360, Math.floor(H - top))) : w.h
      const x =
        action === 'add'
          ? (p.clientX - rect.left) / factor - visibleWidth(nw) / 2
          : action === 'size'
            ? left
            : left + dx
      const y =
        action === 'add'
          ? (p.clientY - rect.top) / factor - nh / 2
          : action === 'size'
            ? top
            : top + dy
      return {
        ...w,
        w: nw,
        h: nh,
        x: clamp(round((100 * quant(x)) / Math.max(1, W - visibleWidth(nw))), 0, 100),
        y: clamp(round((100 * quant(y)) / Math.max(1, H - nh)), 0, 100),
      }
    }
    function move(p: PointerEvent) {
      if (p.pointerId === pointer) preview(action === 'add' && !inside(p) ? undefined : compute(p))
    }
    function end(p: PointerEvent) {
      if (p.pointerId !== pointer) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      preview(undefined)
      if (p.type !== 'pointerup' || !area.current) return
      const tapped = Math.hypot(p.clientX - startX, p.clientY - startY) < 4
      if (action === 'add') {
        if (tapped) add(w)
        else if (inside(p)) add(compute(p))
      } else if (!tapped) replace(widgets.map((v) => (v === w ? compute(p) : v)))
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }
  const board = (
    <div className="design-stage">
      <div className="design-toolbar">
        <button title="Masaüstü önizleme" aria-pressed={!mobile} onClick={() => portrait(false)}>
          <Monitor /> 1280 × 720
        </button>
        <button title="Telefon önizleme" aria-pressed={mobile} onClick={() => portrait(true)}>
          <Smartphone /> 390 × 844
        </button>
        <button aria-pressed={grid} title="Izgaraya yakala" onClick={() => snap(!grid)}>
          <Grid3X3 /> 8 px
        </button>
      </div>
      <div className="design-view" ref={viewport}>
        <div
          className="design-frame"
          style={{ width, height, transform: 'translate(-50%,-50%) scale(' + factor + ')' }}
        >
          <HudPreview level={level} />
          <div
            ref={area}
            data-grid={grid}
            className="design-area"
            style={{ bottom: mobile ? 168 : 92, left: mobile ? 10 : 16, right: mobile ? 10 : 16 }}
            onPointerDown={() => select('')}
          >
            {[...widgets, ...(draft && !widgets.find((w) => w.id === draft.id) ? [draft] : [])].map(
              (source) => {
                const w = draft?.id === source.id ? draft : source
                return (
                  <div
                    key={w.id}
                    className="ui-place widget-placement"
                    style={placement(w)}
                    data-selected={id === w.id || draft?.id === w.id}
                    aria-label={widgetNames[w.kind] + ' yerleşimi'}
                    onPointerDown={(e) => drag(e, source, 'move')}
                    onDoubleClick={() => {
                      select(w.id)
                      phone('inspector')
                    }}
                  >
                    <Face w={w} preview />
                    {id === w.id && (
                      <span
                        title="Boyutlandır"
                        className="design-grip"
                        onPointerDown={(e) => drag(e, source, 'size')}
                      />
                    )}
                  </div>
                )
              },
            )}
          </div>
        </div>
      </div>
    </div>
  )
  const library = (
    <section className="library panel widget-library">
      <div className="shelfbar">
        <button
          aria-label="Temel bileşenler"
          aria-pressed={shelf === 'components'}
          onClick={() => showShelf('components')}
        >
          <BoxSelect />
          Bileşenler
        </button>
        <button aria-pressed={shelf === 'icons'} onClick={() => showShelf('icons')}>
          İkonlar
        </button>
        <button aria-pressed={shelf === 'hud'} onClick={() => showShelf('hud')}>
          HUD
        </button>
        {shelf === 'icons' && (
          <input
            className="symbol-filter"
            aria-label="İkon ara"
            placeholder="İkon ara"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
        )}
        <button
          className="strip-prev"
          aria-label="Önceki bileşenler"
          onClick={() => strip.current?.scrollBy({ left: -285, behavior: 'smooth' })}
        >
          <ChevronLeft />
        </button>
        <button
          className="strip-next"
          aria-label="Sonraki bileşenler"
          onClick={() => strip.current?.scrollBy({ left: 285, behavior: 'smooth' })}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="shelf" ref={strip} key={shelf}>
        {shelf === 'icons' ? (
          (Object.keys(symbols) as SymbolKey[])
            .filter((k) =>
              symbolNames[k].toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')),
            )
            .map((k) => {
              const Icon = symbols[k],
                make = () => ({ ...widget('icon'), symbol: k, label: symbolNames[k] })
              return (
                <button
                  key={k}
                  className="tile widget-source"
                  title={symbolNames[k] + ' ikonu'}
                  disabled={widgets.length >= 32}
                  onPointerDown={(e) => drag(e, make(), 'add')}
                  onClick={(e) => {
                    if (!e.detail) add(make())
                  }}
                >
                  <Icon />
                  <span>{symbolNames[k]}</span>
                </button>
              )
            })
        ) : shelf === 'hud' ? (
          <>
            {(Object.keys(dashboards) as (keyof typeof dashboards)[]).map((k) => (
              <button
                className="tile ui-dashboard"
                key={k}
                disabled={widgets.length > 28}
                onClick={() => {
                  const kit = dashboard(k)
                  replace([...widgets, ...kit])
                  select(kit[0]!.id)
                  phone('')
                }}
              >
                {k === 'deniz' ? (
                  <symbols.ship />
                ) : k === 'ucus' ? (
                  <symbols.plane />
                ) : (
                  <symbols.car />
                )}
                {{ deniz: 'Deniz', ucus: 'Uçuş', surus: 'Sürüş' }[k]} HUD
              </button>
            ))}
            {(Object.keys(meters) as Meter[]).map((m) => (
              <button
                className="tile widget-source"
                key={m}
                disabled={widgets.length >= 32}
                onPointerDown={(e) => drag(e, dial(m), 'add')}
                onClick={(e) => {
                  if (!e.detail) add(dial(m))
                }}
              >
                {(() => {
                  const Icon = symbols[instruments[m]]
                  return <Icon />
                })()}
                <span>{meters[m]}</span>
              </button>
            ))}
          </>
        ) : (
          (Object.keys(icons) as WidgetKind[]).map((k) => {
            const Icon = icons[k]
            return (
              <button
                key={k}
                disabled={widgets.length >= 32}
                className="tile widget-source"
                title={widgetNames[k] + ' ekle'}
                onPointerDown={(e) =>
                  drag(e, widget(k, 50, Math.min(90, 32 + widgets.length * 9)), 'add')
                }
                onClick={(e) => {
                  if (e.detail === 0) add(widget(k))
                }}
              >
                <Icon />
                <span>{widgetNames[k]}</span>
                <Plus />
              </button>
            )
          })
        )}
      </div>
    </section>
  )
  const tree = (
    <aside className="tree panel ui-tree">
      <div className="panelhead">
        <h2>
          <Layers3 /> Katmanlar
        </h2>
        <small>{widgets.length} / 32</small>
      </div>
      <div className="ui-layers">
        {[...widgets].reverse().map((w) => {
          const Icon = w.symbol ? symbols[w.symbol] : icons[w.kind]
          return (
            <button
              key={w.id}
              aria-pressed={id === w.id}
              onClick={() => {
                select(w.id)
                phone('inspector')
              }}
            >
              <Icon />
              <span>{w.label || widgetNames[w.kind]}</span>
              {w.graph && <Workflow />}
            </button>
          )
        })}
        {!widgets.length && <p>Alttaki bileşenleri sahneye taşı veya bir düzen seç.</p>}
      </div>
      <h4>Hazır takımlar</h4>
      {(Object.keys(themesUI) as Widget['style'][]).map((k) => (
        <button
          className={'ui-kit ' + k}
          key={k}
          disabled={widgets.length > 28}
          onClick={() => {
            const list = widgetKit(k)
            replace([...widgets, ...list])
            select(list[0]!.id)
            phone('')
          }}
        >
          <PanelTop />
          {themesUI[k]}
          <Plus />
        </button>
      ))}
    </aside>
  )
  const inspector = chosen && (
    <section className="widget-inspector" key={chosen.id}>
      <h3>
        {widgetNames[chosen.kind]}
        <button title="Katmanı aşağı taşı" onClick={() => shift(-1)}>
          <ArrowDown />
        </button>
        <button title="Katmanı yukarı taşı" onClick={() => shift(1)}>
          <ArrowUp />
        </button>
        <button title="Bileşeni çoğalt" disabled={widgets.length >= 32} onClick={duplicate}>
          <Copy />
        </button>
        <button title="Bileşeni sil" onClick={remove}>
          <Trash2 />
        </button>
      </h3>
      <input
        className="hint-text"
        aria-label="Bileşen metni"
        value={chosen.label}
        maxLength={64}
        onChange={(e) => patch({ label: e.target.value })}
      />
      <details className="symbol-picker" open={chosen.kind === 'icon'}>
        <summary>İkon seç · {chosen.symbol ? symbolNames[chosen.symbol] : 'Varsayılan'}</summary>
        <div>
          {(Object.keys(symbols) as SymbolKey[]).map((k) => {
            const Icon = symbols[k]
            return (
              <button
                key={k}
                title={symbolNames[k]}
                aria-label={symbolNames[k] + ' simgesi'}
                aria-pressed={chosen.symbol === k}
                onClick={() =>
                  patch({ symbol: k, ...(chosen.kind === 'icon' ? { label: symbolNames[k] } : {}) })
                }
              >
                <Icon />
              </button>
            )
          })}
        </div>
        {chosen.kind !== 'icon' && (
          <button onClick={() => patch({ symbol: undefined })}>Varsayılana dön</button>
        )}
      </details>
      {chosen.kind === 'gauge' && (
        <label>
          Veri kaynağı
          <select
            value={chosen.meter ?? 'speed'}
            onChange={(e) => {
              const { meter, symbol, label } = dial(e.target.value as Meter)
              patch({ meter, symbol, label })
            }}
          >
            {Object.entries(meters).map(([k, name]) => (
              <option value={k} key={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {chosen.kind === 'menu' && (
        <>
          <h4>Menü içeriği</h4>
          {(
            [
              ['title', 'Menü başlığı'],
              ['resume', 'Devam düğmesi'],
              ['exit', 'Çıkış düğmesi'],
            ] as const
          ).map(([k, name]) => (
            <label key={k} className="menu-config">
              {name}
              <input
                className="hint-text"
                value={(chosen.menu ?? menuDefaults)[k]}
                maxLength={k === 'title' ? 48 : 24}
                onChange={(e) =>
                  patch({ menu: { ...(chosen.menu ?? menuDefaults), [k]: e.target.value } })
                }
              />
            </label>
          ))}
          {(
            [
              ['start', 'Açılış menüsü'],
              ['restart', 'Tekrar başlat düğmesi'],
            ] as const
          ).map(([k, name]) => (
            <label key={k} className="prop">
              {name}
              <input
                type="checkbox"
                className="switch"
                checked={(chosen.menu ?? menuDefaults)[k]}
                onChange={(e) => {
                  const menu = { ...(chosen.menu ?? menuDefaults), [k]: e.target.checked }
                  replace(
                    widgets.map((w) =>
                      w === chosen
                        ? { ...w, menu }
                        : k === 'start' && menu.start && w.menu?.start
                          ? { ...w, menu: { ...w.menu, start: false } }
                          : w,
                    ),
                  )
                }}
              />
            </label>
          ))}
        </>
      )}
      <h4>Yerleşim ve boyut</h4>
      <div className="widget-fields">
        {(
          [
            ['x', 'X %', 0, 100],
            ['y', 'Y %', 0, 100],
            ['w', 'En', minimum(chosen)[0], 640],
            ['h', 'Boy', minimum(chosen)[1], 360],
          ] as const
        ).map(([key, name, min, max]) => (
          <label key={key}>
            {name}
            <input
              type="number"
              aria-label={'Bileşen ' + name}
              key={chosen[key]}
              defaultValue={chosen[key]}
              min={min}
              max={max}
              step={key === 'x' || key === 'y' ? 0.1 : 1}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') {
                  e.currentTarget.value = String(chosen[key])
                  e.currentTarget.blur()
                }
              }}
              onBlur={(e) => {
                const n = e.currentTarget.valueAsNumber
                const value = Number.isFinite(n)
                  ? clamp(key === 'x' || key === 'y' ? round(n) : Math.round(n), min, max)
                  : chosen[key]
                e.currentTarget.value = String(value)
                if (value !== chosen[key]) patch({ [key]: value })
              }}
            />
          </label>
        ))}
      </div>
      <div className="anchors">
        {[0, 50, 100].flatMap((y) =>
          [0, 50, 100].map((x) => (
            <button
              key={x + '-' + y}
              title={'Hizala ' + x + ' / ' + y}
              aria-pressed={chosen.x === x && chosen.y === y}
              onClick={() => patch({ x, y })}
            />
          )),
        )}
      </div>
      <label className="prop">
        Stil
        <select
          value={chosen.style}
          onChange={(e) => patch({ style: e.target.value as Widget['style'] })}
        >
          {Object.entries(themesUI).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="prop">
        Bileşen rengi
        <input
          type="color"
          value={chosen.accent}
          onChange={(e) => patch({ accent: e.target.value })}
        />
      </label>
      {(['font', 'opacity'] as const).map((k) => (
        <label key={k} className="land-slider">
          {k === 'font' ? 'Yazı boyutu' : 'Opaklık'}
          <output>{chosen[k]}</output>
          <input
            type="range"
            min={10}
            max={k === 'font' ? 40 : 100}
            value={chosen[k]}
            onChange={(e) => patch({ [k]: e.target.valueAsNumber })}
          />
        </label>
      ))}
      {interactive(chosen.kind) && (
        <>
          <button className="primary" onClick={() => open('widget')}>
            <Workflow /> Bileşen Blueprint’i
          </button>
          <p>
            {chosen.kind === 'menu'
              ? 'Duraklatma menüsünü açar. '
              : chosen.kind === 'inventory'
                ? 'Eşya kullanıldığında bir adet tüketilir. '
                : ''}
            {chosen.graph
              ? chosen.graph.nodes.length + ' düğüm bağlı.'
              : 'İsteğe bağlı bir akış bağla.'}
          </p>
        </>
      )}
    </section>
  )
  return {
    tree,
    library,
    board,
    inspector,
    chosen,
    select,
    remove,
    duplicate,
    bind: (graph?: Graph) => patch({ graph }),
  }
}
