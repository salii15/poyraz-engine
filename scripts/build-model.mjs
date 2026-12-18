// Rebuild the static part of the demo from primitives. One vertex-coloured mesh per material.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { writeFileSync, mkdirSync } from 'node:fs'

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}

let seed = 100
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos
const pieces = [],
  windows = []
const ivory = '#fff2d6',
  red = '#e84632',
  iron = '#263951',
  wood = '#99553a'
const glass = '#355576',
  gold = '#ffb82e'
function add(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
  g.computeVertexNormals()
  const colors = new Float32Array(g.attributes.position.count * 3)
  const c = new T.Color(color)
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  if (color === glass || color === '#ffcb4c') windows.push(g)
  else pieces.push(g)
}
function box(x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0) {
  add(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz)
}
function cyl(x, y, z, r1, r2, h, c, n = 12) {
  add(new T.CylinderGeometry(r2, r1, h, n), c, x, y, z)
}
function rock(x, y, z, w, h, d, c) {
  add(
    new T.DodecahedronGeometry(1).rotateY(rand() * pi).scale(w, h, d),
    c,
    x,
    y,
    z,
    0,
    rand() * 0.55,
    rand() * 0.32,
  )
}
function tri(a, b, c, col) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3))
  add(g, col, 0, 0, 0)
}

// Irregular granite cliff and thin turf overhang.
const edge = Array.from({ length: 24 }, (_, i) => {
  const a = (i * pi) / 12,
    s = 0.94 + rand() * 0.12
  return [cos(a) * 4.5 * s, sin(a) * 3.55 * s]
})
const stones = ['#647181', '#89939a', '#505e72', '#aaa79c', '#8596a5']
for (let i = 0; i < edge.length; i++) {
  const [x, z] = edge[i],
    [u, v] = edge[(i + 1) % edge.length]
  const p = (x, z, y, s) => [x * s, y, z * s]
  for (const [base, top, s1, s2, col] of [
    [-0.22, 1.13, 1.09, 0.98, stones[i % 5]],
    [1.13, 1.38, 0.98, 1.02, '#82b840'],
  ]) {
    const a = p(x, z, base, s1),
      b = p(x, z, top, s2),
      c = p(u, v, top, s2),
      d = p(u, v, base, s1)
    tri(a, b, c, col)
    tri(a, c, d, col)
  }
  tri(
    [0, 1.38, 0],
    p(u, v, 1.38, 1.02),
    p(x, z, 1.38, 1.02),
    ['#9ad64c', '#abda52', '#a6d959'][i % 3],
  )
  rock(
    x * 1.02,
    0.38,
    z * 1.02,
    0.66 + rand() * 0.54,
    0.44 + rand() * 0.77,
    0.65 + rand() * 0.45,
    stones[Math.floor(rand() * 5)],
  )
  if (i % 3 !== 1) rock(x * 1.21, 0.04, z * 1.25, 0.52, 0.51, 0.55, stones[i % 5])
}

// Tapered masonry tower, lantern room, railing and finial.
const X = -1.08,
  Z = -0.49
const ring = (y, r, b, h, c, n = 16) => cyl(X, y, Z, r, b, h, c, n)
ring(1.51, 1.22, 1.17, 0.29, '#c2bbab')
ring(1.72, 1.1, 1.1, 0.16, iron)
for (let i = 0; i < 5; i++)
  ring(2.2 + i * 0.8, 1.04 - i * 0.077, 1.04 - (i + 1) * 0.077, 0.8, i % 2 ? red : ivory)
