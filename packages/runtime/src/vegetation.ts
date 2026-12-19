import { meadow, surfaceResponse } from './understory.ts'
import * as T from 'three'
import { spruce, needles, crag } from './spruce.ts'
import { hash, type Land } from './land.ts'
import { scatter, type Species } from './scatter.ts'
import type { Entity } from './format.ts'

type V = [number, number, number]
function treeOrGrass(plant: boolean, far: boolean) {
  const positions: number[] = [],
    colors: number[] = []
  function triangle(a: V, b: V, c: V, tint: T.Color, top: number) {
    positions.push(...a, ...b, ...c)
    const { r, g, b: blue } = tint
    colors.push(r, g, blue, r, g, blue, r * top, g * top, blue * top)
  }
  const circle = (a: number, y: number, r: number): V => [Math.cos(a) * r, y, Math.sin(a) * r]
  const tone = new T.Color()
  if (plant) {
    const count = far ? 5 : 7
    tone.set('#63402c')
    for (let k = 0; k < count; k++) {
      const a = (k * 2 * Math.PI) / count,
        b = ((k + 1) * 2 * Math.PI) / count
      triangle(circle(a, -0.55, 0.2), circle(b, -0.55, 0.2), circle(a, 3.9, 0.055), tone, 0.6)
      triangle(circle(a, 3.9, 0.055), circle(b, -0.55, 0.2), circle(b, 3.9, 0.055), tone, 0.6)
    }
    const crown = new T.Color('#799d54')
    const levels = far ? 4 : 7,
      branches = far ? 5 : 12
    for (let level = 0; level < levels; level++) {
      const t = level / levels,
        y = 0.85 + 4.15 * t,
        r = 1.18 * (1 - 0.78 * t)
      for (let k = 0; k < branches; k++) {
        const step = (Math.PI * 2) / branches,
          a = k * step + level * 2.4
        const variation = hash(k, level, 64)
        tone
          .set('#18492f')
          .lerp(crown, 0.48 * t + 0.25 * variation)
          .multiplyScalar(0.75 + variation * 0.42)
        const peak: V = [0.045, y + (far ? 2.05 : 1.45) - 0.35 * t, 0]
        const left = circle(a, y, r * 0.82),
          right = circle(a + step, y, r * 0.82)
        if (far) triangle(left, right, peak, tone, 1.4)
        else {
          const branch = circle(
            a + step * 0.5,
            y - 0.16 - 0.31 * variation,
            r * (0.98 + 0.29 * variation),
          )
          triangle(left, branch, peak, tone, 1.42)
          triangle(branch, right, peak, tone, 1.35)
        }
      }
    }
  } else {
    for (let k = 0; k < 8; k++) {
      const a = k * 2.4,
        h = hash(k, 47, 21),
        r = h * 0.24
      tone.set('#748337').multiplyScalar(0.54 + h * 0.55)
      triangle(
        circle(a - 0.21, -0.065, r + 0.04),
        circle(a + 0.21, -0.065, r + 0.04),
        circle(a, 0.17 + 0.23 * h, r + 0.105),
        tone,
        2.05,
      )
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
function boulder() {
  const g = new T.DodecahedronGeometry(1, 0)
  const pos = g.getAttribute('position'),
    colors: number[] = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    pos.setXYZ(i, x * (1 + 0.15 * y), y * 0.87 + 0.1 * x, z * 0.8)
    const c = 0.135 + 0.06 * (1 + y)
    colors.push(c, c * 0.98, c * 0.93)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
export class Vegetation {
  material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: T.DoubleSide })
  readonly wind = new T.Vector3()
  private grass = this.material.clone()
  private rock = this.material.clone()
  private tree = this.material.clone()
  private grain: T.Texture
  private cover: T.Vector2
  constructor(grain: T.Texture, cover: T.Vector2) {
    this.grain = grain
    this.cover = cover
    surfaceResponse(this.grass, 'grass', this.wind, cover, grain)
    surfaceResponse(this.tree, 'tree', this.wind, cover, grain)
    surfaceResponse(this.rock, 'rock', this.wind, cover, grain)
  }
  private shapes = {
    trees: treeOrGrass(true, false),
    pine: treeOrGrass(true, true),
    grass: treeOrGrass(false, false),
    meadow: meadow(),
    rocks: boulder(),
  }
  private foliage?: T.MeshStandardMaterial
  private fine?: { near: T.BufferGeometry; far: T.BufferGeometry; rocks: T.BufferGeometry }
  private forest() {
    if (!this.fine) {
      this.fine = { near: spruce(false), far: spruce(true), rocks: crag() }
      this.foliage = new T.MeshStandardMaterial({
        map: needles(),
        alphaTest: 0.32,
        side: T.DoubleSide,
        vertexColors: true,
        roughness: 0.94,
      })
      surfaceResponse(this.foliage, 'tree', this.wind, this.cover, this.grain)
    }
    return this.fine
  }
  private transform = new T.Object3D()
  private color = new T.Color()
  populate(
    parent: T.Object3D,
    l: Land,
    i: number,
    j: number,
    step: number,
    low: boolean,
    entities: Entity[],
  ) {
    const batches: T.InstancedMesh[] = []
    for (const kind of ['trees', 'rocks', 'grass'] as Species[]) {
      const grass = kind === 'grass',
        far = step > 1
      if ((grass && far) || (kind === 'rocks' && step > 2) || step > 4) continue
      const fraction = grass ? (low ? 0.28 : 1) : step === 4 ? (low ? 0.26 : 0.58) : 1
      const points = scatter(l, i, j, kind, entities, fraction)
      if (!points.length) continue
      const detailed = l.look?.conifers
      const shape =
        grass && detailed && !low
          ? this.shapes.meadow
          : kind === 'trees' && detailed
            ? far || low
              ? this.forest().far
              : this.forest().near
            : kind === 'rocks' && detailed && !low && !far
              ? this.forest().rocks
              : kind === 'trees' && (far || low)
                ? this.shapes.pine
                : this.shapes[kind]
      const mesh = new T.InstancedMesh(
        shape,
        grass
          ? this.grass
          : kind === 'trees'
            ? detailed
              ? this.foliage!
              : this.tree
            : detailed && !far && !low
              ? this.rock
              : this.material,
        points.length,
      )
      mesh.name = kind
      mesh.castShadow = !grass && !far
      mesh.receiveShadow = !far
      points.forEach((p, k) => {
        const m = this.transform
        m.position.set(p.x, p.y - (kind === 'rocks' ? 0.18 : far ? 0.3 : 0), p.z)
        m.rotation.set(0, p.turn, 0)
        m.scale.set(p.size, p.size * (0.85 + 0.3 * p.tint), p.size)
        m.updateMatrix()
        mesh.setMatrixAt(k, m.matrix)
        this.color.setRGB(0.74 + p.tint * 0.48, 0.81 + p.tint * 0.28, 0.81 + p.tint * 0.26)
        mesh.setColorAt(k, this.color)
      })
      mesh.computeBoundingSphere()
      parent.add(mesh)
      batches.push(mesh)
    }
    return batches
  }
  dispose() {
    this.foliage?.map?.dispose()
    this.foliage?.dispose()
    if (this.fine) for (const g of Object.values(this.fine)) g.dispose()
    this.grass.dispose()
    this.rock.dispose()
    this.tree.dispose()
    this.material.dispose()
    for (const g of Object.values(this.shapes)) g.dispose()
  }
}
