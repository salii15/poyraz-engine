import { make } from './presets.ts'
import { elevation } from './land.ts'
import type { Kind, Level } from './format.ts'
export const patterns = {
  line: 'Line',
  circle: 'Circle',
  grid: 'Grid',
  grove: 'Grove',
  depot: 'Depot',
  route: 'Course',
}
export type Layout = {
  pattern: keyof typeof patterns
  kind: Exclude<Kind, 'hero' | 'model'>
  x: number
  z: number
  angle: number
  count: number
  spacing: number
  snap: boolean
  sea: boolean
}
export function arrange(p: Level, v: Layout) {
  const { pattern, count, spacing } = v
  const limit = p.land ? p.land.size / 2 - 1 : 8
  const theta = (v.angle * Math.PI) / 180
  const rows = Math.ceil(Math.sqrt(count))
  const list = Array.from({ length: count }, (_, i) => {
    const t = (i * 2 * Math.PI) / count
    let x = 0,
      z = -i * spacing,
      kind = v.kind,
      angle = v.angle
    if (pattern === 'circle') {
      const radius = spacing / (2 * Math.sin(Math.PI / count))
      x = Math.cos(t) * radius
      z = Math.sin(t) * radius
      angle -= 90 + (t * 180) / Math.PI
    } else if (pattern === 'grid' || pattern === 'depot') {
      x = ((i % rows) - (rows - 1) / 2) * spacing
      z = -Math.floor(i / rows) * spacing
      if (pattern === 'depot') kind = i % 4 === 0 ? 'pillar' : i % 4 === 1 ? 'chest' : 'crate'
    } else if (pattern === 'grove') {
      x = Math.sin(i * 2.4) * Math.sqrt(i) * spacing
      z = Math.cos(i * 2.4) * Math.sqrt(i) * spacing
      angle += i * 67
      kind = i % 5 === 0 ? 'rock' : i % 3 ? 'pine' : 'bush'
    } else if (pattern === 'route') {
      kind = i === count - 1 ? 'gate' : 'crystal'
      x = Math.sin(i * 0.95) * spacing * 0.64
    }
    const round = (a: number) => (v.snap ? Math.round(a) : Math.round(a * 100) / 100)
    const e = make(
      kind,
      round(v.x + x * Math.cos(theta) + z * Math.sin(theta)),
      round(v.z + z * Math.cos(theta) - x * Math.sin(theta)),
    )
    e.name += ' ' + (i + 1)
    e.yaw = Math.round(angle) % 360
    if (v.sea && p.land?.sea) e.y = Math.max(0, p.land.sea.height - elevation(p.land, e.x, e.z))
    if (pattern === 'grove') e.scale = 0.75 + (0.52 * ((i * 17) % 11)) / 10
    return e
  })
  const invalid = list.some(
    (e) => Math.abs(e.x) > limit || Math.abs(e.z) > (p.coast ? 80 : limit) || e.y > 400,
  )
  const occupied = list.filter((e, i) =>
    [...p.entities, ...list.slice(0, i)].some(
      (o) =>
        o.visible &&
        Math.abs(o.y - e.y) < 1 &&
        Math.hypot(o.x - e.x, o.z - e.z) < 0.72 * (o.scale + e.scale),
    ),
  ).length
  const error =
    p.entities.length + count > 120
      ? 'Exceeds the 120 object limit.'
      : invalid
        ? 'Layout extends outside the map bounds.'
        : ''
  return { list, error, occupied }
}
