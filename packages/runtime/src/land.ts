import { oceanSchema } from './ocean.ts'
import { graded, pathSchema } from './paths.ts'
import { heightSchema, sampleHeight } from './height.ts'
import { z } from 'zod'
export const side = 32
export const untouched = -32768
export const soilNames = ['Çayır', 'Toprak', 'Kaya', 'Kar']
export const terrainChannels = {
  albedo: 'Albedo',
  normal: 'Normal',
  orm: 'ORM',
  ao: 'AO',
  rough: 'Pürüzlülük',
  metal: 'Metaliklik',
}
const layer = z.strictObject({
  maps: z
    .partialRecord(
      z.enum(['albedo', 'normal', 'orm', 'ao', 'rough', 'metal']),
      z.string().regex(/^[a-f0-9]{64}$/),
    )
    .optional(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  roughness: z.number().min(0.04).max(1),
  relief: z.number().min(0).max(2),
  repeat: z.number().min(0.25).max(4),
})
const colors = ['#80964d', '#ab7950', '#817d75', '#e0edff']
const patch = z.strictObject({
  mask: z
    .array(z.int().min(0).max(100))
    .length(side * side)
    .optional(),
  paint: z
    .array(z.int().min(0).max(16777216))
    .length(side * side)
    .optional(),
  heights: z
    .array(z.int().min(untouched).max(32767))
    .length(side * side)
    .optional(),
})
export const alpineLook = { strata: 0.8, wetness: 0.18, snowline: 31, conifers: true }
export const landSchema = z
  .strictObject({
    paths: z
      .array(pathSchema)
      .max(24)
      .default([])
      .refine((ps) => new Set(ps.map((p) => p.id)).size === ps.length),
    heightmap: heightSchema.optional(),
    island: z.boolean().optional(),
    look: z
      .strictObject({
        strata: z.number().min(0).max(1),
        wetness: z.number().min(0).max(1),
        snowline: z.number().min(-20).max(140),
        conifers: z.boolean(),
      })
      .optional(),
    sea: z
      .strictObject({
        height: z.number().min(-60).max(120),
        swell: z.number().min(0).max(2),
        ocean: oceanSchema.optional(),
      })
      .optional(),
    nature: z
      .strictObject({
        trees: z.number().min(0).max(100),
        grass: z.number().min(0).max(100),
        rocks: z.number().min(0).max(100),
        slope: z.number().min(0).max(85),
        seed: z.int().min(1).max(99999),
        scale: z.number().min(0.5).max(2),
        solid: z.boolean(),
      })
      .default(() => ({
        trees: 62,
        grass: 72,
        rocks: 38,
        slope: 42,
        seed: 95,
        scale: 1,
        solid: true,
      })),
    layers: z
      .array(layer)
      .length(4)
      .default(() =>
        colors.map((color, i) => ({
          color,
          roughness: [0.92, 0.75, 0.55, 0.72][i]!,
          relief: [0.75, 0.58, 1, 0.24][i]!,
          repeat: 1,
        })),
      ),
    size: z.union([z.literal(256), z.literal(1024), z.literal(2048)]).default(1024),
    seed: z.int().min(1).max(99999).default(47),
    relief: z.number().min(0).max(2).default(1),
    tiles: z.record(z.string().regex(/^-?\d{1,2},-?\d{1,2}$/), patch).default({}),
  })
  .refine((l) =>
    l.paths.every((p) =>
      p.points.every((q) => Math.max(Math.abs(q.x), Math.abs(q.z)) <= l.size / 2),
    ),
  )
  .refine((l) =>
    Object.keys(l.tiles).every((key) =>
      key
        .split(',')
        .every((n) => Number(n) >= -l.size / (2 * side) && Number(n) <= l.size / (2 * side)),
    ),
  )
export type Land = z.infer<typeof landSchema>
export function tileKey(x: number, z: number) {
  return Math.floor(x / side) + ',' + Math.floor(z / side)
}
export function indexAt(x: number, z: number) {
  return (x & 31) + side * (z & 31)
}
export function hash(x: number, z: number, s: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 1597334677)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const smooth = (x: number) => x * x * (3 - 2 * x)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function noise(x: number, z: number, s: number) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(x - i),
    v = smooth(z - j)
  return mix(
    mix(hash(i, j, s), hash(i + 1, j, s), u),
    mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u),
    v,
  )
}
export function trail(z: number) {
  return 5 * Math.sin(z * 0.07) + 1.8 * Math.sin(z * 0.16)
}
export function baseHeight(l: Land, x: number, z: number) {
  if (l.heightmap) return sampleHeight(l.heightmap, x, z, l.size)
  if (!l.relief) return 0
  const s = l.seed
  if (l.island) {
    const shore = Math.hypot(x * 1.6, z + 14) + 9 * (noise(x / 18, z / 18, s) - 0.5)
    return (
      l.relief *
      (noise(x / 20, z / 20, s) * 2.6 +
        1.1 -
        12 * smooth(Math.max(0, Math.min(1, (shore - 28) / 24))))
    )
  }
  const ridge = Math.abs(x - trail(z))
  const hill = smooth(Math.min(1, Math.max(0, (ridge - 3) / 32)))
  const h = hill * (5 + noise(x / 41, z / 41, s) * 22 + noise(x / 14, z / 14, s) * 5)
  return (
    l.relief *
    (h +
      3.6 * noise(x / 33, z / 33, s + 9) +
      0.85 * noise(x / 11, z / 11, s + 3) +
      (0.18 + hill) * noise(x / 5, z / 5, s + 5) -
      2)
  )
}
export function lattice(l: Land, x: number, z: number) {
  const value = l.tiles[tileKey(x, z)]?.heights?.[indexAt(x, z)]
  const raw = value === undefined || value === untouched ? baseHeight(l, x, z) : value / 100
  return l.paths.length ? graded(l.paths, x, z, raw) : raw
}
// Match the diagonal of the two triangles in each Cannon heightfield cell.
export function elevation(l: Land | undefined, x: number, z: number) {
  if (!l) return 0
  const i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j
  return (
    (1 - Math.max(u, v)) * lattice(l, i, j) +
    Math.min(u, v) * lattice(l, i + 1, j + 1) +
    (u > v ? (u - v) * lattice(l, i + 1, j) : (v - u) * lattice(l, i, j + 1))
  )
}
// The fourth weight is implicit. Zero keeps the procedural biome live.
export function weights(l: Land, x: number, z: number, y?: number, up?: number) {
  const packed = l.tiles[tileKey(x, z)]?.paint?.[indexAt(x, z)]
  if (packed) {
    const c = packed - 1,
      r = c & 255,
      g = (c >> 8) & 255,
      b = (c >> 16) & 255
    const total = Math.max(255, r + g + b)
    return [r / total, g / total, b / total, 1 - (r + g + b) / total]
  }
  if (up === undefined)
    up =
      2 /
      Math.hypot(
        lattice(l, x - 1, z) - lattice(l, x + 1, z),
        2,
        lattice(l, x, z - 1) - lattice(l, x, z + 1),
      )
  const sat = (v: number) => smooth(Math.max(0, Math.min(v, 1)))
  const n = noise(x / 7, z / 7, l.seed + 38)
  const rock = sat((0.94 - up + 0.12 * (n - 0.5)) * 4.3)
  const snow =
    sat(((y ?? lattice(l, x, z)) + n * 4 - (l.look?.snowline ?? 23)) / 5) * (1 - 0.8 * rock)
  const beach = l.sea?.ocean
    ? sat(1 - ((y ?? lattice(l, x, z)) - l.sea.height - 0.65 - n * 0.56) / 2.8)
    : 0
  const soil = Math.max(beach, sat((2.6 + n - Math.abs(x - trail(z))) / 1.8) * 0.96)
  const free = (1 - rock) * (1 - snow)
  return [free * (1 - soil), free * soil, (1 - snow) * rock, snow]
}
export function encodeWeights(w: number[]) {
  const a = Math.round(w[0]! * 255),
    b = Math.min(255 - a, Math.round(w[1]! * 255)),
    c = Math.min(255 - a - b, Math.round(w[2]! * 255))
  return 1 + a + (b << 8) + (c << 16)
}
export function landLimit(l: Land) {
  return l.size / 2 - 1
}
export function visibleTiles(l: Land, x: number, z: number, radius: number) {
  const cx = Math.floor(x / side),
    cz = Math.floor(z / side),
    bound = l.size / (2 * side)
  const result = []
  for (let i = Math.max(-bound, cx - radius); i <= Math.min(bound - 1, cx + radius); i++)
    for (let j = Math.max(-bound, cz - radius); j <= Math.min(bound - 1, cz + radius); j++) {
      const d = Math.max(Math.abs(i - cx), Math.abs(j - cz))
      result.push({ i, j, id: i + ',' + j, step: d <= 1 ? 1 : d <= 2 ? 2 : d <= 4 ? 4 : 8 })
    }
  return result
}
