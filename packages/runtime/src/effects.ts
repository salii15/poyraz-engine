import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { budget, type Graphics } from './graphics'
import { composite, glow, lighting, screenVertex } from './effectShaders'

type Camera = T.PerspectiveCamera | T.OrthographicCamera
type Limits = ReturnType<typeof budget>
function pass(fragmentShader: string, toneMapped = false) {
  return new T.ShaderMaterial({
    fragmentShader,
    vertexShader: screenVertex,
    toneMapped,
    depthTest: false,
    depthWrite: false,
  })
}
function bind(pass: T.ShaderMaterial, values: Record<string, unknown>) {
  for (const [name, value] of Object.entries(values)) {
    const uniform = (pass.uniforms[name] ??= { value: null })
    uniform.value = value
  }
}
class Frames {
  beauty: T.WebGLRenderTarget
  overlay?: T.WebGLRenderTarget
  glowX?: T.WebGLRenderTarget
  glowY?: T.WebGLRenderTarget
  constructor(w: number, h: number, hdr: boolean, scale: number, bloom: number) {
    const type = hdr ? T.HalfFloatType : T.UnsignedByteType
    this.beauty = new T.WebGLRenderTarget(w, h, {
      type,
      depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
    })
    const small = (s: number) =>
      new T.WebGLRenderTarget(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), {
        type,
        depthBuffer: false,
      })
    if (scale) this.overlay = small(scale)
    if (bloom) {
      this.glowX = small(bloom)
      this.glowY = small(bloom)
    }
  }
  dispose() {
    for (const target of [this.beauty, this.overlay, this.glowX, this.glowY]) target?.dispose()
  }
}
export class Effects {
  private light = pass(lighting)
  private bloom = pass(glow)
  private finish = pass(composite, true)
  private quad = new FullScreenQuad(this.finish)
  private frames?: Frames
  private key = ''
  private tint = new T.Color()
  private sun = new T.Vector3()
  private pixel = new T.Vector2()
  private axis = new T.Vector2()
  draw(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: Camera,
    g: Graphics,
    q: Limits,
    direction: T.Vector3,
    time: number,
  ) {
    const scale = q.aoSamples || q.reflectionSteps || q.fogSteps ? q.scale : 0
    const bloom = g.bloom && g.bloomPower ? q.bloomScale : 0
    if (!scale && !bloom && !g.grading && !g.smoothing) {
      this.frames?.dispose()
      this.frames = undefined
      renderer.render(scene, camera)
      return
    }
    const { width: w, height: h } = renderer.domElement
    const key = w + ',' + h + ',' + scale + ',' + bloom
    if (!this.frames || key !== this.key) {
      this.frames?.dispose()
      const hdr =
        renderer.extensions.has('EXT_color_buffer_float') ||
        renderer.extensions.has('EXT_color_buffer_half_float')
      this.frames = new Frames(w, h, hdr, scale, bloom)
      this.key = key
    }
    const { beauty, overlay, glowX, glowY } = this.frames
    const auto = renderer.info.autoReset
    const previous = renderer.getRenderTarget()
    renderer.info.autoReset = false
    renderer.info.reset()
    const run = (material: T.ShaderMaterial, target: T.WebGLRenderTarget | null) => {
      this.quad.material = material
      renderer.setRenderTarget(target)
      this.quad.render(renderer)
    }
    try {
      renderer.setRenderTarget(beauty)
      renderer.render(scene, camera)
      const pixel = this.pixel.set(1 / w, 1 / h)
      if (overlay) {
        bind(this.light, {
          beauty: beauty.texture,
          zBuffer: beauty.depthTexture,
          invProj: camera.projectionMatrixInverse,
          proj: camera.projectionMatrix,
          world: camera.matrixWorld,
          pixel,
          ortho: camera instanceof T.OrthographicCamera,
          samples: q.aoSamples,
          steps: q.reflectionSteps,
          fogSteps: q.fogSteps,
          radius: g.aoRadius,
          strength: g.aoStrength,
          reach: g.reach,
          reflectionPower: g.reflectionPower,
          mist: this.tint.set(g.mist),
          sun: this.sun.copy(direction).normalize(),
          height: g.height,
          density: g.density,
          turbulence: g.turbulence,
          clock: time,
        })
        run(this.light, overlay)
      }
      if (glowX && glowY) {
        bind(this.bloom, {
          source: beauty.texture,
          axis: this.axis.set(1 / glowX.width, 0),
          threshold:
            beauty.texture.type === T.UnsignedByteType ? Math.min(0.78, g.threshold) : g.threshold,
        })
        run(this.bloom, glowX)
        bind(this.bloom, {
          source: glowX.texture,
          axis: this.axis.set(0, 1 / glowY.height),
          threshold: 0,
        })
        run(this.bloom, glowY)
      }
      bind(this.finish, {
        beauty: beauty.texture,
        overlay: overlay?.texture ?? null,
        halo: glowY?.texture ?? null,
        pixel,
        hasLighting: !!overlay,
        smoothing: g.smoothing,
        bloomPower: glowY ? g.bloomPower : 0,
        contrast: g.grading ? g.contrast : 1,
        saturation: g.grading ? g.saturation : 1,
        warmth: g.grading ? g.warmth : 0,
        vignette: g.grading ? g.vignette : 0,
        grain: g.grading ? g.grain : 0,
        clock: time,
      })
      run(this.finish, previous)
    } finally {
      renderer.setRenderTarget(previous)
      renderer.info.autoReset = auto
    }
  }
  dispose() {
    this.frames?.dispose()
    this.frames = undefined
    this.quad.dispose()
    for (const pass of [this.light, this.bloom, this.finish]) pass.dispose()
  }
}
