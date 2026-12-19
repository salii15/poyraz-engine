import * as T from 'three'
import { hash } from './land.ts'

// Branch silhouette in a shared alpha texture. Keep RGB opaque at transparent
// texels so filtering does not introduce black fringes on the needles.
export function needles() {
  const n = 256,
    data = new Uint8Array(n * n * 4).fill(255)
  for (let i = 3; i < data.length; i += 4) data[i] = 0
  function stroke(x: number, y: number, u: number, v: number, r: number, c: number) {
    const count = Math.ceil(Math.hypot(u - x, v - y))
    for (let j = 0; j <= count; j++) {
      const t = j / (count || 1),
        a = Math.round(x + (u - x) * t),
        b = Math.round(y + (v - y) * t)
      const size = r * (1 - 0.62 * t)
      for (let i = Math.floor(a - size); i <= a + size; i++)
        for (let k = Math.floor(b - size); k <= b + size; k++) {
          if (i < 0 || k < 0 || i >= n || k >= n || (i - a) ** 2 + (k - b) ** 2 > size * size)
            continue
          const index = 4 * (i + n * k)
          data[index] = data[index + 1] = data[index + 2] = c
          data[index + 3] = 255
        }
    }
  }
  stroke(128, 0, 128, 255, 10, 135)
  for (let k = 0; k < 38; k++) {
    const y = 4 + k * 6.25,
      s = k % 2 ? -1 : 1
    const len = (0.67 + hash(3, k, 84) * 0.5) * (1 - y / 263) ** 0.65
    const x = 128 + s * 108 * len,
      z = y + 63 * len
    stroke(128, y, x, z, 5, 167)
    for (let j = 0; j < 24; j++) {
      const t = j / 24,
        a = 128 + (x - 128) * t,
        b = y + (z - y) * t
      const spread = (0.55 + 0.6 * hash(k, j, 42)) * (1 - t * 0.5) * len
      stroke(
        a,
        b,
        a + s * (j % 2 ? 34 : -5) * spread,
        b + (j % 2 ? -5 : 46) * spread,
        3.7,
        148 + Math.round(106 * hash(j, k, 45)),
      )
    }
  }
  const map = new T.DataTexture(data, n, n)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function spruce(far: boolean) {
  const pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    indices: number[] = []
  const tint = new T.Color()
  function vertex(
    a: number,
    y: number,
    r: number,
    side: number,
    u: number,
    v: number,
    light: number,
  ) {
    pos.push(Math.cos(a) * r - Math.sin(a) * side, y, Math.sin(a) * r + Math.cos(a) * side)
    uv.push(u, v)
    rgb.push(tint.r * light, tint.g * light, tint.b * light)
  }
  function join() {
    const i = pos.length / 3 - 4
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
  }
  tint.set('#624534')
  for (let i = 0; i < 6; i++) {
    for (const top of [0, 1])
      for (const k of [i, i + 1])
        vertex((k * Math.PI) / 3, top ? 5.2 : -0.62, top ? 0.022 : 0.145, 0, 0.5, 0.24, 0.82)
    join()
  }
  const levels = far ? 6 : 13,
    count = far ? 5 : 7
  const tips = new T.Color('#86a060')
  for (let i = 0; i < levels; i++)
    for (let j = 0; j < count; j++) {
      const t = i / levels,
        variation = hash(i, j, 24),
        angle = (j * 2 * Math.PI) / count + i * 2.4 + variation * 0.31
      const y = 0.85 + 4.57 * t + hash(i, j, 25) * 0.22
      const r = (0.28 + 1.22 * (1 - t) ** 0.85) * (0.79 + 0.37 * variation)
      const spread = (far ? 0.78 : 0.58) * r
      const end = y - 0.47 + 0.99 * t - 0.21 * variation
      const tilt = (variation - 0.5) * 0.52
      tint.set('#153e30').lerp(tips, 0.13 + 0.32 * t + 0.23 * hash(i, j, 23))
      for (const k of [-1, 1]) vertex(angle, y, 0, k * spread, k < 0 ? 0 : 1, 0, 0.36)
      for (const k of [-1, 1]) vertex(angle, end + k * tilt, r, k * spread, k < 0 ? 0 : 1, 1, 1.1)
      join()
      if (!far && j % 2 === 0) {
        // Secondary fans droop below the main tier and break the radial outline.
        const direction = angle + (0.38 + 0.24 * variation) * (i % 2 ? 1 : -1)
        for (const k of [-1, 1])
          vertex(direction, y - 0.06, r * 0.18, k * spread * 0.42, k < 0 ? 0 : 1, 0, 0.49)
        for (const k of [-1, 1])
          vertex(
            direction,
            end - 0.28 + k * 0.17,
            r * 0.94,
            k * spread * 0.42,
            k < 0 ? 0 : 1,
            1,
            0.86,
          )
        join()
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function crag() {
  const g = new T.IcosahedronGeometry(1, 3),
    pos = g.getAttribute('position')
  const colors: number[] = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const vein = Math.sin(17 * y + 2 * x + 3 * z)
    const coarse = 0.12 * Math.sin(x * 6 + z * 4) * Math.sin(5 * y - z * 2) + 0.04 * vein
    const c = (0.15 + 0.06 * y + coarse * 0.29) * (vein < -0.6 ? 0.78 : 1)
    colors.push(c * 1.07, c, c * 0.92)
    pos.setXYZ(i, x * (1.03 + coarse) + 0.15 * y, y * (0.77 + coarse), z * (0.91 + coarse))
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
