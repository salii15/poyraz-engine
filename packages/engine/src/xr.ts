import {
  BufferGeometry,
  Color,
  Group,
  Line,
  LineBasicMaterial,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Plane,
  Quaternion,
  Raycaster,
  RingGeometry,
  Scene,
  Texture,
  Vector3,
  type WebGLRenderer,
} from 'three'
import { t } from './i18n.ts'

export type XRMode = 'none' | 'vr' | 'ar'
export type XRPreviewMode = 'off' | 'vr' | 'ar'
export type XRReferenceSpace = 'local-floor' | 'local' | 'bounded-floor'
export type XRLocomotionMode = 'smooth' | 'teleport' | 'both'

export interface XRCapabilities {
  webxr: boolean
  vr: boolean
  ar: boolean
  hitTest: boolean
  handTracking: boolean
}

export interface XRRuntimeConfig {
  enabled: boolean
  vr: boolean
  ar: boolean
  referenceSpace: XRReferenceSpace
  locomotion: XRLocomotionMode
  worldScale: number
  arPassthrough: boolean
  arHitTest: boolean
  handTracking: boolean
  comfortTurn: boolean
  eyeHeight: number
}

export const defaultXRConfig: XRRuntimeConfig = {
  enabled: false,
  vr: true,
  ar: true,
  referenceSpace: 'local-floor',
  locomotion: 'both',
  worldScale: 1,
  arPassthrough: true,
  arHitTest: true,
  handTracking: true,
  comfortTurn: true,
  eyeHeight: 1.6,
}

export interface XRState {
  activeMode: XRMode
  previewMode: XRPreviewMode
  capabilities: XRCapabilities
  anchored: boolean
  error: string
}

export interface XRLocomotionFrame {
  moveX: number
  moveZ: number
  turnDelta: number
  jump: boolean
  teleportTarget?: Vector3
}

export interface XRGamepadSample {
  handedness: 'left' | 'right' | 'none'
  axes: readonly number[]
  buttons: readonly { pressed: boolean }[]
}

export function computeLocomotion(
  pads: readonly XRGamepadSample[],
  config: Pick<XRRuntimeConfig, 'locomotion' | 'comfortTurn'>,
  state: { snapArmed: boolean },
  dt: number,
): XRLocomotionFrame {
  let moveX = 0
  let moveZ = 0
  let turnDelta = 0
  let jump = false
  const deadzone = 0.18

  for (const pad of pads) {
    const axX = pad.axes.length >= 4 ? (pad.axes[2] ?? 0) : (pad.axes[0] ?? 0)
    const axY = pad.axes.length >= 4 ? (pad.axes[3] ?? 0) : (pad.axes[1] ?? 0)
    if (pad.handedness === 'left' || pad.handedness === 'none') {
      if (config.locomotion !== 'teleport') {
        if (Math.abs(axX) > deadzone) moveX += axX
        if (Math.abs(axY) > deadzone) moveZ += axY
      }
      if (pad.buttons[4]?.pressed) jump = true
    } else if (pad.handedness === 'right') {
      if (config.comfortTurn) {
        if (Math.abs(axX) > 0.65 && state.snapArmed) {
          turnDelta -= Math.sign(axX) * (Math.PI / 6)
          state.snapArmed = false
        } else if (Math.abs(axX) < 0.25) {
          state.snapArmed = true
        }
      } else if (Math.abs(axX) > deadzone) {
        turnDelta -= axX * 1.8 * dt
      }
      if (pad.buttons[4]?.pressed || pad.buttons[0]?.pressed) jump = true
    }
  }

  const mag = Math.hypot(moveX, moveZ)
  if (mag > 1) {
    moveX /= mag
    moveZ /= mag
  }
  return { moveX, moveZ, turnDelta, jump }
}

type XRNavigator = Navigator & {
  xr?: {
    isSessionSupported(mode: 'immersive-vr' | 'immersive-ar'): Promise<boolean>
    requestSession(
      mode: 'immersive-vr' | 'immersive-ar',
      options?: {
        requiredFeatures?: string[]
        optionalFeatures?: string[]
      },
    ): Promise<XRSessionLike>
  }
}

