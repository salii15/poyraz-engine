import { z } from 'zod'
export const side = 32
export const untouched = -32768
const patch = z.strictObject({
  heights: z
    .array(z.int().min(untouched).max(32767))
    .length(side * side)
    .optional(),
})
export const landSchema = z
  .strictObject({
    size: z.union([z.literal(256), z.literal(1024), z.literal(2048)]).default(1024),
    seed: z.int().min(1).max(99999).default(47),
    relief: z.number().min(0).max(2).default(1),
    tiles: z.record(z.string().regex(/^-?\d{1,2},-?\d{1,2}$/), patch).default({}),
  })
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
  if (!l.relief) return 0
  const s = l.seed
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
  return value === undefined || value === untouched ? baseHeight(l, x, z) : value / 100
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
