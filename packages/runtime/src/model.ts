import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { releaseTree } from '@platform/engine'
import type { ModelData } from './format'
const invalid = 'Geçerli bir statik GLB veya OBJ modeli seçin.'
function inspect(buffer: ArrayBuffer) {
  const view = new DataView(buffer)
  if (
    buffer.byteLength < 24 ||
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== buffer.byteLength ||
    view.getUint32(16, true) !== 0x4e4f534a
  )
    throw Error(invalid)
  const json = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 20, view.getUint32(12, true))),
  )
  if ([...(json.buffers ?? []), ...(json.images ?? [])].some((f) => f.uri !== undefined))
    throw Error('Harici dosya kullanılamaz. Dokuları GLB içine gömün.')
  if (
    json.nodes?.length > 1500 ||
    json.images?.length > 24 ||
    json.accessors?.some((a: { count: number }) => a.count > 600000)
  )
    throw Error('Daha küçük bir model seçin.')
  if (json.skins?.length || json.animations?.length)
    throw Error('Bu sürüm statik modelleri destekler. Animasyonu kaldırıp dışa aktarın.')
}
export async function decodeModel(model: ModelData) {
  const bytes = Uint8Array.from(atob(model.data), (c) => c.charCodeAt(0))
  let root: T.Group
  if (model.type === 'glb') {
    inspect(bytes.buffer)
    const manager = new T.LoadingManager()
    manager.setURLModifier((url) => {
      if (!url.startsWith('blob:')) throw Error('Yalnızca gömülü dokular desteklenir.')
      return url
    })
    root = (await new GLTFLoader(manager).parseAsync(bytes.buffer, '')).scene
  } else {
    const text = new TextDecoder().decode(bytes)
    if (!/^f\s+/m.test(text) || !/^v\s+/m.test(text)) throw Error(invalid)
    root = new OBJLoader().parse(text)
  }
  try {
    let triangles = 0,
      meshes = 0
    const discard: T.Object3D[] = []
    root.traverse((m) => {
      // Ignore metadata from the file when resolving picks in the scene tree.
      m.userData = {}
      if (m instanceof T.Light || m instanceof T.Camera) discard.push(m)
      if (!(m instanceof T.Mesh)) return
      meshes++
      const g = m.geometry
      triangles +=
        ((g.index?.count ?? g.attributes.position?.count ?? 0) / 3) *
        (m instanceof T.InstancedMesh ? m.count : 1)
      if (!g.getAttribute('normal')) g.computeVertexNormals()
      if (model.type === 'obj') {
        const old: T.Material[] = [m.material].flat()
        const list = old.map(
          (mat) => new T.MeshStandardMaterial({ vertexColors: mat.vertexColors }),
        )
        m.material = Array.isArray(m.material) ? list : list[0]!
        old.forEach((mat) => mat.dispose())
      }
      m.castShadow = m.receiveShadow = true
    })
    for (const o of discard) o.removeFromParent()
    if (triangles < 1) throw Error(invalid)
    if (triangles > 200000 || meshes > 500) throw Error('Sınır 200.000 üçgen ve 500 parçadır.')
    const bounds = new T.Box3().setFromObject(root, true)
    const size = bounds.getSize(new T.Vector3()),
      center = bounds.getCenter(new T.Vector3())
    const factor = 2 / Math.max(size.x, size.y, size.z)
    if (!Number.isFinite(factor) || factor <= 0) throw Error(invalid)
    root.scale.multiplyScalar(factor)
    root.position.set(-center.x, -bounds.min.y, -center.z).multiplyScalar(factor)
    return { root, size: size.multiplyScalar(factor), triangles }
  } catch (error) {
    releaseTree(root)
    throw error
  }
}
export async function importModel(file: File) {
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext !== 'glb' && ext !== 'obj') throw Error(invalid)
  if (!file.size || file.size > 8 * 1024 * 1024) throw Error('Tek model en fazla 8 MiB olabilir.')
  const raw = new Uint8Array(await file.arrayBuffer())
  const id = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
  let binary = ''
  for (let i = 0; i < raw.length; i += 8192)
    binary += String.fromCharCode(...raw.subarray(i, i + 8192))
  const data: ModelData = { id, type: ext, data: btoa(binary) }
  const { root, size, triangles } = await decodeModel(data)
  releaseTree(root)
  return { data, size, triangles }
}
