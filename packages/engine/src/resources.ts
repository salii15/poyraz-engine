import { Material, Mesh, InstancedMesh, SkinnedMesh, Object3D, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export const MAX_GLB_BYTES = 32 * 1024 * 1024

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'blob:'])

/**
 * Validates an asset URL before fetching to prevent protocol injection
 * (e.g., javascript:, vbscript:, file:, or arbitrary data:text/html URIs).
 */
export function validateAssetUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 2048) throw Error('Invalid asset URL.')
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) throw Error('Asset URL contains control characters.')
  if (trimmed.startsWith('data:')) {
    if (!/^data:(model\/gltf-binary|application\/octet-stream);base64,/i.test(trimmed)) {
      throw Error('Unsupported data URI media type for 3D asset.')
    }
    return trimmed
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    const parsed = new URL(trimmed)
    if (!SAFE_PROTOCOLS.has(parsed.protocol)) {
      throw Error(`Disallowed asset URL protocol: ${parsed.protocol}`)
    }
    return parsed.href
  }
  if (trimmed.startsWith('//')) throw Error('Protocol-relative asset URLs are disallowed.')
  return trimmed
}

/**
 * Sanitizes user-provided names for safe local file downloads, stripping
 * path traversal sequences, control characters, and OS-reserved filename chars.
 */
export function sanitizeFilename(name: string, fallback = 'poyraz-project'): string {
  const cleaned = name
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\.\.+/g, '')
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/-+/g, '-')
    .trim()
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 64)
  return cleaned || fallback
}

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

export async function loadGLB(url: string, signal: AbortSignal, maxBytes = MAX_GLB_BYTES) {
  const safeUrl = validateAssetUrl(url)
  const res = await fetch(safeUrl, { signal, credentials: 'same-origin' })
  if (!res.ok) throw Error('Failed to load model (' + res.status + ')')
  const declaredSize = Number(res.headers.get('content-length') ?? 0)
  if (declaredSize > maxBytes) throw Error('Model exceeds maximum allowed size.')
  const buffer = await res.arrayBuffer()
  if (buffer.byteLength > maxBytes) throw Error('Model exceeds maximum allowed size.')
  const { scene } = await new GLTFLoader().parseAsync(buffer, '')
  if (signal.aborted) {
    releaseTree(scene)
    signal.throwIfAborted()
  }
  return scene
}

/**
 * Bounded LRU cache for parsed 3D object templates with automatic GPU eviction.
 * Callers receive cloned instances so shared templates avoid redundant network/parse overhead.
 */
export class AssetCache<T extends Object3D = Object3D> {
  private readonly maxEntries: number
  private readonly store = new Map<string, T>()

  constructor(maxEntries = 16) {
    this.maxEntries = Math.max(1, maxEntries)
  }

  get size(): number {
    return this.store.size
  }

  has(key: string): boolean {
    return this.store.has(key)
  }

  get(key: string): T | undefined {
    const existing = this.store.get(key)
    if (!existing) return undefined
    // Promote to most-recently-used
    this.store.delete(key)
    this.store.set(key, existing)
    return existing.clone(true) as T
  }

  set(key: string, asset: T) {
    if (this.store.has(key)) {
      const prev = this.store.get(key)!
      this.store.delete(key)
      if (prev !== asset) releaseTree(prev)
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value
      if (oldestKey !== undefined) {
        const evicted = this.store.get(oldestKey)!
        this.store.delete(oldestKey)
        releaseTree(evicted)
      }
    }
    this.store.set(key, asset)
  }

  clear() {
    for (const asset of this.store.values()) releaseTree(asset)
    this.store.clear()
  }
}
