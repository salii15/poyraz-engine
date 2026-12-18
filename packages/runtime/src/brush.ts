import {
  type Land,
  weights,
  encodeWeights,
  lattice,
  side,
  indexAt,
  tileKey,
  untouched,
} from './land.ts'
export const tools = {
  path: 'Spline',
  clear: 'Temizle',
  grow: 'Geri ekle',
  paint: 'Boya',
  erase: 'Boyayı sil',
  raise: 'Yükselt',
  lower: 'Alçalt',
  smooth: 'Yumuşat',
  flatten: 'Düzleştir',
  restore: 'Geri yükle',
  pan: 'Kaydır',
  orbit: 'Döndür',
}
export type Brush = {
  mode: keyof typeof tools
  pathId?: string
  layer: number
  radius: number
  strength: number
  softness: number
}
export const defaultBrush: Brush = {
  mode: 'raise',
  layer: 0,
  radius: 4,
  strength: 0.55,
  softness: 0.74,
}
type Point = { x: number; z: number }
// Copy only painted channels. Old snapshots stay safe for undo and project saves.
export function dab(l: Land, b: Brush, point: Point, target: number, previous?: Point): Land {
  if (b.mode === 'path' || b.mode === 'pan' || b.mode === 'orbit') return l
  const base = previous ?? point
  const delta = Math.hypot(point.x - base.x, point.z - base.z)
  const spacing = Math.max(0.48, b.radius * 0.24)
  if (previous && delta < spacing) return l
  const steps = Math.max(1, Math.ceil(delta / spacing))
  const next = { ...l, tiles: { ...l.tiles } }
  const bound = l.size / 2
  for (let k = 1; k <= steps; k++) {
    const x0 = base.x + ((point.x - base.x) * k) / steps,
      z0 = base.z + ((point.z - base.z) * k) / steps
    for (
      let x = Math.max(-bound, Math.ceil(x0 - b.radius));
      x <= Math.min(bound, x0 + b.radius);
      x++
    )
      for (
        let z = Math.max(-bound, Math.ceil(z0 - b.radius));
        z <= Math.min(bound, z0 + b.radius);
        z++
      ) {
        const d = Math.hypot(x - x0, z - z0) / b.radius
        if (d >= 1) continue
        const f = Math.min(1, (1 - d) / Math.max(0.001, b.softness))
        const weight = b.strength * f * f * (3 - 2 * f)
        const id = tileKey(x, z),
          idx = indexAt(x, z)
        let tile = next.tiles[id]
        if (!tile || tile === l.tiles[id]) {
          tile = next.tiles[id] = { ...tile }
        }
        if (b.mode === 'clear' || b.mode === 'grow') {
          if (tile.mask === l.tiles[id]?.mask)
            tile.mask = tile.mask?.slice() ?? Array(side * side).fill(0)
          const n = tile.mask![idx]!
          tile.mask![idx] = Math.round(
            Math.min(100, Math.max(0, n + (b.mode === 'clear' ? 1 : -1) * weight * 200)),
          )
          continue
        }
        if (b.mode === 'paint' || b.mode === 'erase') {
          if (tile.paint === l.tiles[id]?.paint)
            tile.paint = tile.paint?.slice() ?? Array(side * side).fill(0)
          tile.paint![idx] =
            b.mode === 'erase'
              ? 0
              : encodeWeights(
                  weights(next, x, z).map(
                    (v, i) => v * (1 - weight) + (i === b.layer ? weight : 0),
                  ),
                )
          continue
        }
        if (tile.heights === l.tiles[id]?.heights)
          tile.heights = tile.heights?.slice() ?? Array(side * side).fill(untouched)
        const y = lattice(next, x, z)
        let value = y
        if (b.mode === 'smooth') {
          const mean =
            (lattice(l, x - 1, z) +
              lattice(l, x + 1, z) +
              lattice(l, x, z - 1) +
              lattice(l, x, z + 1)) *
            0.25
          value += weight * (mean - y)
        } else if (b.mode === 'flatten') value += weight * (target - y)
        else value += (b.mode === 'raise' ? 1 : -1) * weight * 0.95
        tile.heights![idx] =
          b.mode === 'restore'
            ? untouched
            : Math.max(-6000, Math.min(12000, Math.round(value * 100)))
      }
  }
  return next
}
