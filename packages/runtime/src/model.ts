import * as T from 'three'
import { embeddedBytes } from './embedded.ts'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { releaseTree } from '@platform/engine'
import { fallbackUV } from './textures'
import type { ModelData } from './format'
const invalid = 'Select a valid FBX, GLB, or OBJ model.'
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
    throw Error('External files are not allowed. Embed textures inside the GLB.')
  if (
    json.nodes?.length > 1500 ||
    json.images?.length > 24 ||
    json.accessors?.some((a: { count: number }) => a.count > 600000)
  )
    throw Error('Select a smaller model.')
}
export async function decodeModel(model: ModelData) {
  const bytes = embeddedBytes(model.data)
  let root: T.Group
  let clips: T.AnimationClip[] = []
  if (model.type !== 'obj') {
    const manager = new T.LoadingManager()
    manager.setURLModifier((url) => {
      if (!url.startsWith('blob:') && !/^data:image\/(png|jpeg|webp);base64,/i.test(url))
        throw Error('Only embedded textures are supported.')
      return url
    })
    if (model.type === 'glb') {
      inspect(bytes.buffer)
      const gltf = await new GLTFLoader(manager).parseAsync(bytes.buffer, '')
      root = gltf.scene
      clips = gltf.animations
    } else {
      const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js')
      root = new FBXLoader(manager).parse(bytes.buffer, '')
      clips = root.animations
    }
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
      if (!g.getAttribute('uv')) fallbackUV(g)
      if (model.type !== 'glb') {
        const old: T.Material[] = [m.material].flat()
        const list = old.map((mat) => {
          const src = mat as T.MeshPhongMaterial
          return new T.MeshStandardMaterial({
            vertexColors: mat.vertexColors,
            color: src.color ?? 0xffffff,
            map: src.map ?? null,
            normalMap: src.normalMap ?? null,
            transparent: mat.transparent,
            opacity: mat.opacity,
            side: mat.side,
          })
        })
        m.material = Array.isArray(m.material) ? list : list[0]!
        old.forEach((mat) => mat.dispose())
      }
      m.castShadow = m.receiveShadow = true
    })
    for (const o of discard) o.removeFromParent()
    if (triangles < 1) throw Error(invalid)
    if (triangles > 200000 || meshes > 500) throw Error('Limit is 200,000 triangles and 500 meshes.')
    if (clips.length > 128 || clips.some((c) => !Number.isFinite(c.duration) || !c.validate()))
      throw Error('Invalid animation or exceeds the 128-clip limit.')
    root.updateMatrixWorld(true)
    const bounds = new T.Box3().setFromObject(root, true)
    const size = bounds.getSize(new T.Vector3()),
      center = bounds.getCenter(new T.Vector3())
    const factor = 2 / Math.max(size.x, size.y, size.z)
    if (!Number.isFinite(factor) || factor <= 0) throw Error(invalid)
    const pivot = new T.Group()
    pivot.add(root)
    pivot.scale.setScalar(factor)
    pivot.position.set(-center.x, -bounds.min.y, -center.z).multiplyScalar(factor)
    return { root: pivot, source: root, clips, size: size.multiplyScalar(factor), triangles }
  } catch (error) {
    releaseTree(root)
    throw error
  }
}
export async function importModel(file: File) {
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext !== 'glb' && ext !== 'obj' && ext !== 'fbx') throw Error(invalid)
  if (!file.size || file.size > 8 * 1024 * 1024) throw Error('Single model size cannot exceed 8 MiB.')
  const raw = new Uint8Array(await file.arrayBuffer())
  const id = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
  let binary = ''
  for (let i = 0; i < raw.length; i += 8192)
    binary += String.fromCharCode(...raw.subarray(i, i + 8192))
  const data: ModelData = { id, type: ext, data: btoa(binary) }
  const { root, size, triangles, clips } = await decodeModel(data)
  data.uv1 = true
  root.traverse((o) => {
    if (o instanceof T.Mesh && !o.geometry.hasAttribute('uv1')) data.uv1 = false
  })
  if (clips.length)
    data.clips = clips.map((c, i) => ({
      name: (c.name || 'Clip ' + (i + 1)).slice(0, 100),
      duration: c.duration,
    }))
  releaseTree(root)
  return { data, size, triangles }
}
