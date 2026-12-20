import * as T from 'three'

// Local planar mapping for hard-surface triangle batches, including instanced copies.
// Shadows in joints, paint scratches and raised fasteners share the same texel grid.
export function panelMaps(low: boolean) {
  const n = low ? 256 : 512,
    size = n * n
  const base = new Uint8Array(size * 4),
    orm = new Uint8Array(size * 4),
    height = new Float32Array(size),
    normal = new Uint8Array(size * 4)
  let seed = 41
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < size; i++) {
    const x = ((i % n) / n) * 512,
      y = (Math.floor(i / n) / n) * 512
    const dx = Math.abs(((x + 64 * Math.floor(y / 256)) % 256) - 128)
    const dy = Math.abs((y % 128) - 64)
    const seam = Math.min(dx, dy) < 1.25
    const bolt =
      Math.hypot(Math.abs(dx - 6), (y % 24) - 12) < 1.75 ||
      Math.hypot((x % 24) - 12, Math.abs(dy - 6)) < 1.75
    const wear = random(),
      edge = Math.min(dx, dy) < 4 && wear > 0.67
    const stain = 0.5 + 0.5 * Math.sin(0.051 * x + Math.sin(0.034 * y)) * Math.cos(0.027 * y)
    const tone = seam ? 108 : edge ? 251 : bolt ? 150 : 207 + stain * 25 + wear * 20
    base.set([tone, tone, tone, 255], 4 * i)
    orm.set(
      [
        seam ? 122 : 255,
        edge ? 72 : seam ? 210 : 111 + 65 * wear,
        edge || bolt ? 226 : seam ? 52 : 85,
        255,
      ],
      4 * i,
    )
    height[i] = seam ? -0.21 : bolt ? 0.31 : edge ? 0.07 : wear * 0.037
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const h = (a: number, b: number) => height[((y + b + n) % n) * n + ((x + a + n) % n)]!
      const v = new T.Vector3(h(-1, 0) - h(1, 0), h(0, -1) - h(0, 1), 1).normalize()
      normal.set([127.5 * (v.x + 1), 127.5 * (v.y + 1), 127.5 * (v.z + 1), 255], 4 * (y * n + x))
    }
  function texture(bytes: Uint8Array<ArrayBuffer>) {
    const t = new T.DataTexture(bytes, n, n)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipMapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = low ? 2 : 4
    t.needsUpdate = true
    return t
  }
  const albedo = texture(base),
    pbr = texture(orm),
    normals = texture(normal)
  albedo.colorSpace = T.SRGBColorSpace
  function coat(mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>, scale = 3, wear = 1) {
    const g = mesh.geometry,
      position = g.getAttribute('position'),
      uv = g.getAttribute('uv')
    if (g.index || !uv) throw Error('Panel coating requires a non-indexed triangle mesh with UVs.')
    const a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3()
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i)
      b.fromBufferAttribute(position, i + 1)
      c.fromBufferAttribute(position, i + 2)
      const d = b.sub(a).cross(c.sub(a))
      const axis = Math.abs(d.x) > Math.abs(d.z) ? 0 : 2
      const horizontal = Math.abs(d.y) > Math.abs(d.getComponent(axis))
      for (let j = i; j < i + 3; j++) {
        const x = position.getX(j),
          y = position.getY(j),
          z = position.getZ(j)
        uv.setXY(j, (horizontal || axis === 2 ? x : z) / scale, (horizontal ? z : y) / scale)
      }
    }
    uv.needsUpdate = true
    const m = mesh.material
    m.map = albedo
    m.roughnessMap = pbr
    m.metalnessMap = pbr
    m.aoMap = pbr
    m.normalMap = normals
    m.normalScale.setScalar(wear)
    m.roughness = 0.86
    m.metalness = 0.95
    m.needsUpdate = true
  }
  return {
    coat,
    dispose() {
      albedo.dispose()
      pbr.dispose()
      normals.dispose()
    },
  }
}
