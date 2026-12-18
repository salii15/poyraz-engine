import * as T from 'three'
import { MeshoptSimplifier as simplify } from 'meshoptimizer/simplifier'
import type { Entity } from './format'
export const ready = simplify.ready
export type Camera = T.OrthographicCamera | T.PerspectiveCamera
export function coverage(camera: Camera, size: number, distance: number) {
  return (
    (size * camera.zoom) /
    (camera instanceof T.OrthographicCamera
      ? camera.top - camera.bottom
      : 2 * Math.max(0.05, distance) * Math.tan((camera.fov * Math.PI) / 360))
  )
}
// Hysteresis prevents oscillation near a boundary during camera movement.
export function tier(ratio: number, previous: number) {
  const t1 = previous === 0 ? 0.18 : 0.22
  const t2 = previous === 2 ? 0.078 : 0.062
  return ratio > t1 ? 0 : ratio > t2 ? 1 : 2
}
export function triangles(g: T.BufferGeometry) {
  return (g.index?.count ?? g.getAttribute('position').count) / 3
}
export function reduce(g: T.BufferGeometry, ratio: number) {
  const p = g.getAttribute('position')
  if (!simplify.supported || triangles(g) < 60 || g.drawRange.count !== Infinity) return g
  const positions = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    positions[i * 3] = p.getX(i)
    positions[i * 3 + 1] = p.getY(i)
    positions[i * 3 + 2] = p.getZ(i)
  }
  let index = g.index
    ? new Uint32Array(g.index.array)
    : Uint32Array.from({ length: p.count }, (_, i) => i)
  // Weld only corners with identical attributes so material and UV seams survive.
  if (!g.index && p.count < 180000) {
    const attrs = Object.values(g.attributes)
    const remap = new Map<string, number>()
    for (let i = 0; i < index.length; i++) {
      let key = ''
      for (const attr of attrs)
        for (let a = 0; a < attr.itemSize; a++)
          key += Math.round(attr.getComponent(i, a) * 1e5) + ','
      const existing = remap.get(key)
      if (existing === undefined) remap.set(key, i)
      else index[i] = existing
    }
  }
  const groups = g.groups.length ? g.groups : [{ start: 0, count: index.length, materialIndex: 0 }]
  const output = new Uint32Array(index.length)
  const lod = new T.BufferGeometry()
  let cursor = 0
  for (const group of groups) {
    const part = index.subarray(group.start, group.start + group.count)
    if (!part.length || part.length % 3 || part.length + cursor > output.length) return g
    const target = Math.max(12, Math.floor((part.length * ratio) / 3) * 3)
    const next =
      target >= part.length
        ? part
        : simplify.simplify(part, positions, 3, target, ratio > 0.4 ? 0.025 : 0.064, ['Sparse'])[0]
    const keep = next.length >= 3 ? next : part
    output.set(keep, cursor)
    if (g.groups.length) lod.addGroup(cursor, keep.length, group.materialIndex)
    cursor += keep.length
  }
  if (cursor >= index.length) return g
  // Only the index buffer changes. Normals, skin weights, UV sets and morph targets stay paired.
  for (const [name, attr] of Object.entries(g.attributes)) lod.setAttribute(name, attr)
  lod.morphAttributes = g.morphAttributes
  lod.morphTargetsRelative = g.morphTargetsRelative
  lod.setIndex(new T.BufferAttribute(output.slice(0, cursor), 1))
  return lod
}
export const defaults = { lod: true, proxies: true, bias: 1 }
export type Settings = typeof defaults
export const shadowLayer = 1
export class Detail {
  private parts: { mesh: T.Mesh; levels: T.BufferGeometry[]; cast: boolean }[] = []
  private proxy?: T.Mesh
  private shape = ''
  private root: T.Group
  private bounds = new T.Box3()
  private size = new T.Vector3()
  private center = new T.Vector3()
  private worldPoint = new T.Vector3()
  counts = [0, 0, 0]
  active = 0
  private meter: ShadowMeter
  constructor(root: T.Group, meter: ShadowMeter) {
    this.meter = meter
    meter.bind(root)
    this.root = root
    root.updateWorldMatrix(true, true)
    const inverse = root.matrixWorld.clone().invert()
    const matrix = new T.Matrix4()
    const variants = new Map<T.BufferGeometry, T.BufferGeometry[]>()
    root.traverse((obj) => {
      if (
        !(obj instanceof T.Mesh) ||
        obj instanceof T.InstancedMesh ||
        obj.material instanceof T.ShaderMaterial
      )
        return
      const g = obj.geometry as T.BufferGeometry
      if (obj instanceof T.SkinnedMesh) obj.computeBoundingBox()
      if (!g.boundingBox) g.computeBoundingBox()
      const local = (obj instanceof T.SkinnedMesh ? obj.boundingBox : g.boundingBox)!.clone()
      this.bounds.union(local.applyMatrix4(matrix.multiplyMatrices(inverse, obj.matrixWorld)))
      let levels = variants.get(g)
      if (!levels) {
        const mid = reduce(g, 0.53),
          low = reduce(g, 0.24)
        levels = [g, mid, triangles(low) < triangles(mid) ? low : mid]
        if (low !== g && levels[2] !== low) low.dispose()
        variants.set(g, levels)
      }
      levels.forEach((l, i) => {
        this.counts[i] = this.counts[i]! + triangles(l)
      })
      this.parts.push({ mesh: obj, levels, cast: obj.castShadow })
    })
    this.bounds.getSize(this.size)
    this.bounds.getCenter(this.center)
  }
  casters() {
    this.root.updateWorldMatrix(true, true)
    return this.parts
      .filter((p) => p.cast)
      .map((p) => ({ geometry: p.levels[0]!, matrix: p.mesh.matrixWorld.clone() }))
  }
  update(camera: Camera, e: Entity, settings: Settings, preview = false, baked = false) {
    const scale = this.root.scale.x
    const distance = this.worldPoint
      .copy(this.center)
      .multiplyScalar(scale)
      .applyQuaternion(this.root.quaternion)
      .add(this.root.position)
      .distanceTo(camera.position)
    const ratio =
      coverage(camera, Math.max(this.size.x, this.size.y, this.size.z) * scale, distance) *
      settings.bias
    const next =
      !settings.lod || e.lod === 'full'
        ? 0
        : e.lod === 'medium'
          ? 1
          : e.lod === 'low'
            ? 2
            : tier(ratio, this.active)
    this.active = next
    const mode = baked ? 'off' : (e.shadow ?? 'auto')
    const automatic =
      settings.proxies &&
      mode === 'auto' &&
      e.kind !== 'gate' &&
      this.counts[0]! > 90 &&
      (next > 0 || ratio < 0.23)
    const shape =
      mode === 'oval' || mode === 'box'
        ? mode
        : automatic
          ? ['crate', 'fence', 'pillar', 'chest'].includes(e.kind)
            ? 'box'
            : 'oval'
          : ''
    if (shape && this.shape !== shape && !this.bounds.isEmpty()) {
      this.removeProxy()
      this.shape = shape
      this.proxy = new T.Mesh(
        shape === 'box' ? new T.BoxGeometry() : new T.IcosahedronGeometry(0.52, 0),
        new T.MeshBasicMaterial({
          color: 0x37eed5,
          transparent: true,
          opacity: 0.52,
          depthTest: false,
          depthWrite: false,
        }),
      )
      this.proxy.name = 'ShadowProxy'
      this.proxy.layers.set(shadowLayer)
      this.proxy.position.copy(this.center)
      this.proxy.scale.copy(this.size).max(new T.Vector3(0.01, 0.01, 0.01))
      this.proxy.castShadow = true
      this.meter.bind(this.proxy)
      this.root.add(this.proxy)
    }
    if (this.proxy) {
      this.proxy.visible = !!shape
      this.proxy.layers.set(shadowLayer)
      if (preview) this.proxy.layers.enable(0)
    }
    for (const { mesh, levels, cast } of this.parts) {
      mesh.geometry = levels[next]!
      mesh.castShadow = cast && !shape && mode !== 'off'
    }
  }
  get proxyCount() {
    return this.proxy?.visible ? triangles(this.proxy.geometry) : 0
  }
  private removeProxy() {
    if (!this.proxy) return
    this.proxy.removeFromParent()
    this.proxy.geometry.dispose()
    ;(this.proxy.material as T.Material).dispose()
    this.proxy = undefined
  }
  dispose() {
    this.removeProxy()
    const extra = new Set<T.BufferGeometry>()
    for (const { mesh, levels } of this.parts) {
      mesh.geometry = levels[0]!
      for (const g of levels) if (g !== mesh.geometry) extra.add(g)
    }
    for (const g of extra) g.dispose()
  }
}

// Count actual submissions in the shadow pass, including groups and instances.
export class ShadowMeter {
  triangles = 0
  calls = 0
  private start = 0
  private before = (renderer: T.WebGLRenderer) => {
    this.start = renderer.info.render.triangles
  }
  private after = (renderer: T.WebGLRenderer) => {
    this.triangles += renderer.info.render.triangles - this.start
    this.calls++
  }
  bind(root: T.Object3D) {
    root.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.onBeforeShadow = this.before
        obj.onAfterShadow = this.after
      }
    })
  }
  reset() {
    this.triangles = 0
    this.calls = 0
  }
}
