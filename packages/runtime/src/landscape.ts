import * as T from 'three'
import { lattice, visibleTiles, side, type Land } from './land.ts'
import { atmosphere } from './environment/sky'
import type { Level } from './format'

type Tile = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  step: number
  i: number
  j: number
}
function surface(l: Land, i: number, j: number, step: number) {
  const verts: number[] = [],
    normals: number[] = [],
    indices: number[] = []
  const n = side / step,
    stride = n + 1
  const vector = new T.Vector3()
  for (let v = 0; v <= n; v++)
    for (let u = 0; u <= n; u++) {
      const x = i * side + u * step,
        z = j * side + v * step
      verts.push(x, lattice(l, x, z), z)
      vector
        .set(
          lattice(l, x - 1, z) - lattice(l, x + 1, z),
          2,
          lattice(l, x, z - 1) - lattice(l, x, z + 1),
        )
        .normalize()
      normals.push(vector.x, vector.y, vector.z)
      const a = v * stride + u
      if (u < n && v < n) indices.push(a, a + stride, a + stride + 1, a, a + stride + 1, a + 1)
    }
  // Vertical skirts cover transitions between different grid resolutions.
  const edges = [
    (k: number) => k,
    (k: number) => n + k * stride,
    (k: number) => stride * stride - 1 - k,
    (k: number) => (n - k) * stride,
  ]
  for (const edge of edges) {
    const start = verts.length / 3
    for (let k = 0; k <= n; k++) {
      const a = edge(k),
        p = 3 * a
      verts.push(verts[p]!, verts[p + 1]! - 16, verts[p + 2]!)
      normals.push(normals[p]!, normals[p + 1]!, normals[p + 2]!)
      if (k < n) indices.push(a, edge(k + 1), start + k, start + k, edge(k + 1), start + k + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  return geo
}
export class Landscape {
  root = new T.Group()
  material = new T.MeshStandardMaterial({ color: 0x849956, roughness: 0.91, side: T.DoubleSide })
  sky: ReturnType<typeof atmosphere>
  tiles = new Map<string, Tile>()
  data: Land
  private last = ''
  constructor(level: Level) {
    this.data = level.land!
    this.sky = atmosphere(level.light, 0.008)
    this.root.add(this.sky.sky)
  }
  sync(next: Land) {
    const old = this.data
    this.data = next
    if (old === next) return
    this.last = ''
    const all = old.relief !== next.relief || old.seed !== next.seed
    for (const [id, tile] of this.tiles) {
      let changed = all
      for (let x = tile.i - 1; x <= tile.i + 1 && !changed; x++)
        for (let z = tile.j - 1; z <= tile.j + 1; z++) {
          const key = x + ',' + z
          if (old.tiles[key] !== next.tiles[key]) changed = true
        }
      if (changed) this.drop(id, tile)
    }
  }
  private drop(id: string, tile: Tile) {
    tile.mesh.removeFromParent()
    tile.mesh.geometry.dispose()
    this.tiles.delete(id)
  }
  update(x: number, z: number, radius: number) {
    const key = Math.floor(x / side) + ',' + Math.floor(z / side) + ':' + radius
    if (this.last === key) return
    this.last = key
    const needed = visibleTiles(this.data, x, z, radius)
    const keep = new Set(needed.map((t) => t.id))
    for (const [id, tile] of this.tiles) if (!keep.has(id)) this.drop(id, tile)
    for (const { id, i, j, step } of needed) {
      const old = this.tiles.get(id)
      if (old?.step === step) continue
      if (old) this.drop(id, old)
      const mesh = new T.Mesh(surface(this.data, i, j, step), this.material)
      mesh.receiveShadow = true
      this.tiles.set(id, { i, j, mesh, step })
      this.root.add(mesh)
    }
  }
  hit(ray: T.Raycaster) {
    return (
      ray.intersectObjects(
        Array.from(this.tiles.values(), (t) => t.mesh),
        false,
      )[0]?.point ?? null
    )
  }
  dispose() {
    for (const [id, tile] of this.tiles) this.drop(id, tile)
    this.material.dispose()
    this.sky.sky.geometry.dispose()
    this.sky.sky.material.dispose()
    this.root.removeFromParent()
  }
}
