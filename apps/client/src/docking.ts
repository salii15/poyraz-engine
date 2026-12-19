// Layout coordinates are fractions of the workspace. Only the projection uses pixels.
export const panes = ['tree', 'view', 'inspector', 'library'] as const
export type Pane = (typeof panes)[number]
export type Axis = 'x' | 'y'
export type Edge = 'left' | 'right' | 'top' | 'bottom'
export type Group = { tabs: Pane[]; active: Pane }
export type Branch = { axis: Axis; ratio: number; a: Node; b: Node }
export type Node = Group | Branch
export type Rect = { x: number; y: number; w: number; h: number }
export type Float = Rect & { id: Pane }
export type Layout = { root: Node; floats: Float[] }
export type Divider = Rect & { node: Branch; track: Rect; path: string }
export type Frame = Group & Rect & { layer: number }
export type Target = { at: Pane; side: Edge | 'tab' } | { side: 'float'; rect: Rect }
export const gap = 5
const minimum: Record<Pane, [number, number]> = {
  tree: [165, 150],
  view: [304, 188],
  inspector: [241, 181],
  library: [234, 155],
}
const group = (id: Pane): Group => ({ tabs: [id], active: id })
const split = (axis: Axis, ratio: number, a: Node, b: Node): Branch => ({ axis, ratio, a, b })
export function preset(name: string, deck = false): Layout {
  const wide = name === 'wide',
    detail = name === 'detail'
  if (deck)
    return {
      root: split('x', detail ? 0.64 : wide ? 0.8 : 0.73, group('view'), group('inspector')),
      floats: [],
    }
  return {
    root: split(
      'x',
      detail ? 0.69 : wide ? 0.82 : 0.775,
      split(
        'y',
        wide ? 0.8 : 0.735,
        split('x', wide ? 0.17 : 0.218, group('tree'), group('view')),
        group('library'),
      ),
      group('inspector'),
    ),
    floats: [],
  }
}

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}
function minSize(node: Node, axis: Axis): number {
  if ('tabs' in node) return Math.max(...node.tabs.map((id) => minimum[id][axis === 'x' ? 0 : 1]))
  const a = minSize(node.a, axis),
    b = minSize(node.b, axis)
  return node.axis === axis ? a + gap + b : Math.max(a, b)
}
export function bounds(id: Pane, r: Rect, w: number, h: number): Rect {
  const width = clamp(r.w, minimum[id][0], w),
    height = clamp(r.h, minimum[id][1], h)
  return { x: clamp(r.x, 0, w - width), y: clamp(r.y, 0, h - height), w: width, h: height }
}
export function project(layout: Layout, w: number, h: number) {
  const frames: Frame[] = [],
    dividers: Divider[] = []
  function visit(node: Node, r: Rect, path: string) {
    if ('tabs' in node) {
      frames.push({ ...r, ...node, layer: 0 })
      return
    }
    const { axis, a, b } = node,
      dim = axis === 'x' ? 'w' : 'h'
    const total = Math.max(0, r[dim] - gap)
    const lo = minSize(a, axis),
      hi = minSize(b, axis)
    const extent = Math.round(
      lo + hi > total ? (total * lo) / (lo + hi) : clamp(total * node.ratio, lo, total - hi),
    )
    dividers.push({ ...r, [axis]: r[axis] + extent, [dim]: gap, node, track: r, path })
    visit(a, { ...r, [dim]: extent }, path + 'a')
    visit(b, { ...r, [axis]: r[axis] + extent + gap, [dim]: total - extent }, path + 'b')
  }
  visit(layout.root, { x: 0, y: 0, w, h }, 'root')
  layout.floats.forEach((f, i) =>
    frames.push({
      ...bounds(f.id, { x: f.x * w, y: f.y * h, w: f.w * w, h: f.h * h }, w, h),
      ...group(f.id),
      layer: i + 1,
    }),
  )
  return { frames, dividers }
}
function mapGroups(node: Node, fn: (g: Group) => Node): Node {
  if ('tabs' in node) return fn(node)
  return { ...node, a: mapGroups(node.a, fn), b: mapGroups(node.b, fn) }
}
export function resize(layout: Layout, d: Divider, position: number): Layout {
  const { node, track } = d
  const ratio = clamp(
    (position - track[node.axis]) / (track[node.axis === 'x' ? 'w' : 'h'] - gap),
    0.02,
    0.98,
  )
  function walk(n: Node): Node {
    if ('tabs' in n) return n
    return n === node ? { ...n, ratio } : { ...n, a: walk(n.a), b: walk(n.b) }
  }
  return { ...layout, root: walk(layout.root) }
}
export function activate(layout: Layout, id: Pane): Layout {
  const floating = layout.floats.find((f) => f.id === id)
  if (floating)
    return { ...layout, floats: [...layout.floats.filter((f) => f !== floating), floating] }
  return {
    ...layout,
    root: mapGroups(layout.root, (g) => (g.tabs.includes(id) ? { ...g, active: id } : g)),
  }
}
function remove(node: Node, id: Pane): Node | undefined {
  if ('tabs' in node) {
    if (!node.tabs.includes(id)) return node
    const tabs = node.tabs.filter((t) => t !== id)
    return tabs.length ? { tabs, active: node.active === id ? tabs[0]! : node.active } : undefined
  }
  const a = remove(node.a, id),
    b = remove(node.b, id)
  return a && b ? { ...node, a, b } : (a ?? b)
}
// Removing a tab first also collapses empty splits. Never strand the last docked panel.
export function place(layout: Layout, id: Pane, target: Target): Layout {
  if (
    target.side !== 'float' &&
    (target.at === id || layout.floats.some((f) => f.id === target.at))
  )
    return layout
  const root = remove(layout.root, id)
  if (!root) return layout
  const floats = layout.floats.filter((f) => f.id !== id)
  if (target.side === 'float') return { root, floats: [...floats, { ...target.rect, id }] }
  const { at, side } = target
  return {
    floats,
    root: mapGroups(root, (g) => {
      if (!g.tabs.includes(at)) return g
      if (side === 'tab') return { tabs: [...g.tabs, id], active: id }
      const axis = side === 'left' || side === 'right' ? 'x' : 'y'
      const share = id === 'view' ? 0.65 : g.tabs.includes('view') ? 0.32 : 0.5
      return side === 'top' || side === 'left'
        ? split(axis, share, group(id), g)
        : split(axis, 1 - share, g, group(id))
    }),
  }
}

