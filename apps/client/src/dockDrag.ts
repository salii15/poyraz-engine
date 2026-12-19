import {
  bounds,
  clamp,
  place,
  project,
  resize,
  type Layout,
  type Rect,
  type Pane,
  type Frame,
  type Divider,
  type Target,
} from './docking'

export type Grip =
  { kind: 'split'; divider: Divider } | { kind: 'move' | 'corner'; frame: Frame; id: Pane }
export type Drag = { grip: Grip; startX: number; startY: number; pointer: number; initial: Layout }
export type Draft = { next: Layout; preview?: Rect; side?: Target['side']; over?: Frame }
export function normalized(r: Rect, w: number, h: number): Rect {
  return { x: r.x / w, y: r.y / h, w: r.w / w, h: r.h / h }
}
export function freeRect(id: Pane, x: number, y: number, w: number, h: number) {
  const width = id === 'library' ? 534 : id === 'view' ? 590 : 315
  const height = id === 'library' ? 327 : 425
  return normalized(bounds(id, { x: x - width / 2, y: y - 16, w: width, h: height }, w, h), w, h)
}
function hit(f: Frame, x: number, y: number) {
  return x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h
}
// Use normalized distances so the nearest edge also wins on very tall or narrow panes.
function zone(f: Frame, x: number, y: number): Target['side'] {
  const u = (x - f.x) / f.w,
    v = (y - f.y) / f.h
  if (v < 0.2 && v <= Math.min(u, 1 - u)) return 'top'
  if (v > 0.8 && 1 - v <= Math.min(u, 1 - u)) return 'bottom'
  if (u < 0.22) return 'left'
  if (u > 0.78) return 'right'
  if (
    Math.abs(x - f.x - f.w / 2) < Math.min(65, f.w * 0.23) &&
    Math.abs(y - f.y - f.h / 2) < Math.min(35, f.h * 0.25)
  )
    return 'tab'
  return 'float'
}
export function compute(
  drag: Drag,
  x: number,
  y: number,
  w: number,
  h: number,
  free: boolean,
): Draft {
  const { grip, startX, startY, initial } = drag
  const dx = x - startX,
    dy = y - startY
  if (grip.kind === 'split') {
    const d = grip.divider
    return { next: resize(initial, d, d.node.axis === 'x' ? d.x + dx : d.y + dy) }
  }
  const { id, frame } = grip
  function floating(rect: Rect) {
    return place(initial, id, { side: 'float', rect: normalized(bounds(id, rect, w, h), w, h) })
  }
  if (grip.kind === 'corner') {
    return {
      next: floating({
        x: frame.x,
        y: frame.y,
        w: clamp(frame.w + dx, 0, w - frame.x),
        h: clamp(frame.h + dy, 0, h - frame.y),
      }),
    }
  }
  const over = project(initial, w, h).frames.find(
    (f) => !f.layer && hit(f, x, y) && f.tabs.some((t) => t !== id),
  )
  const side = free || !over ? 'float' : zone(over, x, y)
  let next: Layout
  if (side !== 'float' && over) {
    next = place(initial, id, { side, at: over.tabs.find((t) => t !== id)! })
  } else if (frame.layer) {
    next = floating({ x: frame.x + dx, y: frame.y + dy, w: frame.w, h: frame.h })
  } else {
    next = place(initial, id, { side: 'float', rect: freeRect(id, x, y, w, h) })
  }
  if (next === initial) return { next }
  return {
    next,
    over: free ? undefined : over,
    side,
    preview: project(next, w, h).frames.find((f) => f.tabs.includes(id)),
  }
}
