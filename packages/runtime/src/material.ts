import * as T from 'three'
import { bindings, applyMaps, channelsOf } from './textures'
import { shading } from './shading'
import type { Entity, Level } from './format'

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
    maps: channelsOf(m),
    normal: m.normalScale.clone(),
    ao: m.aoMapIntensity,
    light: m.lightMapIntensity,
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
export function surface(
  root: T.Object3D,
  e: Entity,
  environment: () => T.Texture,
  level: Level,
  refresh?: () => void,
) {
  const maps = bindings(
    root,
    e,
    level.textures ?? [],
    level.models?.find((v) => v.id === e.model)?.type === 'glb',
    refresh,
  )
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    for (const m of [obj.material].flat()) {
      if (!(m instanceof T.MeshStandardMaterial)) continue
      const initial = originals.get(m) ?? base(m)
      if (!originals.has(m)) {
        originals.set(m, initial)
        m.addEventListener('dispose', () => {
          const active = new Set(Object.values(channelsOf(m)))
          for (const map of new Set(Object.values(initial.maps)))
            if (map && !active.has(map)) map.dispose()
        })
      }
      const s = e.material
      const env =
        s &&
        !level.coast &&
        (!level.graphics || level.graphics.environment === 'scene') &&
        (s.metalness > 0.03 || !!s.wet || s.roughness < 0.45)
          ? environment()
          : initial.envMap
      const transparent = s ? s.opacity < 1 : initial.transparent
      const vertex = s?.solid || maps.albedo ? false : initial.vertexColors
      const wire = s?.wire ?? initial.wireframe
      if (
        m.envMap !== env ||
        m.transparent !== transparent ||
        m.vertexColors !== vertex ||
        m.wireframe !== wire
      )
        m.needsUpdate = true
      const channel = maps.light?.channel
      if (m.userData.pzUV !== channel) {
        m.needsUpdate = true
        m.userData.pzUV = channel
      }
      applyMaps(m, initial.maps, maps)
      shading(m, s)
      m.normalScale.copy(initial.normal).multiplyScalar(s?.normalPower ?? 1)
      m.aoMapIntensity = s?.aoPower ?? initial.ao
      m.lightMapIntensity = s?.lightPower ?? initial.light
      m.color.copy(initial.color)
      if (maps.albedo) m.color.set(0xffffff)
      else if (s?.solid) m.color.set(e.color)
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
