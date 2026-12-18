import * as T from 'three'
import { curve, type Path } from './paths.ts'
import { hash } from './land.ts'

// Each ring runs from the left foot up the inner arch, then back around the outer rock.
export function cavern(path: Path) {
  const pts = curve(path)
  if (!pts.length) return
  const verts: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const r = path.width * 0.5
  const steps = 12,
    stride = (steps + 1) * 2
  function quad(a: number, b: number, c: number, d: number) {
    indices.push(a, b, c, a, c, d)
  }
  pts.forEach((p, i) => {
    const tangent = (pts[i + 1] ?? p)
      .clone()
      .sub(pts[i - 1] ?? p)
      .setY(0)
      .normalize()
    for (const outer of [false, true]) {
      for (let k = 0; k <= steps; k++) {
        const j = outer ? steps - k : k
        const angle = (Math.PI * j) / steps
        const n = hash(i, j, 127)
        const w = outer ? r + 1.5 + n * 1.3 : r + n * 0.23
        const side = Math.cos(angle) * w
        const y =
          j === 0 || j === steps
            ? -2.5
            : Math.pow(Math.sin(angle), 0.55) * (outer ? 5.1 + n * 1.6 : 3.65 + n * 0.45)
        verts.push(p.x + side * tangent.z, p.y + y, p.z - side * tangent.x)
        const v = outer ? 0.115 + 0.1 * n : 0.044 + 0.054 * n
        colors.push(v * 1.12, v, v * 0.88)
      }
    }
    for (let j = 0; j < stride; j++) {
      const a = i * stride + j,
        b = i * stride + ((j + 1) % stride)
      if (i) quad(a, b, b - stride, a - stride)
      if ((!i || i === pts.length - 1) && j < steps) {
        const end = (i + 1) * stride - 1 - j
        quad(a, b, end - 1, end)
      }
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}
export class Caverns {
  root = new T.Group()
  private material = new T.MeshStandardMaterial({
    roughness: 0.96,
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
  })
  private meshes: T.Mesh[] = []
  sync(paths: Path[]) {
    for (const m of this.meshes) {
      m.removeFromParent()
      m.geometry.dispose()
    }
    this.meshes = []
    for (const p of paths) {
      if (p.kind !== 'cave') continue
      const geo = cavern(p)
      if (!geo) continue
      const mesh = new T.Mesh(geo, this.material)
      mesh.castShadow = mesh.receiveShadow = true
      this.root.add(mesh)
      this.meshes.push(mesh)
    }
  }
  dispose() {
    this.sync([])
    this.material.dispose()
  }
}