interface XRSessionLike extends EventTarget {
  inputSources?: Iterable<{
    handedness?: 'left' | 'right' | 'none'
    gamepad?: { axes: readonly number[]; buttons: readonly { pressed: boolean }[] }
  }>
  requestReferenceSpace?(type: string): Promise<unknown>
  requestHitTestSource?(options: { space: unknown }): Promise<XRHitTestSourceLike> | undefined
  end(): Promise<void>
}

interface XRHitTestSourceLike {
  cancel?(): void
}

interface XRFrameLike {
  getHitTestResults?(source: XRHitTestSourceLike): Array<{
    getPose(referenceSpace: unknown): { transform: { matrix: Float32Array } } | null
  }>
}

type StateListener = (state: XRState) => void

export class XRManager {
  readonly rig = new Group()
  private readonly controllerRays: Line[] = []
  private readonly reticle: Mesh
  private readonly raycaster = new Raycaster()
  private readonly groundPlane = new Plane(new Vector3(0, 1, 0), 0)
  private readonly tempMatrix = new Matrix4()
  private readonly tempPos = new Vector3()
  private readonly tempDir = new Vector3()
  private readonly tempForward = new Vector3()
  private readonly tempRight = new Vector3()
  private readonly tempHit = new Vector3()
  private readonly tempQuat = new Quaternion()
  private readonly gamepadScratch: XRGamepadSample[] = []
  private readonly listeners = new Set<StateListener>()
  private readonly snapState = { snapArmed: true }
  private lastRigScale = 1

  private config: XRRuntimeConfig = { ...defaultXRConfig }
  private session: XRSessionLike | null = null
  private hitTestSource: XRHitTestSourceLike | null = null
  private savedBackground: Color | Texture | null = null
  private savedClearAlpha = 1
  private hasSavedBackdrop = false
  private pendingTeleport?: Vector3
  private anchorPosition = new Vector3()

  private state: XRState = {
    activeMode: 'none',
    previewMode: 'off',
    capabilities: {
      webxr: false,
      vr: false,
      ar: false,
      hitTest: false,
      handTracking: false,
    },
    anchored: false,
    error: '',
  }

  private readonly renderer: WebGLRenderer
  private readonly scene: Scene

