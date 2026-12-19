import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// Only one plane may request a nested render, even when deck and ocean overlap.
let capturing = false
export function mirrorUniforms() {
  return {
    reflection: { value: null as T.Texture | null },
    reflected: { value: new T.Matrix4() },
    reflectStrength: { value: 0 },
  }
}
export function planar(
  mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial | T.MeshStandardMaterial>,
  offset: number,
  size: number,
  range: number,
  u: Record<string, T.IUniform> = (mesh.material as T.ShaderMaterial).uniforms,
) {
  const plane = new Reflector(new T.BufferGeometry(), {
    textureWidth: size,
    textureHeight: size,
    multisample: 0,
    clipBias: 0.0001,
  })
  const proxy = new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, offset, 0)
  const inverse = new T.Matrix4(),
    local = new T.Vector3()
  u.reflection!.value = plane.getRenderTarget().texture
  mesh.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    u.reflectStrength!.value = 0
    if (
      capturing ||
      material !== mesh.material ||
      !(camera instanceof T.PerspectiveCamera) ||
      !renderer.extensions.has('EXT_color_buffer_float')
    )
      return
    plane.matrixWorld.multiplyMatrices(mesh.matrixWorld, proxy)
    inverse.copy(plane.matrixWorld).invert()
    local.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse)
    if (local.z < 0.08 || local.z >= range) return
    capturing = true
    mesh.visible = false
    try {
      plane.onBeforeRender(renderer, scene, camera, geometry, material, group)
      u.reflected!.value.multiplyMatrices(
        (plane.material as T.ShaderMaterial).uniforms.textureMatrix!.value,
        inverse,
      )
      u.reflectStrength!.value = 1 - T.MathUtils.smoothstep(local.z, range * 0.6, range)
    } finally {
      mesh.visible = true
      capturing = false
    }
  }
  mesh.material.addEventListener('dispose', () => {
    plane.dispose()
    plane.geometry.dispose()
  })
}
export const mirrorShader = `
 uniform sampler2D reflection;
 uniform mat4 reflected;
 uniform float reflectStrength;
 vec3 mirrorAt(vec3 world,vec2 offset,vec3 fallback){
   if(reflectStrength<=.0)return fallback;
   vec4 uv=reflected*vec4(world,1.);
   vec2 st=uv.xy/max(.001,uv.w)+offset;
   vec2 fade=smoothstep(vec2(.0),vec2(.046),min(st,1.-st));
   return mix(fallback,texture2D(reflection,st).rgb,fade.x*fade.y*reflectStrength);
 }
`
