import * as T from 'three'
import type { Bitmap, Channel, Entity } from './format'
export async function readTexture(file: File): Promise<Bitmap> {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error('Select a PNG, JPG, or WebP up to 12 MiB.')
  const image = await createImageBitmap(file, { colorSpaceConversion: 'none' })
  try {
    if (image.width > 2048 || image.height > 2048)
      throw Error('Maximum image dimensions are 2048 × 2048 pixels.')
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    canvas.getContext('2d')!.drawImage(image, 0, 0)
    const data = canvas.toDataURL('image/png').split(',')[1]!
    if (data.length > 8388608) throw Error('PNG encoding exceeds the 6 MiB limit.')
    const id = Array.from(
      new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data))),
      (n) => n.toString(16).padStart(2, '0'),
    ).join('')
    return { id, data, name: file.name.slice(0, 96) }
  } finally {
    image.close()
  }
}
export const fallbackUV = (g: T.BufferGeometry) => {
  const p = g.getAttribute('position'),
    n = g.getAttribute('normal')
  const coords = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const y = Math.abs(n.getY(i)),
      x = Math.abs(n.getX(i)),
      z = Math.abs(n.getZ(i))
    coords[i * 2] = x > Math.max(z, y) ? p.getZ(i) : p.getX(i)
    coords[i * 2 + 1] = y > Math.max(z, x) ? p.getZ(i) : p.getY(i)
  }
  g.setAttribute('uv', new T.BufferAttribute(coords, 2))
}
type Maps = Partial<Record<Channel, T.Texture>>
const cache = new WeakMap<T.Object3D, Map<string, T.Texture>>()
export function bindings(
  root: T.Object3D,
  e: Entity,
  images: Bitmap[],
  glb: boolean,
  refresh?: () => void,
) {
  const maps: Maps = {}
  const textures = cache.get(root) ?? new Map<string, T.Texture>()
  const keep = new Set<string>()
  for (const [slot, id] of Object.entries(e.material?.maps ?? {})) {
    const ch = slot as Channel
    const image = images.find((i) => i.id === id)
    if (!image) continue
    const color = ch === 'albedo' || ch === 'emissive'
    const key = id + ':' + (color ? 'color' : ch === 'light' ? 'light' : 'data')
    keep.add(key)
    let tex = textures.get(key)
    if (!tex) {
      tex = new T.TextureLoader().load('data:image/png;base64,' + image.data, refresh)
      tex.name = image.name
      tex.flipY = !glb
      tex.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace
      if (ch !== 'light') tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.anisotropy = 4
      textures.set(key, tex)
    }
    tex.repeat.setScalar(ch === 'light' ? 1 : (e.material?.repeat ?? 1))
    tex.channel = ch === 'light' ? (e.material?.lightUV ?? 0) : 0
    maps[ch] = tex
  }
  for (const [id, t] of textures)
    if (!keep.has(id)) {
      t.dispose()
      textures.delete(id)
    }
  if (textures.size) {
    cache.set(root, textures)
    root.traverse((o) => {
      if (o instanceof T.Mesh && !o.geometry.hasAttribute('uv')) fallbackUV(o.geometry)
    })
  }
  return maps
}
export function channelsOf(m: T.MeshStandardMaterial) {
  return {
    map: m.map,
    normalMap: m.normalMap,
    roughnessMap: m.roughnessMap,
    metalnessMap: m.metalnessMap,
    aoMap: m.aoMap,
    emissiveMap: m.emissiveMap,
    lightMap: m.lightMap,
  }
}
export function applyMaps(
  m: T.MeshStandardMaterial,
  initial: ReturnType<typeof channelsOf>,
  maps: Maps,
) {
  const next = {
    map: maps.albedo ?? initial.map,
    normalMap: maps.normal ?? initial.normalMap,
    roughnessMap: maps.rough ?? maps.orm ?? initial.roughnessMap,
    metalnessMap: maps.metal ?? maps.orm ?? initial.metalnessMap,
    aoMap: maps.ao ?? maps.orm ?? initial.aoMap,
    emissiveMap: maps.emissive ?? initial.emissiveMap,
    lightMap: maps.light ?? initial.lightMap,
  }
  for (const key of Object.keys(next) as (keyof typeof next)[]) {
    if (m[key] !== next[key]) {
      m[key] = next[key]
      m.needsUpdate = true
    }
  }
}