  constructor(renderer: WebGLRenderer, scene: Scene) {
    this.renderer = renderer
    this.scene = scene
    this.rig.name = 'poyraz-xr-rig'
    this.reticle = new Mesh(
      new RingGeometry(0.11, 0.16, 32).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: '#58efcb', transparent: true, opacity: 0.85 }),
    )
    this.reticle.name = 'poyraz-xr-reticle'
    this.reticle.visible = false
    this.reticle.matrixAutoUpdate = false
  }

  get currentState(): XRState {
    return this.state
  }

  get currentConfig(): XRRuntimeConfig {
    return this.config
  }

  get isPresenting(): boolean {
    return this.state.activeMode !== 'none'
  }

  get activeMode(): XRMode {
    return this.state.activeMode
  }

  get anchor(): Vector3 {
    return this.anchorPosition
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener)
    listener(this.state)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit(patch: Partial<XRState>) {
    this.state = { ...this.state, ...patch }
    for (const listener of this.listeners) listener(this.state)
  }

  configure(next: Partial<XRRuntimeConfig>) {
    this.config = { ...this.config, ...next }
    const scale = Math.max(0.05, Math.min(2, this.config.worldScale))
    this.config.worldScale = scale
    const invScale = 1 / scale
    if (invScale !== this.lastRigScale) {
      this.lastRigScale = invScale
      this.rig.scale.setScalar(invScale)
    }
  }

  setPreviewMode(previewMode: XRPreviewMode) {
    this.emit({ previewMode })
  }

  async detectCapabilities(): Promise<XRCapabilities> {
    const xr = typeof navigator !== 'undefined' ? (navigator as XRNavigator).xr : undefined
    if (!xr || typeof xr.isSessionSupported !== 'function') {
      const capabilities: XRCapabilities = {
        webxr: false,
        vr: false,
        ar: false,
        hitTest: false,
        handTracking: false,
      }
      this.emit({ capabilities })
      return capabilities
    }

    const [vr, ar] = await Promise.all([
      xr.isSessionSupported('immersive-vr').catch(() => false),
      xr.isSessionSupported('immersive-ar').catch(() => false),
    ])

    const capabilities: XRCapabilities = {
      webxr: true,
      vr,
      ar,
      hitTest: ar,
      handTracking: vr || ar,
    }
    this.emit({ capabilities })
    return capabilities
  }

  async enterVR(overrides?: Partial<XRRuntimeConfig>): Promise<boolean> {
    if (overrides) this.configure(overrides)
    return this.enterSession('vr')
  }

  async enterAR(overrides?: Partial<XRRuntimeConfig>): Promise<boolean> {
    if (overrides) this.configure(overrides)
    return this.enterSession('ar')
  }

  private async enterSession(mode: 'vr' | 'ar'): Promise<boolean> {
    if (this.session) {
      this.emit({ error: t('xr.sessionActive') })
      return false
    }
    const xr = typeof navigator !== 'undefined' ? (navigator as XRNavigator).xr : undefined
    if (!xr) {
      this.emit({ error: t('xr.unsupported') })
      return false
    }

    const sessionType = mode === 'ar' ? 'immersive-ar' : 'immersive-vr'
    const supported = await xr.isSessionSupported(sessionType).catch(() => false)
    if (!supported) {
      this.emit({ error: t(mode === 'ar' ? 'xr.arUnsupported' : 'xr.vrUnsupported') })
      return false
    }

    const optionalFeatures = new Set<string>(['local-floor', 'local', this.config.referenceSpace])
    if (this.config.handTracking) optionalFeatures.add('hand-tracking')
    if (mode === 'ar' && this.config.arHitTest) optionalFeatures.add('hit-test')

    try {
      const session = await xr.requestSession(sessionType, {
        optionalFeatures: [...optionalFeatures],
      })
      this.session = session
      this.renderer.xr.enabled = true
      this.renderer.xr.setReferenceSpaceType(this.config.referenceSpace)
      await this.renderer.xr.setSession(session as unknown as XRSession)

      if (!this.rig.parent) this.scene.add(this.rig)
      if (!this.reticle.parent) this.scene.add(this.reticle)
      this.setupControllers()

      if (mode === 'ar' && this.config.arPassthrough) {
        this.applyPassthrough()
      }
      if (mode === 'ar' && this.config.arHitTest && session.requestReferenceSpace && session.requestHitTestSource) {
        try {
          const viewerSpace = await session.requestReferenceSpace('viewer')
          const hitSource = await session.requestHitTestSource({ space: viewerSpace })
          this.hitTestSource = hitSource ?? null
        } catch {
          this.hitTestSource = null
        }
      }

      session.addEventListener('end', this.handleSessionEnd, { once: true })
      this.emit({ activeMode: mode, error: '', anchored: false })
      return true
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      this.emit({ error: t('xr.sessionFailed', { reason }) })
      return false
    }
  }

  private applyPassthrough() {
    if (this.hasSavedBackdrop) return
    this.savedBackground = this.scene.background instanceof Color || this.scene.background instanceof Texture
      ? this.scene.background
      : null
    this.savedClearAlpha = this.renderer.getClearAlpha()
    this.hasSavedBackdrop = true
    this.scene.background = null
    this.renderer.setClearAlpha(0)
  }

  private restoreBackdrop() {
    if (!this.hasSavedBackdrop) return
    this.scene.background = this.savedBackground
    this.renderer.setClearAlpha(this.savedClearAlpha)
    this.savedBackground = null
    this.hasSavedBackdrop = false
  }

  private setupControllers() {
    this.clearControllers()
    for (let i = 0; i < 2; i++) {
      const controller = this.renderer.xr.getController(i)
      const geometry = new BufferGeometry().setFromPoints([
        new Vector3(0, 0, 0),
        new Vector3(0, 0, -4),
      ])
      const ray = new Line(
        geometry,
        new LineBasicMaterial({ color: i === 0 ? '#67e8f9' : '#a78bfa' }),
      )
      ray.name = 'xr-ray-' + i
      controller.add(ray)
      controller.addEventListener('selectstart', () => this.onControllerSelect(controller))
      this.rig.add(controller)
      this.controllerRays.push(ray)
    }
  }

  private clearControllers() {
    for (const ray of this.controllerRays) {
      ray.parent?.remove(ray)
      ray.geometry.dispose()
      ;(ray.material as LineBasicMaterial).dispose()
    }
    this.controllerRays.length = 0
  }

  private onControllerSelect(controller: Group) {
    if (this.state.activeMode === 'ar' && this.reticle.visible) {
      this.anchorPosition.setFromMatrixPosition(this.reticle.matrix)
      this.emit({ anchored: true })
      return
    }
    if (this.state.activeMode === 'vr' && this.config.locomotion !== 'smooth') {
      this.tempMatrix.identity().extractRotation(controller.matrixWorld)
      this.tempPos.setFromMatrixPosition(controller.matrixWorld)
      this.tempDir.set(0, 0, -1).applyMatrix4(this.tempMatrix).normalize()
      this.raycaster.set(this.tempPos, this.tempDir)
      const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this.tempHit)
      if (hit && hit.distanceTo(this.tempPos) <= 24) {
        this.pendingTeleport = hit.clone()
      }
    }
  }

  updateFrame(dt: number, xrFrame?: unknown): XRLocomotionFrame | null {
    if (!this.session) return null

    // Update AR surface hit-test reticle
    if (this.state.activeMode === 'ar' && this.hitTestSource && xrFrame) {
      const frame = xrFrame as XRFrameLike
      const refSpace = this.renderer.xr.getReferenceSpace()
      const hits = refSpace && frame.getHitTestResults?.(this.hitTestSource)
      const first = hits?.[0]
      const pose = first ? first.getPose(refSpace) : null
      if (pose) {
        this.reticle.visible = true
        this.reticle.matrix.fromArray(pose.transform.matrix)
      } else {
        this.reticle.visible = false
      }
    }

    const pads = this.gamepadScratch
    pads.length = 0
    if (this.session.inputSources) {
      for (const source of this.session.inputSources) {
        if (!source.gamepad) continue
        pads.push({
          handedness: source.handedness ?? 'none',
          axes: source.gamepad.axes,
          buttons: source.gamepad.buttons,
        })
      }
    }

    const motion = computeLocomotion(pads, this.config, this.snapState, dt)
    if (this.pendingTeleport) {
      motion.teleportTarget = this.pendingTeleport
      this.pendingTeleport = undefined
    }

    // Apply yaw orientation to smooth locomotion relative to headset forward direction
    if (motion.moveX !== 0 || motion.moveZ !== 0) {
      const xrCam = this.renderer.xr.getCamera()
      xrCam.getWorldQuaternion(this.tempQuat)
      this.tempForward.set(0, 0, -1).applyQuaternion(this.tempQuat)
      this.tempForward.y = 0
      if (this.tempForward.lengthSq() > 1e-4) this.tempForward.normalize()
      this.tempRight.set(-this.tempForward.z, 0, this.tempForward.x)
      const worldX = this.tempRight.x * motion.moveX - this.tempForward.x * motion.moveZ
      const worldZ = this.tempRight.z * motion.moveX - this.tempForward.z * motion.moveZ
      motion.moveX = worldX
      motion.moveZ = worldZ
    }

    return motion
  }

  async exit(): Promise<void> {
    if (!this.session) return
    const current = this.session
    try {
      await current.end()
    } catch {
      this.handleSessionEnd()
    }
  }

  private handleSessionEnd = () => {
    this.hitTestSource?.cancel?.()
    this.hitTestSource = null
    this.session = null
    this.renderer.xr.enabled = false
    this.reticle.visible = false
    this.clearControllers()
    this.restoreBackdrop()
    this.emit({ activeMode: 'none', anchored: false })
  }

  dispose() {
    if (this.session) {
      void this.exit()
    }
    this.clearControllers()
    this.restoreBackdrop()
    this.reticle.removeFromParent()
    this.reticle.geometry.dispose()
    ;(this.reticle.material as MeshBasicMaterial).dispose()
    this.rig.removeFromParent()
    this.listeners.clear()
  }
}
