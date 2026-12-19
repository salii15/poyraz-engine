import { useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react'
import {
  Layers3,
  Box,
  SlidersHorizontal,
  FolderOpen,
  GripVertical,
  Ellipsis,
  PanelLeft,
  PanelRight,
  PanelTop,
  PanelBottom,
  PanelsTopLeft,
  PictureInPicture2,
} from 'lucide-react'
import {
  activate,
  clamp,
  panes,
  place,
  project,
  resize,
  type Layout,
  type Pane,
  type Rect,
  type Target,
} from './docking'
import { compute, freeRect, type Draft, type Drag, type Grip } from './dockDrag'

const labels = {
  tree: 'Sahne',
  view: '3B görünüm',
  inspector: 'Denetçi',
  library: 'İçerik tarayıcısı',
}
const icons = { tree: Layers3, view: Box, inspector: SlidersHorizontal, library: FolderOpen }
const sides = {
  left: ['Sol', PanelLeft],
  right: ['Sağ', PanelRight],
  top: ['Üst', PanelTop],
  bottom: ['Alt', PanelBottom],
  tab: ['Sekme', PanelsTopLeft],
  float: ['Serbest pencere', PictureInPicture2],
} as const
const bar = 33
function style(r: Rect) {
  return { left: r.x, top: r.y, width: r.w, height: r.h }
}
type Props = {
  data: Layout
  update: (v: Layout) => void
  designer?: boolean
  large?: boolean
  shrink?: () => void
  children: [ReactNode, ReactNode, ReactNode, ReactNode] | [ReactNode, ReactNode]
}
type Menu = { id: Pane; x: number; y: number; at: Pane }
export function Dock({ data, update, designer, large, shrink, children }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [{ w, h }, size] = useState({ w: 1000, h: 600 })
  const drag = useRef<Drag | null>(null)
  const [draft, draw] = useState<Draft>()
  const [menu, popup] = useState<Menu>()
  const deck = children.length === 2
  const panels: readonly Pane[] = deck ? ['view', 'inspector'] : panes
  const titles = deck
    ? { ...labels, view: 'Güverte görünümü', inspector: 'Uçuş ayarları' }
    : designer
      ? { tree: 'Katmanlar', view: 'Arayüz tuvali', inspector: 'Denetçi', library: 'Bileşenler' }
      : labels
  function cancel() {
    drag.current = null
    draw(undefined)
    popup(undefined)
  }
  useLayoutEffect(() => {
    const host = root.current!
    const observer = new ResizeObserver(() => {
      cancel()
      size({ w: Math.max(host.clientWidth, 1), h: Math.max(host.clientHeight, 1) })
    })
    observer.observe(host)
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || (!drag.current && !host.querySelector('.dock-popup'))) return
      e.stopPropagation()
      cancel()
    }
    window.addEventListener('keydown', escape, true)
    window.addEventListener('blur', cancel)
    return () => {
      observer.disconnect()
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', escape, true)
    }
  }, [])
  function begin(ev: PointerEvent, grip: Grip) {
    if (ev.button !== 0 || drag.current) return
    const host = root.current!
    const r = host.getBoundingClientRect()
    drag.current = {
      grip,
      initial: data,
      pointer: ev.pointerId,
      startX: ev.clientX - r.left,
      startY: ev.clientY - r.top,
    }
    host.setPointerCapture(ev.pointerId)
  }
  function motion(ev: PointerEvent, end = false) {
    const d = drag.current
    if (!d || ev.pointerId !== d.pointer) return
    const r = root.current!.getBoundingClientRect()
    const x = ev.clientX - r.left,
      y = ev.clientY - r.top
    if (Math.hypot(x - d.startX, y - d.startY) < 4 && !draft) {
      if (end) {
        if (d.grip.kind === 'move') update(activate(data, d.grip.id))
        cancel()
      }
      return
    }
    const action = compute(d, x, y, w, h, ev.shiftKey)
    if (end) {
      update(action.next)
      cancel()
    } else draw(action)
  }

  // Stable sibling panels keep the WebGL canvas, inspector inputs and scroll positions mounted.
  const { frames, dividers } = project(draft && !draft.preview ? draft.next : data, w, h)
  const docked = frames.filter((f) => !f.layer).flatMap((f) => f.tabs)
  const overlay = large && !designer
  function position(id: Pane) {
    const f = frames.find((f) => f.tabs.includes(id))!
    if (overlay && id === 'library') {
      const height = Math.min(h, Math.max(290, Math.min(495, h * 0.62)))
      return { ...f, x: 0, y: h - height, w, h: height, layer: 7, active: id, tabs: [id] }
    }
    return f
  }
  function apply(id: Pane, target: Target) {
    update(place(data, id, target))
    popup(undefined)
  }
  return (
    <div
      className="dock"
      ref={root}
      data-drag={drag.current?.grip.kind}
      onPointerMove={motion}
      onPointerUp={(ev) => motion(ev, true)}
      onPointerCancel={cancel}
      onLostPointerCapture={(ev) => {
        if (drag.current?.pointer === ev.pointerId) cancel()
      }}
    >
      {panels.map((id, i) => {
        const f = position(id),
          active = f.active === id
        return (
          <div
            key={id}
            data-pane={id}
            data-active={active}
            data-floating={!!f.layer}
            className="dock-body"
            onPointerDownCapture={() => {
              if (f.layer && f.layer < data.floats.length) update(activate(data, id))
            }}
            style={{
              ...style({ ...f, y: f.y + bar, h: Math.max(1, f.h - bar) }),
              zIndex: f.layer ? f.layer + 3 : undefined,
            }}
          >
            {children[i]}
          </div>
        )
      })}
      {dividers.map((d) => {
        const axis = d.node.axis,
          vertical = axis === 'x'
        return (
          <div
            key={d.path}
            role="separator"
            aria-label={vertical ? 'Panel genişliği' : 'Panel yüksekliği'}
            aria-orientation={vertical ? 'vertical' : 'horizontal'}
            tabIndex={0}
            aria-valuenow={Math.round(d.node.ratio * 100)}
            onKeyDown={(e) => {
              if (
                !(vertical ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']).includes(e.key)
              )
                return
              e.preventDefault()
              update(
                resize(
                  data,
                  d,
                  d[axis] +
                    (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1) * (e.shiftKey ? 40 : 10),
                ),
              )
            }}
            onPointerDown={(ev) => begin(ev, { kind: 'split', divider: d })}
            style={style(d)}
            className="dock-divider"
          />
        )
      })}
      {overlay && <div className="dock-dim" onClick={shrink} />}
      {frames.map((frame) => {
        const visible = frame.tabs.filter((id) => !overlay || id !== 'library')
        if (!visible.length) return null
        const id = frame.active
        return (
          <div
            className="dock-title"
            key={frame.tabs.join('-')}
            data-floating={!!frame.layer}
            style={{ ...style(frame), height: bar, zIndex: frame.layer ? frame.layer + 3 : 2 }}
          >
            <div className="dock-tabs">
              {visible.map((t) => {
                const Icon = icons[t]
                return (
                  <button
                    key={t}
                    aria-label={titles[t] + ' paneli'}
                    aria-pressed={id === t}
                    title={titles[t] + ' · Sürükleyerek taşı'}
                    data-handle={t}
                    onPointerDown={(ev) => begin(ev, { kind: 'move', frame, id: t })}
                    onClick={(ev) => {
                      if (ev.detail === 0) update(activate(data, t))
                    }}
                  >
                    <Icon />
                    <span>{titles[t]}</span>
                  </button>
                )
              })}
            </div>
            <div
              className="dock-grip"
              onPointerDown={(ev) => begin(ev, { kind: 'move', frame, id })}
            >
              <GripVertical />
            </div>
            <button
              title="Paneli yerleştir"
              aria-label={titles[id] + ' yerleşimi'}
              onClick={() => {
                const at =
                  docked.find((t) => t === 'view' && t !== id) ?? docked.find((t) => t !== id)
                if (at)
                  popup({
                    id,
                    at,
                    x: clamp(frame.x + frame.w - 226, 0, w - 226),
                    y: clamp(frame.y + bar, 0, h - 240),
                  })
              }}
              disabled={docked.length === 1 && !frame.layer}
            >
              <Ellipsis />
            </button>
            {!!frame.layer && (
              <div
                className="dock-corner"
                title="Boyutlandır"
                style={{ top: frame.h - 17 }}
                onPointerDown={(ev) => begin(ev, { kind: 'corner', frame, id })}
              />
            )}
          </div>
        )
      })}
      {overlay && (
        <div className="dock-title overlay-title" style={{ top: position('library').y }}>
          <FolderOpen />
          İçerik tarayıcısı
        </div>
      )}
      {menu && (
        <>
          <div className="dock-shield" onPointerDown={() => popup(undefined)} />
          <div
            className="dock-popup"
            role="dialog"
            aria-label="Paneli yerleştir"
            style={{ left: menu.x, top: menu.y }}
          >
            <strong>{titles[menu.id]}</strong>
            <select
              aria-label="Hedef panel"
              value={menu.at}
              onChange={(ev) => popup({ ...menu, at: ev.target.value as Pane })}
            >
              {docked
                .filter((t) => t !== menu.id)
                .map((t) => (
                  <option key={t} value={t}>
                    {titles[t]}
                  </option>
                ))}
            </select>
            {(Object.keys(sides) as Target['side'][]).map((side) => {
              const [text, Icon] = sides[side]
              return (
                <button
                  key={side}
                  onClick={() =>
                    apply(
                      menu.id,
                      side === 'float'
                        ? { side, rect: freeRect(menu.id, w / 2, h * 0.2, w, h) }
                        : { side, at: menu.at },
                    )
                  }
                >
                  <Icon />
                  {text}
                </button>
              )
            })}
          </div>
        </>
      )}
      {draft?.preview && draft.side && (
        <>
          <div className="dock-preview" style={style(draft.preview)}>
            <b>{sides[draft.side][0]}</b>
          </div>
          {draft.over && (
            <div className="dock-guide" style={style(draft.over)}>
              {(['left', 'right', 'top', 'bottom', 'tab'] as const).map((side) => {
                const Icon = sides[side][1]
                return (
                  <span key={side} className={side} data-aim={draft.side === side}>
                    <Icon />
                  </span>
                )
              })}
            </div>
          )}
          <div className="dock-help">
            Kenara sabitle · Ortada sekme oluştur · Shift ile serbest taşı · Esc ile iptal et
          </div>
        </>
      )}
    </div>
  )
}