ring(5.91, 0.74, 1.04, 0.22, iron)
ring(6.06, 1.08, 1.08, 0.1, iron)
ring(6.19, 0.69, 0.69, 0.2, red)
ring(6.63, 0.55, 0.55, 0.72, '#ffcb4c', 8)
for (let i = 0; i < 16; i++) {
  const a = (i * pi) / 8
  cyl(X + sin(a) * 0.99, 6.31, Z + cos(a) * 0.99, 0.022, 0.022, 0.45, iron, 6)
  if (i % 2 === 0) cyl(X + sin(a) * 0.55, 6.62, Z + cos(a) * 0.55, 0.048, 0.048, 0.8, iron, 6)
}
for (const y of [6.37, 6.55]) add(new T.TorusGeometry(0.99, 0.027, 5, 16), iron, X, y, Z, pi / 2)
ring(7.04, 0.8, 0.8, 0.12, iron)
ring(7.35, 0.85, 0.14, 0.55, red)
ring(7.69, 0.14, 0.14, 0.15, iron)
ring(7.99, 0.03, 0.026, 0.58, iron, 6)
rock(X, 8.29, Z, 0.085, 0.085, 0.085, gold)
for (const [angle, height, r] of [
  [0.3, 3.8, 0.88],
  [1.77, 5.37, 0.73],
  [-0.65, 5.37, 0.73],
  [1.8, 2.16, 1.02],
]) {
  const pane = (offset, w, h, c) =>
    box(X + sin(angle) * (r + offset), height, Z + cos(angle) * (r + offset), w, h, 0.085, c, angle)
  pane(0, 0.29, 0.47, iron)
  pane(0.05, 0.17, 0.33, glass)
}
box(X, 2.18, Z + 1.02, 0.57, 0.91, 0.13, iron)
box(X, 2.13, Z + 1.1, 0.42, 0.82, 0.07, '#ac5030')
box(X, 2.69, Z + 1.1, 0.83, 0.12, 0.52, red, 0, 0, 0.16)
for (let i = 0; i < 3; i++)
  box(X, 1.42 + 0.1 * i, Z + 1.65 - i * 0.18, 0.81, 0.1 + 0.1 * i, 0.32, '#eee1c3')

// Keeper's house.
const h = 1.69,
  k = 0.05
box(h, 2.03, k, 2.3, 1.32, 1.65, ivory)
box(h, 1.48, k, 2.4, 0.18, 1.74, '#c86b42')
for (const side of [-1, 1]) {
  box(h, 3.01, k + side * 0.52, 2.72, 0.15, 1.36, red, 0, 0, side * 0.64)
  const x = h + side * 1.15
  const a = [x, 2.68, k - 0.83],
    b = [x, 3.39, k],
    c = [x, 2.68, k + 0.83]
  tri(...(side > 0 ? [a, b, c] : [c, b, a]), ivory)
  box(h + side * 0.71, 2.1, k + 0.846, 0.46, 0.61, 0.085, iron)
  box(h + side * 0.71, 2.1, k + 0.9, 0.34, 0.49, 0.046, glass)
  box(h + side * 0.71, 2.1, k + 0.93, 0.04, 0.49, 0.02, ivory)
  box(h + side * 0.71, 2.1, k + 0.93, 0.38, 0.035, 0.02, ivory)
  box(h + side * 0.71, 1.78, k + 0.9, 0.61, 0.07, 0.2, red)
}
box(h, 1.92, k + 0.85, 0.48, 1.07, 0.1, '#247577')
box(h, 2.14, k + 0.91, 0.26, 0.35, 0.04, glass)
box(h, 1.43, k + 1, 0.73, 0.11, 0.4, '#ffe2b2')
box(h + 0.77, 3.32, k - 0.24, 0.33, 0.99, 0.38, '#b85535')
box(h + 0.77, 3.84, k - 0.24, 0.46, 0.13, 0.48, iron)
box(h + 1.16, 2.3, k, 0.08, 0.65, 0.48, glass)
box(h + 1.22, 2.3, k, 0.05, 0.04, 0.48, ivory)
box(h + 1.22, 2.3, k, 0.05, 0.65, 0.04, ivory)