// Discard damaged local data, including duplicate or missing panels and unbounded trees.
export function validLayout(value: unknown, deck = false): value is Layout {
  const remaining = new Set<unknown>(deck ? ['view', 'inspector'] : panes)
  function validNode(n: unknown, depth: number): boolean {
    if (depth >= panes.length || !n || typeof n !== 'object') return false
    if ('tabs' in n)
      return (
        Array.isArray(n.tabs) &&
        'active' in n &&
        n.tabs.includes(n.active) &&
        n.tabs.every((id) => remaining.delete(id))
      )
    return (
      'axis' in n &&
      (n.axis === 'x' || n.axis === 'y') &&
      'ratio' in n &&
      typeof n.ratio === 'number' &&
      n.ratio > 0 &&
      n.ratio < 1 &&
      'a' in n &&
      'b' in n &&
      validNode(n.a, depth + 1) &&
      validNode(n.b, depth + 1)
    )
  }
  if (
    !value ||
    typeof value !== 'object' ||
    !('root' in value) ||
    !('floats' in value) ||
    !Array.isArray(value.floats) ||
    !validNode(value.root, 0)
  )
    return false
  return (
    value.floats.every(
      (f) =>
        f &&
        remaining.delete(f.id) &&
        [f.x, f.y, f.w, f.h].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
        f.w > 0 &&
        f.h > 0,
    ) && !remaining.size
  )
}
