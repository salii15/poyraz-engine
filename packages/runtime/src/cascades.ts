import * as T from 'three'
import { CSM } from 'three/addons/csm/CSM.js'
import * as lib from 'three/addons/csm/CSMShader.js'
import type { Graphics, budget } from './graphics'

// Three r187 installs its chunks globally by default. Scope them to this world's
// lit materials so simultaneous previews can use different shadow techniques.
class LocalCSM extends CSM {
  _injectInclude() {}
}
const chunks = (lib as unknown as { CSMShader: lib.CSMShader }).CSMShader
type Camera = T.PerspectiveCamera | T.OrthographicCamera
export class Cascades {
  private system?: CSM
  private projection = new T.Matrix4()
  private bounds: T.Vector2[] = []
  private shadowFar = { value: 1 }
  private near = { value: 0 }
  get count() {
    return this.system?.cascades ?? 0
  }
  configure(
    scene: T.Scene,
    camera: Camera,
    sun: T.DirectionalLight,
    direction: T.Vector3,
    g: Graphics,
    q: ReturnType<typeof budget>,
  ) {
    const n = q.cascades,
      size = q.shadowSize
    if (
      this.system &&
      (this.count !== n || this.system.camera !== camera || this.system.shadowMapSize !== size)
    )
      this.dispose()
    sun.visible = !n
    if (!n) return
    if (!this.system) {
      this.system = new LocalCSM({
        camera,
        parent: scene,
        cascades: n,
        maxFar: g.shadowRange,
        mode: camera instanceof T.PerspectiveCamera ? 'practical' : 'uniform',
        shadowMapSize: size,
        lightNear: 0.1,
        lightFar: 520,
        lightMargin: 80,
        lightDirection: direction.clone().normalize().negate(),
      })
      this.bounds = Array.from({ length: n }, () => new T.Vector2())
      this.refresh(camera)
    }
    if (this.system.maxFar !== g.shadowRange) {
      this.system.maxFar = g.shadowRange
      this.refresh(camera)
    }
    this.system.lightDirection.copy(direction).normalize().negate()
    for (const light of this.system.lights) {
      light.color.copy(sun.color)
      light.intensity = sun.intensity
      light.shadow.camera.layers.enable(1)
      light.shadow.bias = -0.000015
      light.shadow.normalBias = 0.022
    }
  }
  private refresh(camera: Camera) {
    const system = this.system!
    system.updateFrustums()
    this.shadowFar.value = Math.min(camera.far, system.maxFar)
    this.near.value = camera.near
    this.bounds.forEach((b, i) => b.set(system.breaks[i - 1] ?? 0, system.breaks[i]!))
    this.projection.copy(camera.projectionMatrix)
  }
  update(camera: Camera) {
    if (!this.system) return
    camera.updateMatrixWorld()
    if (!camera.projectionMatrix.equals(this.projection)) this.refresh(camera)
    this.system.update()
  }
  apply(shader: Parameters<T.Material['onBeforeCompile']>[0]) {
    shader.uniforms.CSM_cascades = { value: this.bounds }
    shader.uniforms.cameraNear = this.near
    shader.uniforms.shadowFar = this.shadowFar
    shader.fragmentShader =
      '#define USE_CSM 1\n#define CSM_CASCADES ' +
      this.count +
      '\n' +
      shader.fragmentShader
        .replace('#include <lights_pars_begin>', chunks.lights_pars_begin)
        .replace('#include <lights_fragment_begin>', chunks.lights_fragment_begin)
  }
  dispose() {
    if (!this.system) return
    this.system.remove()
    for (const light of this.system.lights) light.shadow.dispose()
    this.system.dispose()
    this.system = undefined
  }
}
