import { Scene, WebGLRenderer, type Camera } from 'three'
import { FixedClock } from './clock'
import { Input, type Actions } from './input'
import { releaseTree, loadGLB } from './resources'
import { t } from './i18n.ts'
import { FrameMetrics } from './metrics.ts'
import { XRManager, type XRLocomotionFrame } from './xr.ts'

export type { Actions }
export * from './i18n.ts'
export * from './metrics.ts'
export * from './xr.ts'
export type Quality = 'low' | 'auto' | 'high'
export interface FrameStats {
  fps: number
  frameMs?: number
  p95Ms?: number
  width: number
  height: number
  calls: number
  triangles: number
}
export interface GameContext {
  renderer: WebGLRenderer
  scene: Scene
  signal: AbortSignal
  xr: XRManager
  loadModel: (url: string) => ReturnType<typeof loadGLB>
}
export interface GameModule {
  readonly camera: Camera
  readonly bindings: Record<string, string>
  load(context: GameContext): Promise<void>
  start(): void
  pixelBudget?(): number
  resize(aspect: number): void
  update(dt: number, input: Actions): void
  onXRInput?(motion: XRLocomotionFrame, dt: number): void
  render(alpha: number): void
  draw?(renderer: WebGLRenderer): void
  audio?(context: AudioContext): void
  pause?(): void
  resume?(): void
  dispose(): void
}

type Hooks = {
  stats: (data: FrameStats) => void
  error: (error: unknown) => void
}
export class Engine {
  private readonly clock = new FixedClock()
  private readonly metrics = new FrameMetrics()
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  readonly xr: XRManager
  private readonly input: Input
  private readonly observer: ResizeObserver
  private readonly lifetime = new AbortController()
  private sound?: AudioContext
  private muted = true
  private started = false
  private ready = false
  private paused = false
  private running = false
  private lastSample = 0
  private frames = 0
  private quality: Quality = 'auto'

  constructor(
    private canvas: HTMLCanvasElement,
    private game: GameModule,
    private hooks: Hooks,
  ) {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
    if (!context) throw Error(t('engine.webglUnavailable'))
    this.renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true })
    this.renderer.shadowMap.enabled = true
    this.xr = new XRManager(this.renderer, this.scene)
    this.input = new Input(canvas, game.bindings)
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(canvas)
    const { signal } = this.lifetime
    document.addEventListener('visibilitychange', this.reconcile, { signal })
    canvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault()
        this.fail(Error(t('engine.contextLost')))
      },
      { signal },
    )
  }

  async start() {
    if (this.started || this.lifetime.signal.aborted) throw Error(t('engine.cannotRestart'))
    this.started = true
    const { signal } = this.lifetime
    try {
      await this.game.load({
        renderer: this.renderer,
        scene: this.scene,
        signal,
        xr: this.xr,
        loadModel: (url) => loadGLB(url, signal),
      })
      if (signal.aborted) return false
      this.game.start()
      this.ready = true
      this.resize()
      this.reconcile()
      return true
    } catch (error) {
      if (!signal.aborted) this.fail(error)
      return false
    }
  }

  refreshSize() {
    this.resize()
  }
  refresh() {
    if (this.ready && !this.running) this.draw(0)
  }

  setPaused(value: boolean) {
    this.paused = value
    this.reconcile()
  }

  setQuality(value: Quality) {
    this.quality = value
    this.renderer.shadowMap.enabled = value !== 'low'
    this.resize()
  }

  async setSound(enabled: boolean) {
    if (enabled && !this.sound) {
      this.sound = new AudioContext()
      this.game.audio?.(this.sound)
    }
    this.muted = !enabled
    await this.syncSound()
  }

  private syncSound() {
    if (!this.sound || this.sound.state === 'closed') return
    return this.running && !this.muted ? this.sound.resume() : this.sound.suspend()
  }

  private reconcile = () => {
    const next = this.ready && !document.hidden && !this.paused
    if (next === this.running) return
    this.running = next
    this.clock.reset()
    this.metrics.reset()
    this.input.reset()
    this.frames = 0
    this.lastSample = performance.now()
    if (next) this.game.resume?.()
    else this.game.pause?.()
    this.renderer.setAnimationLoop(next ? this.frame : null)
    void this.syncSound()?.catch(() => {
      this.muted = true
    })
  }

  private resize = () => {
    if (!this.ready || this.xr.isPresenting) return
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h) return
    const limit =
      this.game.pixelBudget?.() ?? { low: 900000, auto: 2400000, high: 4500000 }[this.quality]
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(limit / (w * h))))
    this.renderer.setSize(w, h, false)
    this.game.resize(w / h)
    this.draw(0)
  }

  private draw(alpha: number) {
    this.game.render(alpha)
    if (this.game.draw && !this.xr.isPresenting) this.game.draw(this.renderer)
    else this.renderer.render(this.scene, this.game.camera)
  }

  private frame = (now: number, xrFrame?: XRFrame) => {
    if (!this.running) return
    try {
      this.metrics.record(now)
      const alpha = this.clock.advance(now, (dt) => {
        const motion = this.xr.updateFrame(dt, xrFrame)
        if (motion) this.game.onXRInput?.(motion, dt)
        this.game.update(dt, this.input.consume())
      })
      this.draw(alpha)
      if (this.frames === 0) this.lastSample = now
      this.frames++
      if (now - this.lastSample >= 600) {
        const { calls, triangles } = this.renderer.info.render
        const { width, height } = this.canvas
        const timing = this.metrics.snapshot()
        this.hooks.stats({
          fps: Math.round(((this.frames - 1) * 1000) / (now - this.lastSample)),
          frameMs: timing.avgMs,
          p95Ms: timing.p95Ms,
          width,
          height,
          calls,
          triangles,
        })
        this.frames = 0
        this.lastSample = now
      }
    } catch (error) {
      this.fail(error)
    }
  }

  private fail(error: unknown) {
    this.dispose()
    this.hooks.error(error)
  }

  dispose() {
    if (this.lifetime.signal.aborted) return
    this.lifetime.abort()
    this.ready = false
    this.reconcile()
    this.observer.disconnect()
    this.input.dispose()
    this.xr.dispose()
    void this.sound?.close()
    this.game.dispose()
    releaseTree(this.scene)
    this.renderer.dispose()
  }
}
export {
  AssetCache,
  releaseTree,
  validateAssetUrl,
  sanitizeFilename,
  MAX_GLB_BYTES,
} from './resources.ts'
