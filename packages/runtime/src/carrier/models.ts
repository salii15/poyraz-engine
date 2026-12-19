import * as T from 'three'
import { builder } from '../environment/convoy'
type Batch = ReturnType<typeof builder>
type Point = [number, number, number]
const dark = 0x202933,
  edge = 0x495763,
  steel = 0xa4b0b5,
  rubber = 0x0c1119,
  paint = 0x84919a,
  tip = 0xe1ab42
function tube(b: Batch, c: number, a: Point, d: Point, r: number, end = r, n = 8) {
  const v = new T.Vector3(...d).sub(new T.Vector3(...a))
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())
  const g = new T.CylinderGeometry(end, r, v.length(), n).toNonIndexed()
  b.colorize(
    g.applyQuaternion(q).translate((a[0] + d[0]) / 2, (a[1] + d[1]) / 2, (a[2] + d[2]) / 2),
    c,
  )
}
function plate(b: Batch, c: number, p: Point[], axis: Point) {
  const vertices: number[] = []
  const add = (i: number, sign: number) =>
    vertices.push(...p[i]!.map((x, j) => x + axis[j]! * sign))
  for (let i = 0; i < p.length; i++) {
    const k = (i + 1) % p.length
    add(i, 1)
    add(k, 1)
    add(k, -1)
    add(k, -1)
    add(i, -1)
    add(i, 1)
    if (i > 0 && k) {
      add(0, 1)
      add(i, 1)
      add(k, 1)
      add(0, -1)
      add(k, -1)
      add(i, -1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((vertices.length * 2) / 3), 2))
  g.computeVertexNormals()
  b.colorize(g, c)
}
function shell(b: Batch, c: number, sections: [number, number, number, number][], x = 0, n = 24) {
  const pos: number[] = [],
    idx: number[] = []
  sections.forEach(([z, y, w, h], i) => {
    for (let j = 0; j < n; j++) {
      const a = (2 * Math.PI * j) / n
      pos.push(x + w * Math.cos(a), y + h * Math.sin(a), z)
      const k = i * n + j,
        m = i * n + ((j + 1) % n)
      if (i) idx.push(k - n, m - n, k, k, m - n, m)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length * 2) / 3), 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  b.colorize(g.toNonIndexed(), c)
}
function finish(b: Batch, metal = 0.38, rough = 0.45) {
  const m = b.mesh(metal, rough)
  m.material.side = T.DoubleSide
  return m
}
export function falcon(low = false) {
  const b = builder(),
    gear = builder(),
    glass = builder()
  shell(b, paint, [
    [-9.9, 2, 0.012, 0.012],
    [-8, 2.09, 0.46, 0.48],
    [-6.1, 2.18, 0.71, 0.68],
    [-3, 2.19, 0.94, 0.9],
    [0, 2.13, 1.4, 0.92],
    [3, 2.19, 1.55, 0.67],
    [6.4, 2.24, 1.52, 0.44],
    [7, 2.28, 0.02, 0.04],
  ])
  shell(glass, 0x183846, [
    [-6.2, 2.66, 0.03, 0.04],
    [-5.2, 2.78, 0.56, 0.63],
    [-4, 2.83, 0.68, 0.84],
    [-2.7, 2.85, 0.6, 0.69],
    [-1.2, 2.83, 0.02, 0.05],
  ])
  for (const z of [-5.2, -2.72])
    b.colorize(
      new T.TorusGeometry(0.65, 0.045, 6, 24)
        .toNonIndexed()
        .scale(0.97, 1.1, 1)
        .translate(0, 2.78, z),
      dark,
    )
  tube(b, dark, [0, 2, -10.4], [0, 2, -9.67], 0.012, 0.055)
  for (const s of [-1, 1]) {
    const x = s * 0.93
    shell(
      b,
      paint,
      [
        [-3.35, 1.99, 0.53, 0.51],
        [-2, 2, 0.72, 0.72],
        [1.7, 2.09, 0.89, 0.86],
        [4, 2.16, 0.89, 0.84],
        [6.5, 2.22, 0.77, 0.75],
      ],
      x,
    )
    tube(b, rubber, [x, 2, -3.37], [x, 2, -3.33], 0.47)
    for (let j = 0; j < 4; j++)
      tube(
        b,
        j % 2 ? edge : dark,
        [x, 2.22, 6.48 + j * 0.33],
        [x, 2.22, 6.83 + j * 0.33],
        0.76 - 0.043 * j,
        0.72 - 0.043 * j,
        24,
      )
    tube(b, rubber, [x, 2.22, 7.75], [x, 2.22, 7.82], 0.56, 0.565, 24)
    if (!low)
      for (let j = 0; j < 20; j++) {
        const a = (j * Math.PI) / 10,
          dx = Math.cos(a),
          dy = Math.sin(a)
        tube(
          b,
          steel,
          [x + 0.72 * dx, 2.22 + 0.72 * dy, 6.98],
          [x + 0.6 * dx, 2.22 + 0.6 * dy, 7.78],
          0.016,
        )
      }
    // Leading edge extensions, flaps, wing fences, stabilators and canted twin fins.
    const wing = (c: number, p: [number, number][], y: number, h: number) =>
      plate(
        b,
        c,
        p.map(([a, z]) => [s * a, y - 0.043 * a, z]),
        [0, h, 0],
      )
    wing(
      paint,
      [
        [0.55, -5.9],
        [2.24, -0.84],
        [1.2, 3],
      ],
      2.59,
      0.09,
    )
    wing(
      steel,
      [
        [1, -1.8],
        [6.8, 2.27],
        [6.8, 3.86],
        [1, 3.68],
      ],
      2.57,
      0.105,
    )
    wing(
      paint,
      [
        [1.42, 3.72],
        [5.2, 3.85],
        [5, 4.38],
        [1.3, 4.49],
      ],
      2.56,
      0.078,
    )
    wing(
      paint,
      [
        [0.93, 4.14],
        [4.17, 6.88],
        [4.15, 8.06],
        [1.05, 7.29],
      ],
      2.39,
      0.1,
    )
    tube(b, edge, [s * 6.81, 2.29, 1.55], [s * 6.81, 2.29, 4.22], 0.093)
    tube(b, s === 1 ? 0x48e6ad : 0xff362b, [s * 6.81, 2.29, 3.9], [s * 6.81, 2.29, 4.16], 0.11)
    const tail = (c: number, p: [number, number][], dx = 0) =>
      plate(
        b,
        c,
        p.map(([z, y]) => [s * (1.52 + (y - 2.55) * 0.32 + dx), y, z]),
        [dx ? 0.011 : 0.084, 0, 0],
      )
    tail(edge, [
      [2, 2.52],
      [5.63, 6.04],
      [7.24, 6.04],
      [6.45, 2.5],
    ])
    for (const d of [-0.092, 0.092]) {
      tail(
        tip,
        [
          [5.39, 5.8],
          [5.63, 6.045],
          [7.24, 6.045],
          [7.19, 5.8],
        ],
        d,
      )
      tail(
        steel,
        [
          [4.44, 4.68],
          [6.98, 4.95],
          [6.93, 4.67],
          [4.74, 4.41],
        ],
        d,
      )
      tail(
        steel,
        [
          [5.23, 3.55],
          [5.87, 4.49],
          [6.18, 4.53],
          [5.6, 3.53],
        ],
        d,
      )
    }
    for (const off of [0.95, 2.45, 4.9]) {
      tube(
        b,
        edge,
        [s * off, 2.68 - 0.043 * off, Math.max(-1, off * 0.71 - 2.52)],
        [s * off, 2.68 - 0.043 * off, 3.67],
        0.016,
      )
    }
    if (!low)
      for (let j = 0; j < 7; j++)
        b.box(edge, s * (2.03 + j * 0.1), 2.5, 0.52 + j * 0.12, 0.61, 0.04, 0.042)
    // Landing gear doors, access hatches and the recessed intake lips.
    b.box(edge, s * 1.32, 1.368, 0.93, 0.57, 0.04, 2.53)
    b.box(paint, s * 1.32, 1.344, 0.93, 0.52, 0.033, 2.44)
    b.box(dark, s * 0.89, 1.247, 2.02, 0.4, 0.034, 0.86)
    b.box(edge, s * 0.89, 1.226, 2.02, 0.35, 0.016, 0.78)
    for (let j = 0; j < 5; j++) b.box(steel, s * 0.89, 1.212, 1.78 + j * 0.12, 0.31, 0.011, 0.027)
    for (const z of [3.85, 4.16, 4.47, 4.78])
      b.box(edge, s * 0.9, 1.36 + (z - 3.85) * 0.077, z, 0.5, 0.04, 0.083)
    b.colorize(
      new T.TorusGeometry(0.478, 0.044, 6, 20).toNonIndexed().translate(s * 0.93, 1.99, -3.36),
      edge,
    )
    for (const span of [2.34, 4.41]) {
      b.box(edge, s * span, 2.414 - 0.043 * span, 2.22, 0.12, 0.13, 2.25)
      b.box(paint, s * span, 2.323 - 0.043 * span, 2.19, 0.17, 0.066, 1.8)
    }
    tube(gear, steel, [s * 0.98, 1.92, 1], [s * 1.9, 0.48, 1.74], 0.13)
    tube(gear, edge, [s * 0.74, 1.81, 2.37], [s * 1.8, 0.5, 1.74], 0.066)
    gear.disk(rubber, s * 1.97, 0.46, 1.74, 0.46, 0.29)
    gear.disk(steel, s * 1.97, 0.46, 1.74, 0.255, 0.305)
    gear.disk(dark, s * 1.97, 0.46, 1.74, 0.115, 0.315)
    gear.disk(rubber, s * 0.17, 0.305, -5.24, 0.31, 0.185)
    gear.disk(steel, s * 0.17, 0.305, -5.24, 0.16, 0.192)
  }
  tube(gear, steel, [0, 1.8, -5.11], [0, 0.31, -5.24], 0.108)
  tube(gear, edge, [0, 1.6, -4.02], [0, 0.52, -5.24], 0.06)
  const root = new T.Group(),
    wheels = finish(gear)
  root.add(finish(b), finish(glass, 0.6, 0.12), wheels)
  return { root, wheels }
}
export function tender() {
  const b = builder()
  shell(
    b,
    edge,
    [
      [-55, -3, 0.2, 3],
      [-36, -6, 6, 6],
      [27, -5, 8, 5],
      [49, -5, 7, 5],
      [50, -5, 0.1, 3],
    ],
    0,
    10,
  )
  b.box(edge, 0, -1, 0, 13, 2, 86)
  b.box(steel, 0, 2, -3, 11, 5, 48)
  b.box(steel, 0, 6, -13, 10, 6, 16)
  b.box(dark, 0, 9, -13, 10.4, 1.3, 16.4)
  b.box(steel, 0, 10, -13, 11, 0.6, 17)
  for (const z of [-9, 8]) {
    tube(b, edge, [0, 5, z], [0, 24, z], 1.7, 0.26)
    for (let i = 0; i < 3; i++) b.box(dark, 0, 14 + i * 3, z, 10 - i * 2, 0.55, 0.68)
    b.colorize(new T.SphereGeometry(1.8, 10, 8).toNonIndexed().translate(0, 24, z), steel)
  }
  return finish(b)
}
export function carrierHull(low: boolean) {
  const b = builder()
  // Hull loft, hangar openings, overhanging sponsons and catwalks.
  shell(
    b,
    edge,
    [
      [-151, -3, 0.3, 3],
      [-130, -12, 17, 10],
      [-87, -14, 26, 13],
      [80, -15, 29, 14],
      [145, -13, 23, 12],
      [151, -10, 1, 1],
    ],
    0,
    12,
  )
  b.box(edge, 0, -6, 0, 47, 11, 268)
  b.box(dark, 0, -2.3, 0, 62, 3.7, 287)
  b.box(edge, 0, -0.64, 0, 68, 1.21, 300)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const z = -130 + i * 20
      b.box(0x374651, s * 29, -4, z, 5, 5, 18)
      b.box(rubber, s * 31.55, -4, z, 0.2, 3.4, 14)
      b.box(steel, s * 32, -5.86, z, 3, 0.28, 19)
      for (let j = 0; j < 4; j++)
        tube(b, edge, [s * 27, -10, z + j * 4 - 6], [s * 33, -1, z + j * 4 - 6], 0.44)
    }
    b.box(steel, s * 35, -0.54, 0, 2.2, 0.26, 299)
    for (const h of [0.06, 0.55]) b.box(steel, s * 36, h, 0, 0.06, 0.065, 299)
    for (let i = -148; i <= 148; i += low ? 4 : 2) b.box(steel, s * 36, 0.08, i, 0.056, 1, 0.056)
  }
  // Deck-edge service platforms and port-side overhang.
  b.box(edge, -38, -1.1, 57, 8, 1.8, 76)
  for (let i = 0; i < 8; i++) tube(b, steel, [-31, -6, 24 + i * 10], [-41, -1, 24 + i * 10], 0.33)
  for (const z of [39, 79]) {
    b.box(0x56636a, -38, -0.15, z, 7.8, 0.14, 27)
    for (const x of [-41, -35]) b.box(tip, x, -0.069, z, 0.13, 0.015, 27)
  }
  // Starboard island
  b.box(0x54626d, 23, 6, 14, 10, 13, 39, 0, 0.5)
  for (let i = 0; i < 3; i++) {
    const y = 9 + i * 3.8
    b.box(steel, 23, y, 14, 13, 0.52, 41 - i * 8)
    b.box(0x536574, 23, y + 1.58, 14, 11, 3.16, 39 - i * 8)
    b.box(0x122936, 23, y + 2, 14, 11.3, 1.42, 39.3 - i * 8)
    for (let k = 0; k < 18 - i * 4; k++)
      b.box(steel, 23, y + 2, 14 - (18 - i * 4) + k * 2, 11.44, 1.59, 0.106)
  }
  for (let i = 0; i < 13; i++) {
    const z = -4 + i * 3
    b.box(0x47545d, 17.93, 4.3, z, 0.17, 8.5, 0.13)
    b.disk(dark, 17.92, 6.4, z + 1.4, 0.39, 0.26)
    b.box(steel, 17.6, 3.8, z, 0.8, 0.15, 3)
    b.box(steel, 17.17, 4.24, z, 0.06, 1, 0.07)
    b.box(steel, 17.17, 4.73, z, 0.06, 0.05, 3)
  }
  for (const x of [19, 21, 23, 25, 27]) {
    b.box(steel, x, 3.96, 33.56, 0.11, 7.9, 0.14)
    b.box(dark, x + 0.7, 1.6, 33.58, 1.1, 2.76, 0.15)
    b.box(0xf0ca65, x + 0.7, 3.15, 33.69, 0.88, 0.13, 0.08)
    b.disk(steel, x, 5.6, 33.57, 0.48, 0.26, true)
    b.disk(rubber, x, 5.6, 33.72, 0.41, 0.09, true)
  }
  b.box(steel, 23, 7.44, 33.97, 11, 0.21, 1.12)
  b.box(steel, 23, 8.25, 34.48, 11, 0.08, 0.08)
  for (let i = 0; i < 11; i++) b.box(steel, 18 + i, 7.9, 34.48, 0.08, 0.87, 0.08)
  b.box(steel, 23, 20, 14, 13, 0.52, 25)
  for (const z of [7, 21]) {
    tube(b, edge, [23, 20, z], [23, 39, z], 1.36, 0.13)
    for (let j = 0; j < 4; j++) {
      b.box(edge, 23, 22 + 3 * j, z, 11 - j * 2, 0.29, 1.4)
      for (const s of [-1, 1])
        tube(b, steel, [23 + s * (5 - j), 22 + j * 3, z], [23 + s * (5 - j), 25 + j * 3, z], 0.063)
    }
    b.box(dark, 23, 33, z, 6, 2.7, 0.6)
    b.colorize(new T.SphereGeometry(2.3, 16, 12).toNonIndexed().translate(20, 22, z + 4), steel)
  }
  return finish(b)
}
export function personnel() {
  const b = builder()
  for (const [x, z, c] of [
    [-15, 30, tip],
    [5, 33, tip],
    [6, 34, 0xce482e],
    [14, 46, 0x4cb7a3],
    [9, -15, tip],
    [-21, 52, 0x96374a],
    [-24, -22, tip],
  ] as const) {
    for (const s of [-1, 1]) {
      tube(b, dark, [x + s * 0.17, 0.12, z], [x + s * 0.117, 0.89, z], 0.106, 0.126)
      b.box(rubber, x + s * 0.17, 0.09, z - 0.04, 0.24, 0.17, 0.41)
      tube(b, c, [x + s * 0.207, 1.42, z], [x + s * 0.48, 1.21, z], 0.099)
      tube(b, c, [x + s * 0.48, 1.21, z], [x + s * 0.59, c === tip ? 1.64 : 0.92, z], 0.081)
    }
    tube(b, c, [x, 0.8, z], [x, 1.49, z], 0.22, 0.284)
    b.box(steel, x, 1.25, z + 0.239, 0.39, 0.07, 0.049)
    b.box(dark, x, 1.15, z + 0.235, 0.13, 0.52, 0.07)
    b.box(rubber, x, 1.75, z + 0.138, 0.29, 0.115, 0.136)
    tube(b, dark, [x, 1.5, z], [x, 1.76, z], 0.153)
    b.colorize(new T.SphereGeometry(0.19, 10, 8).toNonIndexed().translate(x, 1.76, z), c)
  }
  return finish(b, 0.06, 0.78)
}
