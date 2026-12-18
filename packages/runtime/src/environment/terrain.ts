import { shadowLayer, type Settings } from '../lod'
import { shading } from '../shading'
import * as T from 'three'
import type { Level } from '../format'
function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function height(x: number, z: number) {
  const cliff = Math.max(0, x - 8, Math.abs(z) - 104)
  const beach = Math.max(0, -x - 8)
  const ridges =
    Math.sin(z * 0.07 + x * 0.11) * 0.28 +
    Math.cos(z * 0.19 - x * 0.13) * 0.15 +
    Math.sin(x * 0.8 + z * 0.45) * 0.068 +
    Math.cos(x * 1.91 - z * 0.41) * 0.028
  return (
    0.06 +
    cliff * (0.45 + ridges * 0.78) -
    beach * (0.44 + 0.13 * Math.sin(z * 0.24) + ridges * 0.28)
  )
}
function grit(rand: () => number) {
  const a = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < a.length; i += 4) {
    const v = 120 + rand() * 135
    a[i] = a[i + 1] = a[i + 2] = v
    a[i + 3] = 255
  }
  const t = new T.DataTexture(a, 256, 256)
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(38, 64)
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
// One crown layer, formed by overlapping sprays that taper towards the trunk.
function crown(rand: () => number, sprays = 18) {
  const xyz: number[] = [],
    rgb: number[] = []
  for (let i = 0; i < sprays; i++) {
    const angle = i * 2.4,
      s = Math.sin(angle),
      c = Math.cos(angle)
    const r = 0.65 + rand() * 0.45,
      y = rand() * 0.32 - 0.5
    for (let j = 0; j < 3; j++) {
      const t = (j + 1) / 3,
        d = r * t,
        w = 0.35 - 0.13 * t
      xyz.push(
        0,
        0.52 - t * 0.18,
        0,
        d * c - w * s,
        y + 0.38 * (1 - t),
        d * s + w * c,
        d * c + w * s,
        y + 0.43 * (1 - t),
        d * s - w * c,
      )
      const v = 0.5 + rand() * 0.45
      rgb.push(0.44, 0.54, 0.35, v, v, v * 0.72, 1, 1, 0.91)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.computeVertexNormals()
  return g
}
export function landscape(level: Level) {
  const group = new T.Group()
  const rand = random(27)
  const opts = level.coast!
  const mobile = matchMedia('(pointer: coarse)').matches
  const geo = new T.PlaneGeometry(192, 352, 192, 280).rotateX(-Math.PI / 2).translate(48, 0, 0)
  const pos = geo.getAttribute('position')
  const colors = []
  const grass = { forest: 0x85894a, snow: 0xe4f0ff, desert: 0xd39354 }[level.theme]
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const y = height(x, z)
    pos.setY(i, y)
    const c = new T.Color(y < -0.4 ? 0xdcbf91 : y > 23 ? 0x716c66 : y > 2 ? 0x566034 : grass)
    if (x > 8 && Math.abs(height(x + 1, z) - y) > 0.88) c.set(0x756659)
    c.multiplyScalar(0.62 + 0.52 * rand() + 0.13 * Math.cos(z * 0.9 + x * 0.5))
    colors.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const grain = grit(rand)
  const ground = new T.Mesh(geo, new T.MeshStandardMaterial({ map: grain, vertexColors: true }))
  ground.receiveShadow = true
  group.add(ground)
  const asphalt = grain.clone()
  asphalt.repeat.set(2, 44)
  const road = new T.Mesh(
    new T.PlaneGeometry(9, 208).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0x484746, map: asphalt, roughness: 0.82 }),
  )
  shading(road.material, { shader: 'asphalt', detail: 0.87, wet: 0.15 })
  road.position.y = 0.077
  road.receiveShadow = true
  group.add(road)
  const box = new T.BoxGeometry()
  const batches = new Map<T.BufferGeometry, T.InstancedMesh>()
  const counter = new Map<T.BufferGeometry, number>()
  const temp = new T.Object3D()
  function put(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
    tint = 1,
  ) {
    let mesh = batches.get(g)
    if (!mesh) {
      mesh = new T.InstancedMesh(
        g,
        new T.MeshStandardMaterial({
          roughness: 0.9,
          side: T.DoubleSide,
          vertexColors: !!g.getAttribute('color'),
          map: g === stone ? grain : null,
        }),
        counter.get(g) ?? 0,
      )
      if (g === stone)
        shading(mesh.material as T.MeshStandardMaterial, {
          shader: 'basalt',
          repeat: 2,
          detail: 0.85,
        })
      mesh.count = 0
      mesh.castShadow = mesh.receiveShadow = true
      batches.set(g, mesh)
      group.add(mesh)
    }
    temp.position.set(x, y, z)
    temp.rotation.y = angle
    temp.scale.set(w, h, d)
    temp.updateMatrix()
    mesh.setMatrixAt(mesh.count, temp.matrix)
    mesh.setColorAt(mesh.count++, new T.Color(color).multiplyScalar(tint))
  }
  const stone = new T.IcosahedronGeometry(1, 1),
    pine = crown(rand),
    treeProxy = new T.ConeGeometry(1, 1, 6),
    rockProxy = new T.IcosahedronGeometry(1),
    blade = new T.ConeGeometry(0.05, 1, 3)
  const point = new T.Vector3(),
    vertices = stone.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    point.fromBufferAttribute(vertices, i)
    const f = 1 + 0.16 * Math.sin(point.y * 12 + point.x * 8) + 0.1 * Math.cos(point.z * 5)
    vertices.setXYZ(i, point.x * f, point.y * f, point.z * f)
  }
  stone.computeVertexNormals()
  counter.set(treeProxy, 520)
  counter.set(rockProxy, 660)
  counter.set(box, 1400)
  counter.set(stone, 800)
  counter.set(pine, 2700)
  counter.set(blade, 8500)
  for (let i = -100; i <= 100; i += 5) {
    put(box, 0, 0.082, i, 0.105, 0.006, 2.65, 0xe5bc62)
    put(box, -5, 0.56, i, 0.13, 1, 0.14, 0x393933)
    put(box, -5, 1.05, i, 0.14, 0.14, 0.15, 0xffc451)
  }
  for (const s of [-1, 1]) put(box, s * 4.27, 0.082, 0, 0.095, 0.006, 208, 0xece2d6)
  put(box, -5, 0.8, 0, 0.115, 0.23, 206, 0x838481)
  for (let i = 0; i < (mobile ? 350 : 650); i++) {
    const z = rand() * 248 - 124
    const x = i < 170 ? -10 - rand() * 8 : 10 + rand() * 56
    const r = Math.min(Math.abs(x) - 7.8, 0.23 + rand() ** 3 * (x < 0 ? 2.9 : 5))
    put(rockProxy, x, height(x, z), z, r, r, r * 1.25, 0)
    put(
      stone,
      x,
      height(x, z),
      z,
      r,
      r * (0.56 + rand()),
      r * 1.3,
      0x736859,
      rand() * 6,
      0.46 + rand() * 0.63,
    )
  }
  if (opts.trees) {
    for (let i = 0; i < (mobile ? 220 : 510); i++) {
      const x = i < 12 ? -7.3 : 10 + rand() ** 1.6 * 52,
        z = rand() * 214 - 107
      const h = 2 + rand() * 9,
        y = height(x, z)
      put(treeProxy, x, y + 0.61 * h, z, 0.18 * h, 0.91 * h, 0.18 * h, 0)
      put(box, x, y + 0.21 * h, z, 0.036 * h, h * 0.68, h * 0.037, 0x403225)
      for (let k = 0; k < 5; k++) {
        const w = h * (0.195 - k * 0.023)
        put(
          pine,
          x,
          y + h * (0.4 + k * 0.105),
          z,
          w,
          h * 0.43,
          w,
          level.theme === 'snow' ? 0x9aaaa4 : 0x335530,
          k * 2,
          0.8 + rand() * 0.88,
        )
      }
    }
    for (let i = 0; i < (mobile ? 2800 : 8000); i++) {
      const x = (i % 2 ? -1 : 1) * (4.54 + rand() * 4.9),
        z = rand() * 188 - 94,
        h = 0.08 + rand() ** 2 * 0.52
      put(blade, x, height(x, z) + h * 0.42, z, 1.3, h, 1, grass, rand() * 6, 0.52 + rand() * 1.28)
    }
  }
  const cells: { mesh: T.InstancedMesh; levels: T.BufferGeometry[]; z: number; grass: boolean }[] =
    []
  const shadows: T.InstancedMesh[] = []
  const extras = new Set<T.BufferGeometry>()

  for (const [geo, batch] of batches) {
    if (geo === box) continue
    if (geo === treeProxy || geo === rockProxy) {
      shadows.push(batch)
      batch.layers.set(shadowLayer)
      batch.receiveShadow = false
      continue
    }
    const levels =
      geo === pine
        ? [pine, crown(random(9), 9), crown(random(7), 4)]
        : geo === stone
          ? [stone, new T.IcosahedronGeometry(1), new T.IcosahedronGeometry(1)]
          : [geo, geo, geo]

    for (const variant of levels) if (variant !== geo) extras.add(variant)
    // Spatial cells keep distant foliage out of the camera and shadow frusta.
    const buckets = new Map<number, number[]>()
    for (let i = 0; i < batch.count; i++) {
      const bin = Math.floor(batch.instanceMatrix.array[i * 16 + 14]! / 28)
      if (!buckets.has(bin)) buckets.set(bin, [])
      buckets.get(bin)!.push(i)
    }
    for (const [bin, list] of buckets) {
      const mesh = new T.InstancedMesh(geo, batch.material, list.length)
      mesh.receiveShadow = true
      list.forEach((source, i) => {
        batch.getMatrixAt(source, temp.matrix)
        mesh.setMatrixAt(i, temp.matrix)
        const color = new T.Color()
        batch.getColorAt(source, color)
        mesh.setColorAt(i, color)
      })
      mesh.computeBoundingSphere()
      cells.push({ mesh, levels, z: bin * 28 + 14, grass: geo === blade })
      group.add(mesh)
    }
    group.remove(batch)
    batch.dispose()
  }
  function update(z: number, settings: Settings) {
    for (const proxy of shadows) proxy.visible = settings.proxies
    for (const cell of cells) {
      const d = Math.abs(cell.z - z) / settings.bias
      cell.mesh.visible = !settings.lod || !cell.grass || d < 57
      cell.mesh.geometry = cell.levels[!settings.lod || d < 32 ? 0 : d < 70 ? 1 : 2]!
      cell.mesh.castShadow = !settings.proxies
    }
  }
  function dispose() {
    for (const c of cells) c.mesh.geometry = c.levels[0]!
    for (const g of extras) g.dispose()
  }
  return { group, update, dispose, road, ground }
}