// Pines, shrubs and flowers.
function pine(x, z, s) {
  cyl(x, 1.38 + s * 0.22, z, s * 0.094, s * 0.073, s * 0.52, wood, 7)
  for (let j = 0; j < 3; j++)
    cyl(
      x,
      1.38 + s * (0.72 + j * 0.405),
      z,
      s * (0.54 - 0.093 * j),
      0,
      s * 1.12,
      ['#106456', '#128561', '#30a768'][j],
      7,
    )
}
for (const a of [
  [-3.3, 0.42, 1.12],
  [-2.9, 1.63, 0.77],
  [-3.14, -1.15, 1.5],
  [-2.23, -2, 1.14],
  [0.6, -2.28, 1.24],
  [1.6, -2.04, 0.92],
  [3.2, -0.98, 1.25],
  [3.51, 0.4, 0.84],
  [2.97, 1.55, 0.52],
])
  pine(...a)
for (let i = 0; i < 55; i++) {
  const a = rand() * pi * 2,
    x = cos(a) * 3.81,
    z = sin(a) * 2.91
  if (z > 1.8 && x > -1.55 && x < 2) continue
  rock(
    x,
    1.43,
    z,
    0.22 + rand() * 0.29,
    0.18 + rand() * 0.31,
    0.33,
    ['#5ea93a', '#3b9740', '#8bb838'][i % 3],
  )
}
for (let i = 0; i < 90; i++) {
  const a = rand() * pi * 2,
    x = cos(a) * (2.2 + rand() * 1.76),
    z = sin(a) * (1.8 + rand() * 1.19)
  if (z < 1.24 || (x > -1.46 && x < 1.93 && z < 2.2) || Math.abs(x - 0.44) < 0.55) continue
  cyl(x, 1.48, z, 0.021, 0.021, 0.22, '#448938', 4)
  rock(x, 1.6, z, 0.072, 0.072, 0.072, [gold, ivory, '#ff7950'][i % 3])
}
for (const [x, z] of [
  [-1, 1.57],
  [-0.64, 1.93],
  [-0.18, 2.19],
  [0.35, 2.3],
  [0.47, 2.78],
  [0.6, 3.23],
  [0.85, 2.07],
  [1.23, 1.72],
  [1.6, 1.44],
]) {
  cyl(x, 1.395, z, 0.33, 0.32, 0.04, '#f7d299', 7)
}
// White picket fence and timber landing.
for (let i = 0; i < 5; i++) box(-2.45 + i * 0.41, 1.68, 2.35 + i * 0.18, 0.09, 0.61, 0.09, ivory)
for (const y of [1.62, 1.84]) box(-1.63, y, 2.71, 1.91, 0.075, 0.08, ivory, -0.415)
for (let i = 0; i < 12; i++)
  box(
    0.64,
    Math.max(0.53, 1.35 - i * 0.14),
    3.56 + i * 0.265,
    1.21,
    0.16,
    0.25,
    i % 2 ? '#bb753f' : '#d88b52',
  )
for (const z of [3.72, 5.18, 6.32])
  for (const x of [0.09, 1.19]) {
    const y = z < 4 ? 1.59 : 0.86
    cyl(x, y * 0.5, z, 0.097, 0.097, y, wood, 8)
    cyl(x, y, z, 0.099, 0.099, 0.04, '#e5b475', 8)
  }
for (const x of [0.28, 1.02]) box(x, 0.39, 5.64, 0.13, 0.18, 1.7, wood)

// Keep scenery draw calls low on mobile.
const mesh = new T.Mesh(
  mergeGeometries(pieces),
  new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
)
mesh.name = 'FenerAdasi'
const lights = new T.Mesh(
  mergeGeometries(windows),
  new T.MeshStandardMaterial({ vertexColors: true }),
)
lights.name = 'Windows'
mesh.add(lights)
const glb = await new GLTFExporter().parseAsync(mesh, { binary: true })
mkdirSync('games/island/assets', { recursive: true })
writeFileSync('games/island/assets/island.glb', new Uint8Array(glb))
console.log(
  (mesh.geometry.attributes.position.count + lights.geometry.attributes.position.count) / 3,
  'triangles,',
  glb.byteLength,
  'bytes',
)
