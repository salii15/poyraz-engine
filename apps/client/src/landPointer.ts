import { useRef, useEffect, type PointerEvent } from 'react'
import { curve } from '@platform/runtime/paths'
import { dab, type Brush } from '@platform/runtime/brush'
import { elevation, type Land } from '@platform/runtime/land'
import type { World } from '@platform/runtime/world'
import { Vector3 } from 'three'
type Event = PointerEvent<HTMLCanvasElement>
type Active = {
  pointer: number
  original: Land
  value: Land
  tool: Brush
  index?: number
  target: number
  last?: Vector3
  x: number
  y: number
}
export function useLandPointer(
  instance: { current: World | null },
  brush: Brush | undefined,
  land: Land | undefined,
  save: (l: Land) => void,
) {
  const active = useRef<Active | null>(null)
  function finish(cancel: boolean, pointer?: number) {
    const g = active.current,
      w = instance.current
    if (!g || !w || (pointer !== undefined && pointer !== g.pointer)) return
    active.current = null
    w.dragBlocked = false
    w.landscape?.cursor()
    if (cancel || land !== g.original) {
      w.landscape?.sync(land ?? g.original)
      w.landscape?.guide.show(
        g.tool.mode === 'path' ? land?.paths.find((p) => p.id === g.tool.pathId) : undefined,
      )
    } else if (g.value !== g.original) save(g.value)
  }
  useEffect(() => {
    finish(true)
    instance.current?.landscape?.cursor()
    instance.current?.landscape?.guide.show(
      brush?.mode === 'path' ? land?.paths.find((p) => p.id === brush.pathId) : undefined,
    )
  }, [brush, land])
  // Sample the pre-stroke heightfield so a growing hill cannot drag the brush toward the camera.
  function hit(w: World, e: Event) {
    const ray = w.ray(e.currentTarget, e.clientX, e.clientY)
    const src = active.current?.original
    if (!src) return w.ground(ray)
    const p = new Vector3()
    const below = (t: number) => {
      ray.ray.at(t, p)
      return p.y <= elevation(src, p.x, p.z)
    }
    for (let d = 0.5; d <= 180; d += 0.5) {
      if (!below(d)) continue
      let a = d - 0.5,
        b = d
      for (let i = 0; i < 8; i++) {
        const m = (a + b) / 2
        if (below(m)) b = m
        else a = m
      }
      return Math.max(Math.abs(p.x), Math.abs(p.z)) <= src.size / 2 ? p : null
    }
    return null
  }
  function stamp(w: World, g: Active, p: Vector3) {
    if (g.tool.mode === 'path') {
      const path = g.original.paths.find((s) => s.id === g.tool.pathId)
      if (!path) return
      if (g.index === undefined) {
        const near = path.points.findIndex((v) => Math.hypot(v.x - p.x, v.z - p.z) < 0.9)
        g.index = near < 0 ? path.points.length : near
      }
      if (g.index >= 64) return
      const points = path.points.slice()
      const bare = { ...g.original, paths: g.original.paths.filter((s) => s !== path) }
      points[g.index] = { x: p.x, z: p.z, y: elevation(bare, p.x, p.z) }
      const next = { ...path, points }
      g.value = { ...g.original, paths: g.original.paths.map((s) => (s === path ? next : s)) }
      w.landscape!.guide.show(next)
      return
    }
    const next = dab(g.value, g.tool, p, g.target, g.last)
    if (next === g.value) return
    g.value = next
    g.last = p
    w.landscape!.sync(next)
    w.landscape!.cursor(p, g.tool.radius)
  }
  return {
    onContextMenu: (e: React.MouseEvent) => {
      if (land) e.preventDefault()
    },
    onPointerDownCapture: (e: Event) => {
      const w = instance.current
      if (!w?.landscape || !land || !brush || !(e.button === 0 || e.button === 2)) return
      if (active.current) {
        finish(true)
        return
      }
      if (brush.mode === 'orbit' && e.button === 0) return
      e.stopPropagation()
      const tool = e.button === 2 ? { ...brush, mode: 'pan' as const } : brush
      const point = hit(w, e)
      if (!point && tool.mode !== 'pan') return
      e.currentTarget.setPointerCapture(e.pointerId)
      w.dragBlocked = true
      const g: Active = {
        tool,
        original: land,
        value: land,
        pointer: e.pointerId,
        target: point?.y ?? 0,
        x: e.clientX,
        y: e.clientY,
      }
      if (tool.mode === 'path') {
        const path = land.paths.find((p) => p.id === tool.pathId)
        if (path) {
          const rect = e.currentTarget.getBoundingClientRect()
          const samples = curve(path)
          const i = path.points.findIndex((p, k) => {
            const pos = (
              samples[k * 10] ??
              new Vector3(p.x, (path.kind === 'lake' ? path.points[0]!.y : p.y) + path.offset, p.z)
            ).project(w.camera)
            return (
              Math.hypot(
                rect.left + (pos.x + 1) * rect.width * 0.5 - e.clientX,
                rect.top + (1 - pos.y) * rect.height * 0.5 - e.clientY,
              ) < 13
            )
          })
          if (i >= 0) g.index = i
        }
      }
      active.current = g
      if (point && tool.mode !== 'pan' && g.index === undefined) stamp(w, g, point)
    },
    onPointerMoveCapture: (e: Event) => {
      const w = instance.current,
        g = active.current
      if (!w?.landscape || !brush) return
      if (g && g.pointer !== e.pointerId) return
      if (g?.tool.mode === 'pan') {
        const scale = 30 / e.currentTarget.clientHeight
        w.pan((g.x - e.clientX) * scale, (g.y - e.clientY) * scale * 1.5)
        g.x = e.clientX
        g.y = e.clientY
        w.landscape.cursor()
      } else if (brush.mode !== 'orbit' && brush.mode !== 'pan') {
        const p = hit(w, e)
        if (p && g) stamp(w, g, p)
        else w.landscape.cursor(p ?? undefined, brush.mode === 'path' ? 0.5 : brush.radius)
      }
    },
    onPointerLeave: () => instance.current?.landscape?.cursor(),
    onPointerUpCapture: (e: Event) => finish(false, e.pointerId),
    onPointerCancelCapture: (e: Event) => finish(true, e.pointerId),
    onLostPointerCapture: (e: Event) => finish(true, e.pointerId),
  }
}
