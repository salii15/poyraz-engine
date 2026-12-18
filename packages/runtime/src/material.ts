import * as T from 'three'
import type { Entity } from './format'

// Share one reflection environment per world. Kept separate from the stylized sky.
export function reflectionMap() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 0, 128)
  grad.addColorStop(0, '#f7fcff')
  grad.addColorStop(0.45, '#90b9ed')
  grad.addColorStop(0.49, '#ffffff')
  grad.addColorStop(0.51, '#535f82')
  grad.addColorStop(1, '#bd9575')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 128)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(18, 15, 38, 38)
  ctx.fillRect(155, 10, 10, 50)
  const t = new T.CanvasTexture(canvas)
  t.mapping = T.EquirectangularReflectionMapping
  t.colorSpace = T.SRGBColorSpace
  return t
}

function base(m: T.MeshStandardMaterial) {
  return {
    metalness: m.metalness,
    roughness: m.roughness,
    color: m.color.clone(),
    opacity: m.opacity,
    transparent: m.transparent,
    emissive: m.emissive.clone(),
    emissiveIntensity: m.emissiveIntensity,
    depthWrite: m.depthWrite,
    wireframe: m.wireframe,
    envMap: m.envMap,
    vertexColors: m.vertexColors,
  }
}
const originals = new WeakMap<T.MeshStandardMaterial, ReturnType<typeof base>>()
export function surface(root: T.Object3D, e: Entity, environment: () => T.Texture) {
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    for (const m of [obj.material].flat()) {
      if (!(m instanceof T.MeshStandardMaterial)) continue
      const initial = originals.get(m) ?? base(m)
      originals.set(m, initial)
      const s = e.material
      const env = s && s.metalness > 0.03 ? environment() : initial.envMap
      const transparent = s ? s.opacity < 1 : initial.transparent
      const vertex = s?.solid ? false : initial.vertexColors
      const wire = s?.wire ?? initial.wireframe
      if (
        m.envMap !== env ||
        m.transparent !== transparent ||
        m.vertexColors !== vertex ||
        m.wireframe !== wire
      )
        m.needsUpdate = true
      m.color.copy(initial.color)
      if (s?.solid) m.color.set(e.color)
      else if (e.model) m.color.multiply(new T.Color(e.color))
      m.vertexColors = vertex
      m.metalness = s?.metalness ?? initial.metalness
      m.roughness = s?.roughness ?? initial.roughness
      m.emissive.set(s?.emission ?? initial.emissive)
      m.emissiveIntensity = s?.intensity ?? initial.emissiveIntensity
      m.opacity = s?.opacity ?? initial.opacity
      m.transparent = transparent
      m.depthWrite = s ? !transparent : initial.depthWrite
      m.wireframe = wire
      m.envMap = env
    }
  })
}
