import { crossing } from './paths.ts'
import {
  hash,
  noise,
  elevation,
  lattice,
  side,
  tileKey,
  indexAt,
  weights,
  type Land,
} from './land.ts'
import type { Entity } from './format.ts'
export type Species = 'trees' | 'rocks' | 'grass'
export type Sample = { x: number; y: number; z: number; size: number; turn: number; tint: number }
// Hash the cell, never the traversal order. Lower budgets retain a subset of identical samples.
export function scatter(
  l: Land,
  i: number,
  j: number,
  type: Species,
  entities: Entity[],
  fraction = 1,
) {
  const n = l.nature,
    density = n[type] / 100
  const result: Sample[] = []
  if (!density || !fraction) return result
  const tree = type === 'trees',
    grass = type === 'grass'
  const count = tree ? 11 : grass ? 39 : 10,
    seed = n.seed + (tree ? 0 : grass ? 330 : 720)
  const cutoff = Math.cos((n.slope * Math.PI) / 180)
  const near = entities.filter(
    (e) =>
      e.visible &&
      Math.abs(e.x - (i + 0.5) * side) < side * 0.5 + 6 &&
      Math.abs(e.z - (j + 0.5) * side) < side * 0.5 + 6,
  )
  for (let u = 0; u < count; u++)
    for (let v = 0; v < count; v++) {
      const a = i * count + u,
        b = j * count + v
      if (hash(a, b, seed + 1) > density * fraction) continue
      const x = (i + (u + 0.15 + 0.7 * hash(a, b, seed + 2)) / count) * side,
        z = (j + (v + 0.15 + 0.7 * hash(a, b, seed + 3)) / count) * side
      if (l.sea && elevation(l, x, z) < l.sea.height + 0.28) continue
      if ((crossing(l.paths, x, z)?.edge ?? 10) < 0.6) continue
      const tx = Math.round(x),
        tz = Math.round(z)
      const mask = l.tiles[tileKey(tx, tz)]?.mask?.[indexAt(tx, tz)] ?? 0
      if (hash(a, b, seed + 4) * 100 < mask) continue
      const up =
        2 /
        Math.hypot(
          2,
          lattice(l, tx + 1, tz) - lattice(l, tx - 1, tz),
          lattice(l, tx, tz - 1) - lattice(l, tx, tz + 1),
        )
      if (up < cutoff) continue
      const blend = weights(l, tx, tz, undefined, up)
      if (!grass && blend[1]! > 0.36) continue
      const cover = noise(x * 0.084, z * 0.084, seed + 9)
      const chance = tree
        ? blend[0]! * (0.08 + 1.2 * cover)
        : grass
          ? blend[0]! * (0.55 + 0.9 * cover)
          : 0.24 * blend[0]! + 0.95 * blend[2]! + 0.12 * blend[3]!
      if (hash(a, b, seed + 5) >= chance) continue
      const size = (0.65 + 0.72 * hash(a, b, seed + 6)) * n.scale
      if (!grass && near.some((e) => (x - e.x) ** 2 + (z - e.z) ** 2 < (size + e.scale) ** 2))
        continue
      result.push({
        x,
        z,
        y: elevation(l, x, z),
        size,
        turn: hash(a, b, seed + 7) * Math.PI * 2,
        tint: hash(a, b, seed + 8),
      })
    }
  return result
}
