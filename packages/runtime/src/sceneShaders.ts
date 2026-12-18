import * as T from 'three'
import type { Cascades } from './cascades'

// Compose with imported PBR, procedural surfaces and baked light maps.
export class SceneShaders {
  private undo = new Map<T.Material, () => void>()
  bind(root: T.Object3D, ssr: boolean, shadows: Cascades) {
    if (!ssr && !shadows.count) return
    root.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      for (const mat of (Array.isArray(node.material)
        ? node.material
        : [node.material]) as T.Material[]) {
        if (this.undo.has(mat)) continue
        const sea = mat instanceof T.ShaderMaterial && mat.uniforms.swell
        const gloss = ssr && !mat.transparent && !!(mat instanceof T.MeshStandardMaterial || sea)
        const lit =
          !!shadows.count &&
          (mat instanceof T.MeshStandardMaterial ||
            mat instanceof T.MeshPhongMaterial ||
            mat instanceof T.MeshLambertMaterial ||
            mat instanceof T.MeshToonMaterial)
        if (!lit && !gloss) continue
        const compile = mat.onBeforeCompile,
          key = mat.customProgramCacheKey
        const variant = key.call(mat) + '-pz-' + Number(gloss) + '-csm-' + (lit ? shadows.count : 0)
        mat.customProgramCacheKey = () => variant
        mat.onBeforeCompile = function (shader, renderer) {
          compile.call(this, shader, renderer)
          if (lit) shadows.apply(shader)
          if (!gloss) return
          // Alpha carries inverse gloss in the opaque linear intermediate only.
          shader.fragmentShader = sea
            ? shader.fragmentShader.replace('vec4(col,1.)', 'vec4(col,.15)')
            : shader.fragmentShader.replace(
                '#include <opaque_fragment>',
                `#include <opaque_fragment>
            gl_FragColor.a=smoothstep(.04,.67,roughnessFactor)*(1.-.28*metalnessFactor);`,
              )
        }
        mat.needsUpdate = true
        this.undo.set(mat, () => {
          mat.onBeforeCompile = compile
          mat.customProgramCacheKey = key
          mat.needsUpdate = true
        })
      }
    })
  }
  clear() {
    for (const restore of this.undo.values()) restore()
    this.undo.clear()
  }
}
