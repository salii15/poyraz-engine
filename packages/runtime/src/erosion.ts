import { noise, elevation, type Land } from './land.ts'
import type { HeightSource } from './height.ts'
export const forms = {
  alpine: 'Alp sırtları',
  mesa: 'Katmanlı kanyon',
  caldera: 'Volkan kalderası',
  coast: 'Fiyort kıyısı',
  current: 'Mevcut arazi',
}
export type Recipe = {
  form: keyof typeof forms
  seed: number
  span: number
  peak: number
  detail: number
  resolution: 257 | 513 | 1025
  rain: number
  thermal: number
  angle: number
}
export const recipe: Recipe = {
  form: 'alpine',
  seed: 197,
  span: 95,
  peak: 42,
  detail: 0.51,
  resolution: 513,
  rain: 35,
  thermal: 5,
  angle: 32,
}
const sat = (x: number) => Math.max(0, Math.min(1, x))
function smooth(x: number) {
  x = sat(x)
  return x * x * (3 - 2 * x)
}
// Warp the sampling domain, then rotate successive ridged octaves to break grid alignment.
function mountain(x: number, z: number, r: Recipe) {
  const u = x / r.span,
    v = z / r.span,
    s = r.seed
  let a = u + 0.56 * (noise(u * 1.9, v * 1.9, s + 2) - 0.5),
    b = v + 0.52 * (noise(u * 1.5, v * 1.5, s + 5) - 0.5)
  const river = Math.abs(a - 0.24 * Math.sin(v * 2.4))
  let ridge = 0,
    plain = 0,
    amp = 1,
    total = 0
  for (let i = 0; i < 7; i++) {
    const n = noise(a + 15.22, b - 8.74, s + 17 * i)
    ridge += amp * (1 - Math.abs(n * 2 - 1)) ** 2
    plain += amp * n
    total += amp
    amp *= r.detail
    const old = a
    a = 1.61 * a - 1.23 * b
    b = 1.23 * old + 1.61 * b
  }
  ridge /= total
  plain /= total
  let h = 0
  if (r.form === 'caldera') {
    const d = Math.hypot(u, v + 0.64) + 0.18 * (plain - 0.5)
    h =
      Math.exp(-((d - 0.45) ** 2) / 0.08) * (0.56 + 0.5 * ridge) +
      0.1 * plain -
      0.24 * Math.exp(-12 * d * d)
  } else if (r.form === 'mesa') {
    const terrace = plain * 5
    h =
      smooth((river - 0.115) * 5) *
        (0.55 +
          (0.33 * (Math.floor(terrace) + smooth(((terrace % 1) - 0.4) * 6))) / 5 +
          0.08 * ridge) +
      0.05 * plain
  } else if (r.form === 'coast') {
    h = (ridge * 0.72 + 0.42 * plain + 0.19) * smooth((river - 0.12) * 3) - 0.15 + 0.06 * plain
  } else {
    h = (0.24 + ridge * 0.72 + plain * 0.16) * smooth((river - 0.06) * 2.2) + 0.07 * plain
  }
  // Leave gentle ground near the origin even in a deeply cut valley.
  const blend = smooth((Math.hypot(x, z) - 6) / Math.min(32, r.span * 0.35))
  return r.peak * (h * blend + (0.055 + 0.022 * plain) * (1 - blend))
}
// Transfer loose material only above the angle of repose. Apply all transfers together.
export function talus(field: Float32Array, n: number, step: number, angle: number, passes: number) {
  const threshold = Math.tan((angle * Math.PI) / 180) * step,
    delta = new Float32Array(field.length)
  for (let k = 0; k < passes; k++) {
    delta.fill(0)
    function exchange(i: number, j: number) {
      const diff = field[i]! - field[j]!,
        amount = Math.sign(diff) * Math.max(0, Math.abs(diff) - threshold) * 0.17
      delta[i] = delta[i]! - amount
      delta[j] = delta[j]! + amount
    }
    for (let i = 0; i < field.length; i++) {
      if (i % n !== n - 1) exchange(i, i + 1)
      if (i + n < field.length) exchange(i, i + n)
    }
    for (let i = 0; i < field.length; i++) field[i] = field[i]! + delta[i]!
  }
}
// A droplet follows a bilinear gradient. Its suspended load is deposited at rest or at the edge.
export function hydraulic(f: Float32Array, n: number, step: number, rain: number, seed: number) {
  let state = seed | 0
  function rand() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const count = Math.round((n * n * rain) / 200)
  for (let k = 0; k < count; k++) {
    let x = rand() * (n - 1),
      z = rand() * (n - 1),
      dx = 0,
      dz = 0,
      load = 0,
      water = 1,
      speed = 1
    for (let life = 0; life < 35; life++) {
      const i = Math.floor(x) + Math.floor(z) * n,
        u = x % 1,
        v = z % 1
      const a = f[i]!,
        b = f[i + 1]!,
        c = f[i + n]!,
        d = f[i + n + 1]!
      dx = 0.29 * dx - (0.71 * ((b - a) * (1 - v) + (d - c) * v)) / step
      dz = 0.29 * dz - (0.71 * ((c - a) * (1 - u) + (d - b) * u)) / step
      const len = Math.hypot(dx, dz)
      dx /= len || 1
      dz /= len || 1
      const nx = x + dx,
        nz = z + dz
      const end = life === 34 || nx < 0 || nx >= n - 1 || nz < 0 || nz >= n - 1 || len < 1e-7
      let deposit = load
      if (!end) {
        const j = Math.floor(nx) + Math.floor(nz) * n,
          p = nx % 1,
          q = nz % 1
        const from = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v
        const to =
          (f[j]! * (1 - p) + f[j + 1]! * p) * (1 - q) +
          (f[j + n]! * (1 - p) + f[j + n + 1]! * p) * q
        const drop = from - to,
          capacity = Math.max(0, drop) * speed * water * 1.8
        deposit =
          drop < 0
            ? Math.min(load, -drop)
            : load > capacity
              ? (load - capacity) * 0.33
              : -Math.min(0.38 * drop, (capacity - load) * 0.22)
        speed = Math.sqrt(Math.max(0.01, Math.min(9, speed * speed + drop / step)))
        water *= 0.948
      }
      f[i] = a + deposit * (1 - u) * (1 - v)
      f[i + 1] = b + deposit * u * (1 - v)
      f[i + n] = c + deposit * (1 - u) * v
      f[i + n + 1] = d + deposit * u * v
      if (end) break
      load -= deposit
      x = nx
      z = nz
    }
  }
}
export function generate(land: Land, r: Recipe) {
  const n = r.resolution,
    field = new Float32Array(n * n),
    step = land.size / (n - 1)
  const source = { ...land, paths: [] }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * step,
        z = (j - (n - 1) / 2) * step
      field[j * n + i] = r.form === 'current' ? elevation(source, x, z) : mountain(x, z, r)
    }
  hydraulic(field, n, step, r.rain, r.seed)
  talus(field, n, step, r.angle, r.thermal)
  let min = Infinity,
    max = -Infinity
  for (const h of field) {
    min = Math.min(min, h)
    max = Math.max(max, h)
  }
  const offset = Math.min(60, min),
    amplitude = max - offset
  if (offset < -60 || amplitude > 120 || !Number.isFinite(amplitude))
    throw Error('Sonuç yükseklik haritasının 120 m aralığını aşıyor. Daha düşük kabartma seçin.')
  const bytes = new Uint8Array(n * n * 2),
    data = new DataView(bytes.buffer)
  for (let i = 0; i < field.length; i++)
    data.setUint16(2 * i, Math.round(sat((field[i]! - offset) / (amplitude || 1)) * 65535), true)
  let packed = ''
  for (let i = 0; i < bytes.length; i += 12288)
    packed += btoa(String.fromCharCode(...bytes.subarray(i, i + 12288)))
  const map: HeightSource = {
    name: forms[r.form] + ' · ' + r.seed,
    width: n,
    height: n,
    data: packed,
    amplitude,
    offset,
    flip: false,
  }
  return { map, field, min, max }
}
export function applyRelief(l: Land, heightmap: HeightSource, refit: boolean): Land {
  const tiles: Land['tiles'] = {}
  for (const [key, { paint, mask }] of Object.entries(l.tiles))
    if (paint || mask) tiles[key] = { paint, mask }
  const bare = { ...l, heightmap, tiles, paths: [] }
  return {
    ...l,
    tiles,
    heightmap,
    paths: refit
      ? l.paths.map((p) => ({
          ...p,
          points: p.points.map((q) => ({ ...q, y: elevation(bare, q.x, q.z) })),
        }))
      : l.paths,
  }
}
