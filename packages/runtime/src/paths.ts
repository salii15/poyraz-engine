import { z } from 'zod'
import { CatmullRomCurve3, Vector3 } from 'three'
const coord = z.number().min(-1024).max(1024)
export const pathSchema = z.strictObject({
  id: z.string().min(1).max(64),
  kind: z.enum(['road', 'river', 'lake', 'cave']),
  width: z.number().min(4).max(24),
  depth: z.number().min(0.5).max(10),
  offset: z.number().min(-30).max(30),
  points: z.array(z.strictObject({ x: coord, z: coord, y: z.number().min(-400).max(400) })).max(64),
})
export type Path = z.infer<typeof pathSchema>
// Include the shoulder and a neighbour for normals and LOD stitching.
export function dirtyPaths(before: Path[], after: Path[]) {
  const affected = [
    ...before.filter((p) => !after.includes(p)),
    ...after.filter((p) => !before.includes(p)),
  ]
  const reordered = before
    .filter((p) => after.includes(p))
    .some((p, i) => p !== after.filter((q) => before.includes(q))[i])
  const regions = (reordered ? [...before, ...after] : affected).map((path) => {
    const pts = curve(path),
      pad = path.width / 2 + 6
    return {
      minX: Math.min(...pts.map((v) => v.x)) - pad,
      maxX: Math.max(...pts.map((v) => v.x)) + pad,
      minZ: Math.min(...pts.map((v) => v.z)) - pad,
      maxZ: Math.max(...pts.map((v) => v.z)) + pad,
    }
  })
  return (x: number, z: number, size: number) =>
    regions.some((r) => x <= r.maxX && x + size >= r.minX && z <= r.maxZ && z + size >= r.minZ)
}
export function curve(path: Path) {
  const closed = path.kind === 'lake'
  if (path.points.length < (closed ? 3 : 2)) return []
  const points = path.points.map(
    (p) => new Vector3(p.x, (closed ? path.points[0]!.y : p.y) + path.offset, p.z),
  )
  const arc = new CatmullRomCurve3(points, closed)
  const samples = arc.getPoints((points.length - (closed ? 0 : 1)) * 10)
  if (path.kind === 'cave') {
    const distance = [0]
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1]!,
        b = samples[i]!
      distance.push(distance[i - 1]! + Math.hypot(b.x - a.x, b.z - a.z))
    }
    samples.forEach((p, i) => {
      p.y -= Math.min(path.depth, Math.min(distance[i]!, distance.at(-1)! - distance[i]!) * 0.22)
    })
  }
  return samples
}
type Segment = { a: Vector3; b: Vector3 }
type Profile = { points: Vector3[]; cells: Map<number, Segment[]>; rows: Map<number, Segment[]> }
const profiles = new WeakMap<Path, Profile>()
const cell = (x: number, z: number) => x + z * 512
function profile(path: Path) {
  const old = profiles.get(path)
  if (old) return old
  const points = curve(path),
    cells = new Map<number, Segment[]>(),
    rows = new Map<number, Segment[]>()
  const pad = path.width / 2 + 3
  function insert(index: Map<number, Segment[]>, k: number, s: Segment) {
    const list = index.get(k)
    if (list) list.push(s)
    else index.set(k, [s])
  }
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!,
      s = { a, b }
    const n = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.z - a.z)) / 16) || 1
    for (let k = 0; k < n; k++) {
      const x = a.x + ((b.x - a.x) * (k + 0.5)) / n,
        z = a.z + ((b.z - a.z) * (k + 0.5)) / n
      for (let j = Math.floor((z - pad - 8) / 32); j <= Math.floor((z + pad + 8) / 32); j++)
        for (let u = Math.floor((x - pad - 8) / 32); u <= Math.floor((x + pad + 8) / 32); u++) {
          const id = cell(u, j)
          if (cells.get(id)?.at(-1) !== s) insert(cells, id, s)
        }
    }
    if (path.kind === 'lake')
      for (
        let row = Math.floor(Math.min(a.z, b.z) / 32);
        row <= Math.floor(Math.max(a.z, b.z) / 32);
        row++
      )
        insert(rows, row, s)
  }
  const p = { points, cells, rows }
  profiles.set(path, p)
  return p
}
type Sample = { path: Path; y: number; edge: number; outsidePortal: boolean }
function closest(path: Path, x: number, z: number): Sample | undefined {
  const { cells, rows, points } = profile(path),
    row = Math.floor(z / 32)
  const lake = path.kind === 'lake'
  let inside = false
  if (lake)
    for (const { a, b } of rows.get(row) ?? []) {
      if (a.z > z !== b.z > z && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) inside = !inside
    }
  const nearby = cells.get(cell(Math.floor(x / 32), row))
  if (!inside && !nearby) return
  let min = Infinity,
    y = (path.points[0]?.y ?? 0) + path.offset,
    outsidePortal = false
  if (nearby)
    for (const { a, b } of nearby) {
      const u = b.x - a.x,
        v = b.z - a.z
      const t = Math.max(0, Math.min(1, ((x - a.x) * u + (z - a.z) * v) / (u * u + v * v || 1)))
      const distance = (x - a.x - u * t) ** 2 + (z - a.z - v * t) ** 2
      if (distance < min) {
        min = distance
        y = a.y + t * (b.y - a.y)
        outsidePortal =
          (points[0] === a && t === 0 && (x - a.x) * u + (z - a.z) * v < 0) ||
          (points.at(-1) === b && t === 1 && (x - b.x) * u + (z - b.z) * v > 0)
      }
    }
  const d = Math.sqrt(min),
    edge = lake ? (inside ? -d : d) : d - path.width / 2
  if (edge <= 2.5) return { path, y, edge, outsidePortal }
}
let active: Path[] | undefined
const cache = new Map<number, Sample | null>()
export function crossing(paths: Path[], x: number, z: number) {
  if (!paths.length) return
  const integer = Number.isInteger(x) && Number.isInteger(z),
    id = x + z * 4096
  if (active !== paths) {
    active = paths
    cache.clear()
  }
  if (integer && cache.has(id)) return cache.get(id) ?? undefined
  let found: Sample | undefined
  for (const p of paths) {
    const s = closest(p, x, z)
    if (s && (!found || s.edge <= 0 || s.edge < found.edge)) found = s
  }
  if (integer) {
    if (cache.size >= 100000) cache.clear()
    cache.set(id, found ?? null)
  }
  return found
}
function fade(t: number) {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
export function graded(paths: Path[], x: number, z: number, raw: number) {
  const s = crossing(paths, x, z)
  if (!s) return raw
  const { path, y, edge } = s
  if (path.kind === 'road' || path.kind === 'cave') return y + (raw - y) * fade(edge / 2.5)
  const bed = y + 0.32 - (path.depth + 0.32) * fade((0.55 - edge) / 1.75)
  return bed + (raw - bed) * fade((edge - 0.4) / 2.1)
}
