import { Material, Mesh, InstancedMesh, SkinnedMesh, Object3D, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// A session owns its object trees. Geometry and materials may be shared inside it.
export function releaseTree(root: Object3D) {
  const assets = new Set<{ dispose(): void }>()
  root.traverse((obj) => {
    if (obj instanceof InstancedMesh) assets.add(obj)
    if (obj instanceof SkinnedMesh && obj.skeleton) assets.add(obj.skeleton)
    if ('geometry' in obj) assets.add((obj as Mesh).geometry)
    if ('material' in obj) {
      const material = (obj as Mesh).material
      for (const mat of [material].flat() as Material[]) {
        assets.add(mat)
        for (const value of Object.values(mat)) {
          if (value instanceof Texture) assets.add(value)
        }
      }
    }
    if ('shadow' in obj && obj.shadow && typeof obj.shadow === 'object' && 'dispose' in obj.shadow)
      assets.add(obj.shadow as { dispose(): void })
  })
  for (const asset of assets) asset.dispose()
  root.clear()
}

export async function loadGLB(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw Error('Model yüklenemedi (' + res.status + ')')
  const { scene } = await new GLTFLoader().parseAsync(await res.arrayBuffer(), '')
  if (signal.aborted) {
    releaseTree(scene)
    signal.throwIfAborted()
  }
  return scene
}
