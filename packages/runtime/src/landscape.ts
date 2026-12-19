import { harmonics, seaState } from './ocean.ts'
import * as T from 'three'
import { crossing, dirtyPaths } from './paths.ts'
import { ocean } from './environment/sea.ts'
import { Caverns } from './caves.ts'
import { Waterways, PathGuide } from './waterways.ts'
import { Vegetation } from './vegetation.ts'
import { Soil } from './landMaterial.ts'
import { weights, elevation, lattice, visibleTiles, side, type Land } from './land.ts'
import { atmosphere } from './environment/sky.ts'
import type { Level } from './format'

type Tile = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  batches: T.InstancedMesh[]
  stitch: number
  step: number
  i: number
  j: number
}
function surface(l: Land, i: number, j: number, step: number, stitch: number) {
  const roads: number[] = []
  const splat: number[] = []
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
      // Collapse odd edge samples onto the straight edge of the next coarser tile.
      const edgeZ = (u === 0 && stitch & 1) || (u === n && stitch & 2)
      const edgeX = (v === 0 && stitch & 4) || (v === n && stitch & 8)
      const y =
        edgeZ && v % 2
          ? (lattice(l, x, z - step) + lattice(l, x, z + step)) / 2
          : edgeX && u % 2
            ? (lattice(l, x - step, z) + lattice(l, x + step, z)) / 2
            : lattice(l, x, z)
      verts.push(x, y, z)
      const path = crossing(l.paths, x, z)
      roads.push(path?.path.kind === 'road' ? path.edge : 3)
      vector
        .set(
          lattice(l, x - 1, z) - lattice(l, x + 1, z),
          2,
          lattice(l, x, z - 1) - lattice(l, x, z + 1),
        )
        .normalize()
      splat.push(...weights(l, x, z, y, vector.y))
      normals.push(vector.x, vector.y, vector.z)
      const a = v * stride + u
      if (u < n && v < n) indices.push(a, a + stride, a + stride + 1, a, a + stride + 1, a + 1)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('roadEdge', new T.Float32BufferAttribute(roads, 1))
  geo.setAttribute('blend', new T.Float32BufferAttribute(splat, 4))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  return geo
}
export class Landscape {
  root = new T.Group()
  guide = new PathGuide()
  private sea?: ReturnType<typeof ocean>
  private tide(x: number, z: number, low: boolean) {
    const settings = this.data.sea
    if (this.sea && (!settings || this.low !== low)) {
      this.sea.removeFromParent()
      this.sea.material.dispose()
      this.sea.geometry.dispose()
      this.sea = undefined
    }
    if (!settings) return
    if (!this.sea) {
      this.sea = ocean(this.sky.uniforms, settings.swell, low ? 64 : 144)
      this.root.add(this.sea)
    }
    this.sea.material.uniforms.swell!.value = settings.swell
    this.sea.position.set(
      Math.floor(x / 32) * 32 + 16,
      settings.height + 2,
      Math.floor(z / 32) * 32 + 16,
    )
    const u = this.sea.material.uniforms
    u.basin!.value = !!settings.ocean
    if (settings.ocean) {
      const { foam, clarity } = settings.ocean
      u.coastline!.value.set(foam, clarity)
      harmonics(settings.ocean).forEach((h, i) => u.spectrum!.value[i].set(...h))
      const g = this.sea.geometry,
        pos = g.getAttribute('position'),
        depth = g.getAttribute('bed')
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i),
          pz = pos.getZ(i)
        depth.setX(
          i,
          Math.max(Math.abs(px), Math.abs(pz)) > (low ? 118 : 205)
            ? 80
            : settings.height -
                elevation(this.data, this.sea.position.x + px, this.sea.position.z + pz),
        )
      }
      depth.needsUpdate = true
    }
  }
  private caves = new Caverns()
  private water: Waterways
  private vegetation: Vegetation
  climate(
    t: number,
    s?: { rain: number; snow: number; windX: number; windZ: number; storm?: number },
  ) {
    if (this.sea)
      this.sea.material.uniforms.seaState!.value = seaState(
        Math.hypot(s?.windX ?? 0, s?.windZ ?? 0),
        s?.storm ?? 0,
      )
    this.soil.cover.set(s?.rain ?? 0, s?.snow ?? 0)
    this.vegetation.wind.set(s?.windX ?? 0, s?.windZ ?? 0, t)
  }
  private entities: Level['entities']
  private soil: Soil
  private low = false
  onBatch?: (mesh: T.InstancedMesh) => void
  get stats() {
    let instances = 0,
      geometry = 0
    for (const t of this.tiles.values()) {
      geometry += (t.mesh.geometry.index?.count ?? 0) / 3
      for (const m of t.batches) instances += m.count
    }
    return { instances, geometry, active: this.tiles.size, total: (this.data.size / side) ** 2 }
  }
  sky: ReturnType<typeof atmosphere>
  tiles = new Map<string, Tile>()
  data: Land
  private last = ''
  private ring = new T.LineLoop(
    new T.BufferGeometry().setAttribute(
      'position',
      new T.BufferAttribute(new Float32Array(96 * 3), 3),
    ),
    new T.LineBasicMaterial({
      color: 0xffed96,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  cursor(p?: T.Vector3, radius = 1) {
    this.ring.visible = !!p
    if (!p) return
    const pos = this.ring.geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const a = (i * Math.PI * 2) / pos.count,
        x = p.x + Math.cos(a) * radius,
        z = p.z + Math.sin(a) * radius
      pos.setXYZ(i, x, elevation(this.data, x, z) + 0.08, z)
    }
    pos.needsUpdate = true
  }
  constructor(level: Level) {
    this.entities = level.entities
    this.data = level.land!
    this.soil = new Soil(this.data)
    this.vegetation = new Vegetation(this.soil.texture, this.soil.cover)
    this.sky = atmosphere(level.light, 0.008)
    this.ring.visible = false
    this.ring.frustumCulled = false
    this.ring.renderOrder = 50
    this.water = new Waterways(this.sky.uniforms.time)
    this.caves.sync(this.data.paths)
    this.water.sync(this.data.paths)
    this.root.add(this.sky.sky, this.ring, this.caves.root, this.water.root, this.guide.root)
  }
  textures(level: Level, low: boolean) {
    return this.soil.maps.update(this.data, level.textures ?? [], low ? 256 : 512)
  }
  sync(next: Land, entities = this.entities) {
    const moved = entities !== this.entities
    this.entities = entities
    const old = this.data
    this.data = next
    if (old === next && !moved) return
    if (
      old.paths !== next.paths ||
      old.layers !== next.layers ||
      old.look !== next.look ||
      old.sea?.height !== next.sea?.height
    )
      this.soil.sync(next)
    this.last = ''
    if (old.paths !== next.paths) {
      this.water.sync(next.paths)
      this.caves.sync(next.paths)
    }
    const affected = old.paths !== next.paths ? dirtyPaths(old.paths, next.paths) : undefined
    const all =
      !!old.sea?.ocean !== !!next.sea?.ocean ||
      (next.sea?.ocean && next.sea.height !== old.sea?.height) ||
      old.look?.snowline !== next.look?.snowline ||
      old.island !== next.island ||
      old.heightmap !== next.heightmap ||
      old.size !== next.size ||
      old.relief !== next.relief ||
      old.seed !== next.seed
    for (const tile of this.tiles.values()) {
      let changed = all || affected?.(tile.i * side, tile.j * side, side)
      for (let x = tile.i - 1; x <= tile.i + 1 && !changed; x++)
        for (let z = tile.j - 1; z <= tile.j + 1; z++) {
          const key = x + ',' + z
          if (old.tiles[key] !== next.tiles[key]) changed = true
        }
      if (changed) tile.step = 0
      else if (
        moved ||
        old.look?.conifers !== next.look?.conifers ||
        old.sea?.height !== next.sea?.height ||
        old.nature !== next.nature
      )
        this.populate(tile)
    }
  }
  private clearPlants(tile: Tile) {
    for (const batch of tile.batches) {
      batch.removeFromParent()
      batch.dispose()
    }
    tile.batches = []
  }
  private populate(tile: Tile) {
    this.clearPlants(tile)
    tile.batches = this.vegetation.populate(
      this.root,
      this.data,
      tile.i,
      tile.j,
      tile.step,
      this.low,
      this.entities,
    )
    for (const batch of tile.batches) this.onBatch?.(batch)
  }
  private drop(id: string, tile: Tile) {
    this.clearPlants(tile)
    tile.mesh.removeFromParent()
    tile.mesh.geometry.dispose()
    this.tiles.delete(id)
  }
  update(x: number, z: number, radius: number) {
    const key = Math.floor(x / side) + ',' + Math.floor(z / side) + ':' + radius
    if (this.last === key) return
    this.last = key
    const low = radius <= 3,
      refresh = this.low !== low
    this.sky.uniforms.cloudCost.value = low ? 0 : 1
    this.tide(x, z, low)
    this.low = low
    const needed = visibleTiles(this.data, x, z, radius)
    const keep = new Map(needed.map((t) => [t.id, t.step]))
    for (const [id, tile] of this.tiles) if (!keep.has(id)) this.drop(id, tile)
    for (const { id, i, j, step } of needed) {
      const old = this.tiles.get(id)
      const stitch = [
        [i - 1, j],
        [i + 1, j],
        [i, j - 1],
        [i, j + 1],
      ].reduce((mask, p, k) => mask | ((keep.get(p.join(',')) ?? 0) > step ? 1 << k : 0), 0)
      if (old?.step === step && old.stitch === stitch) {
        if (refresh) this.populate(old)
        continue
      }
      if (old) this.drop(id, old)
      const mesh = new T.Mesh(surface(this.data, i, j, step, stitch), this.soil.material)
      mesh.receiveShadow = true
      const tile = { i, j, mesh, step, stitch, batches: [] }
      this.populate(tile)
      this.tiles.set(id, tile)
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
    this.ring.material.dispose()
    this.ring.geometry.dispose()
    this.vegetation.dispose()
    this.guide.dispose()
    this.water.clear()
    this.sea?.material.dispose()
    this.sea?.geometry.dispose()
    this.caves.dispose()
    this.soil.dispose()
    this.sky.sky.geometry.dispose()
    this.sky.sky.material.dispose()
    this.root.removeFromParent()
  }
}
