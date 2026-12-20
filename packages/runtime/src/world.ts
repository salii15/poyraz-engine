import { courseGate, fleet } from './environment/fleet'
import { spawnPose } from './rig'
import { mixes } from './sound'
import { Soundscape } from './soundscape'
import { conditions } from './climate'
import type { Meter } from './widgets'
import { Weather } from './weather'
import * as T from 'three'
import {
  releaseTree,
  type Actions,
  type GameContext,
  type GameModule,
  type XRLocomotionFrame,
  type XRManager,
} from '@platform/engine'
import { defaultXR } from './xr.ts'
import { hudChanged } from './hudDiff.ts'
import type { Entity, Level } from './format'
import { asset, environment } from './art'
import { surface, reflectionMap } from './material'
import { decodeModel } from './model'
import { GroundLighting, bakeGround } from './bake'
import { baked, fixed } from './lighting'
import { Detail, ready, defaults, ShadowMeter } from './lod'
import { budget, defaultGraphics } from './graphics'
import { Cascades } from './cascades'
import { Effects } from './effects'
import { SceneShaders } from './sceneShaders'
import { Landscape } from './landscape'
import { crossing } from './paths'
import { elevation, landLimit } from './land'
import { Radiance } from './panorama'
import { Animator } from './animator'
import { checkpoint } from './environment/convoy'
import { createCoast } from './environment/coast'
import { Round } from './simulation'
export { asset } from './art'
export { reflectionMap, surface } from './material'
export { Round } from './simulation'
const palette = {
  day: ['#99d9ff', '#fff1cd', '#d5efff', 2.22],
  sunset: ['#ffb794', '#ffb066', '#ffddec', 2.42],
  night: ['#454f97', '#9dbeff', '#c4b9ff', 1.3],
} as const
export interface Hud {
  shoal?: boolean
  lock?: boolean
  instruments?: Record<Meter, string>
  gauges?: string
  health: number
  inventory: Round['inventory']
  driving: boolean
  speed: number
  nearby: boolean
  score: number
  status: Round['status']
  locked: boolean
  boost: boolean
  message: string
}
export const initialCamera = () => ({ yaw: 0.31, tilt: 0.59, zoom: 1, x: 0, z: 0 })
export class World implements GameModule {
  private fleet?: ReturnType<typeof fleet>
  private design = ''
  private resetHeld = false
  bridge = false
  pitch = 0
  rudder = 0
  private sound?: Soundscape
  audio(ctx: AudioContext) {
    this.sound = new Soundscape(ctx)
  }
  horn() {
    this.sound?.horn()
  }
  private weather?: Weather
  landscape?: Landscape
  private coast?: ReturnType<typeof createCoast>
  private renderer!: T.WebGLRenderer
  private xr?: XRManager
  private perspective = new T.PerspectiveCamera(59, 1, 0.08, 600)
  get camera() {
    return this.xr?.isPresenting || this.coast || this.landscape ? this.perspective : this.ortho
  }
  private ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 140)
  readonly bindings: Record<string, string>
  readonly nodes = new Map<string, T.Group>()
  readonly details = new Map<string, Detail>()
  readonly meter = new ShadowMeter()
  private cascades = new Cascades()
  private effects = new Effects()
  private shaders = new SceneShaders()
  private radiance = new Radiance()
  private mobile = matchMedia('(pointer: coarse)').matches
  pixelBudget() {
    return budget(this.level.graphics ?? defaultGraphics, this.mobile).pixels
  }
  private groundLight = new GroundLighting()
  private staticLights = new Set<string>()
  private get sunDirection() {
    return this.landscape?.sky.uniforms.sun.value ?? this.coast?.direction ?? this.sun.position
  }
  private radius() {
    const q = budget(this.level.graphics ?? defaultGraphics, this.mobile)
    return q.low || (this.mobile && this.level.land?.look) ? 3 : this.mobile ? 4 : q.high ? 6 : 5
  }
  bake(resolution: NonNullable<Level['bake']>['resolution']) {
    const direction = this.sunDirection
    return bakeGround(this.level, this.details, direction, this.coast?.tower, resolution)
  }
  previewProxies = false
  private animators = new Map<string, Animator>()
  private forget(id: string) {
    this.details.get(id)?.dispose()
    this.details.delete(id)
    this.animators.get(id)?.dispose()
    this.animators.delete(id)
  }
  private scene!: T.Scene
  private reflection?: T.Texture
  private environment = () => (this.reflection ??= reflectionMap())
  private terrain?: T.Mesh
  private sun = new T.DirectionalLight()
  private ambient = new T.HemisphereLight()
  private marker = new T.Mesh(
    new T.RingGeometry(0.98, 1.055, 48),
    new T.MeshBasicMaterial({ color: '#fff9bb', side: T.DoubleSide }),
  )
  view = initialCamera()
  aspect = 1
  time = 0
  selected = ''
  editing: boolean
  dragBlocked = false
  private last?: Hud
  round: Round
  level: Level
  stick = { x: 0, z: 0 }
  target?: T.Vector3
  private enterHeld = false
  brake = false
  sprint = false
  jumpHeld = false
  onError?: (s: string) => void
  private pending: Promise<void>[] = []
  onHud?: (hud: Hud) => void
  constructor(level: Level, editing: boolean) {
    this.level = level
    this.round = new Round(level)
    this.editing = editing
    this.bindings = editing
      ? {}
      : {
          ShiftLeft: 'sprint',
          ShiftRight: 'sprint',
          KeyE: 'board',
          KeyR: 'recover',
          KeyQ: 'yawLeft',
          KeyC: 'yawRight',
          Space: 'jump',
          KeyA: 'left',
          KeyD: 'right',
          KeyW: 'up',
          KeyS: 'down',
          ArrowUp: 'noseDown',
          ArrowDown: 'noseUp',
          ArrowRight: 'right',
          ArrowLeft: 'left',
        }
    if (!editing) this.view = { yaw: 0, tilt: 0.78, zoom: 1.04, x: 0, z: 0 }
  }
  async load(ctx: GameContext) {
    await ready
    if (ctx.signal.aborted) return
    this.scene = ctx.scene
    this.renderer = ctx.renderer
    this.xr = ctx.xr
    this.xr.configure(this.level.xr ?? defaultXR)
    this.sun.position.set(-7, 13, 6)
    this.sun.castShadow = true
    this.sun.shadow.camera.layers.enable(1)
    Object.assign(this.sun.shadow.camera, {
      left: -14,
      right: 14,
      top: 14,
      bottom: -14,
      near: 0.1,
      far: 38,
    })
    const resolution = matchMedia('(pointer: coarse)').matches ? 1024 : 1536
    this.sun.shadow.mapSize.set(resolution, resolution)
    this.sun.shadow.normalBias = 0.026
    this.sun.shadow.bias = -0.00032
    this.marker.rotation.x = -Math.PI / 2
    this.scene.add(this.sun, this.ambient, this.marker)
    this.sync(this.level, this.selected)
    await Promise.all(this.pending)
  }
  start() {}
  sync(p: Level, selected: string) {
    this.level = p
    this.selected = selected
    this.xr?.configure(p.xr ?? defaultXR)
    if (!this.scene) return
    this.shaders.clear()
    this.radiance.restore(this.scene)
    const key = JSON.stringify([p.light, p.theme, p.coast, !!p.land, !!p.climate])
    if (this.scene.userData.terrain !== key) {
      this.groundLight.clear()
      this.scene.userData.terrain = key
      this.landscape?.dispose()
      this.landscape = undefined
      if (this.weather) {
        this.weather.root.removeFromParent()
        releaseTree(this.weather.root)
        this.weather = undefined
      }
      if (p.climate) {
        this.weather = new Weather()
        this.scene.add(this.weather.root)
      }
      if (this.coast) {
        this.coast.terrain.dispose()
        this.coast.root.removeFromParent()
        releaseTree(this.coast.root)
        this.coast = undefined
      }
      this.renderer.toneMapping = p.coast ? T.ACESFilmicToneMapping : T.NoToneMapping
      this.renderer.toneMappingExposure = p.coast?.exposure ?? 1
      this.scene.environment = p.coast ? this.environment() : null
      this.scene.environmentIntensity = 0.24
      this.sun.shadow.camera.far = p.coast ? 115 : 38
      this.sun.shadow.bias = p.coast ? -0.00008 : -0.00032
      this.sun.shadow.camera.updateProjectionMatrix()
      if (p.land) {
        if (this.terrain) {
          this.terrain.removeFromParent()
          releaseTree(this.terrain)
          this.terrain = undefined
        }
        this.landscape = new Landscape(p)
        this.landscape.onBatch = (mesh) => {
          this.meter.bind(mesh)
          if (
            this.cascades.count ===
            budget(this.level.graphics ?? defaultGraphics, this.mobile).cascades
          )
            this.bindShaders(mesh)
        }
        this.scene.add(this.landscape.root)
        if (this.scene.background instanceof T.Texture) this.scene.background.dispose()
        this.scene.userData.sky = undefined
        this.scene.background = this.landscape.sky.uniforms.haze.value
        this.sun.shadow.camera.far = 120
        this.sun.shadow.camera.updateProjectionMatrix()
        this.sun.shadow.bias = -0.00008
        const [, sun, sky, power] = palette[p.light]
        this.sun.color.set(sun)
        this.sun.intensity = power * 1.44
        this.ambient.color.set(sky)
        this.ambient.intensity = p.light === 'night' ? 0.55 : 1.68
        this.ambient.groundColor.set('#dcc294')
      } else if (p.coast) {
        if (this.terrain) {
          this.terrain.removeFromParent()
          releaseTree(this.terrain)
          this.terrain = undefined
        }
        this.coast = createCoast(p)
        this.scene.add(this.coast.root)
        this.meter.bind(this.coast.root)
        if (this.scene.background instanceof T.Texture) this.scene.background.dispose()
        this.scene.userData.sky = undefined
        this.scene.background = this.coast.haze
        this.scene.fog = new T.FogExp2(this.coast.haze, p.coast.fog)
        this.sun.color.set(
          p.light === 'sunset' ? 0xffc078 : p.light === 'night' ? 0xbacfff : 0xfff1d8,
        )
        this.sun.intensity = p.light === 'night' ? 1.1 : p.light === 'day' ? 3.1 : 4.2
        this.ambient.color.set(0xc3dcff)
        this.ambient.intensity = p.light === 'night' ? 0.36 : 1.32
        this.ambient.groundColor.set(0xb99171)
      } else {
        this.sun.target.position.set(0, 0, 0)
        this.sun.target.updateMatrixWorld()
        this.sun.position.set(-7, 13, 6)
        const [fog, sun, sky, power] = palette[p.light]
        if (this.scene.userData.sky !== p.light) {
          const skybox = document.createElement('canvas')
          skybox.width = 2
          skybox.height = 256
          const ctx = skybox.getContext('2d')!
          const gradient = ctx.createLinearGradient(0, 0, 0, 256)
          gradient.addColorStop(0, fog)
          gradient.addColorStop(
            0.72,
            { day: '#e5faff', sunset: '#ffe0c4', night: '#929acc' }[p.light],
          )
          gradient.addColorStop(1, { day: '#aedcff', sunset: '#f6a8bc', night: '#313669' }[p.light])
          ctx.fillStyle = gradient
          ctx.fillRect(0, 0, 2, 256)
          const tex = new T.CanvasTexture(skybox)
          tex.colorSpace = T.SRGBColorSpace
          if (this.scene.background instanceof T.Texture) this.scene.background.dispose()
          this.scene.background = tex
          this.scene.userData.sky = p.light
        }
        this.scene.fog = new T.Fog(fog, 40, 83)
        this.sun.color.set(sun)
        this.sun.intensity = power
        this.ambient.color.set(sky)
        this.ambient.groundColor.set(p.light === 'night' ? '#8378ac' : '#ffdfd0')
        this.ambient.intensity = p.light === 'night' ? 1.07 : 1.88
        if (this.terrain?.userData.theme !== p.theme) {
          if (this.terrain) {
            this.terrain.removeFromParent()
            releaseTree(this.terrain)
          }
          this.terrain = environment(p.theme)
          this.terrain.userData.theme = p.theme
          this.scene.add(this.terrain)
          this.meter.bind(this.terrain)
        }
      }
    }
    const graphics = p.graphics ?? defaultGraphics
    this.radiance.apply(
      this.scene,
      graphics,
      budget(graphics, this.mobile).hdrWidth,
      p.panorama,
      p.coast || p.vehicle ? this.environment() : null,
    )
    if (this.coast)
      this.coast.sky.visible =
        !!p.coast?.sky && !(graphics.backdrop && graphics.environment !== 'scene')
    if (this.landscape && p.land) {
      this.landscape.sky.sky.visible = !(graphics.backdrop && graphics.environment !== 'scene')
      this.landscape.sync(p.land, p.entities)
      this.pan(0, 0)
      const r = this.radius()
      this.scene.fog = new T.Fog(this.landscape.sky.uniforms.haze.value, 20, r * 30)
      this.landscape.update(this.view.x, this.view.z, r)
      const loading = this.landscape.textures(p, this.mobile || r === 3)
      if (this.editing) void loading.catch(() => this.onError?.('Failed to load terrain texture.'))
      else this.pending.push(loading)
    }
    this.renderer.toneMappingExposure = (p.coast?.exposure ?? 1) * graphics.exposure
    this.renderer.toneMapping =
      p.land || p.coast || graphics.environment !== 'scene' || graphics.exposure !== 1
        ? T.ACESFilmicToneMapping
        : T.NoToneMapping
    if (graphics.tone !== 'auto')
      this.renderer.toneMapping = {
        aces: T.ACESFilmicToneMapping,
        agx: T.AgXToneMapping,
        neutral: T.NeutralToneMapping,
      }[graphics.tone]
    if (!p.land)
      this.groundLight.apply(
        p,
        this.coast ? [this.coast.terrain.ground, this.coast.terrain.road] : [this.terrain!],
      )
    this.staticLights.clear()
    const lightmap = baked(p)
    if (lightmap) for (const e of p.entities) if (fixed(e, p)) this.staticLights.add(e.id)
    if (this.coast?.tower) this.coast.tower.castShadow = !lightmap
    const keep = new Set(p.entities.map((e) => e.id))
    for (const [id, o] of this.nodes)
      if (!keep.has(id)) {
        this.forget(id)
        o.removeFromParent()
        releaseTree(o)
        this.nodes.delete(id)
      }
    this.marker.visible = false
    for (const e of p.entities) {
      let o = this.nodes.get(e.id)
      const key =
        e.model ??
        e.kind + e.color + p.theme + (e.kind === 'gate' ? (p.vehicle?.kind ?? '') + e.rule : '')
      if (!o || o.userData.key !== key) {
        if (o) {
          this.forget(e.id)
          o.removeFromParent()
          releaseTree(o)
        }
        o = e.model
          ? new T.Group()
          : p.vehicle && e.kind === 'gate'
            ? courseGate(p.vehicle.kind, e.rule === 'finish')
            : p.coast && e.kind === 'gate'
              ? checkpoint(e.rule === 'finish')
              : asset(e, p.theme)
        if (e.model) {
          const dest = o
          const request = decodeModel(p.models!.find((m) => m.id === e.model)!)
            .then(({ root, source, clips }) => {
              if (this.nodes.get(e.id) !== dest) {
                releaseTree(root)
                return
              }
              dest.add(root)
              if (clips.length) this.animators.set(e.id, new Animator(source, clips))
              surface(
                dest,
                this.level.entities.find((v) => v.id === e.id) ?? e,
                this.environment,
                this.level,
              )
              this.details.set(e.id, new Detail(dest, this.meter))
              this.bindShaders(dest)
              this.onError?.('')
            })
            .catch((err) => {
              if (this.editing) this.onError?.(String(err))
              else throw err
            })
          if (!this.editing) this.pending.push(request)
        }
        if (!e.model) this.details.set(e.id, new Detail(o, this.meter))
        o.userData = { id: e.id, key }
        this.nodes.set(e.id, o)
        this.scene.add(o)
      }
      surface(o, e, this.environment, p)
      this.place(e)
    }
    const design = JSON.stringify(p.vehicle) ?? ''
    if (this.design !== design) {
      if (this.fleet) {
        this.fleet.root.removeFromParent()
        releaseTree(this.fleet.root)
      }
      this.design = design
      this.fleet = p.vehicle ? fleet(p.vehicle) : undefined
      if (this.fleet) this.scene.add(this.fleet.root)
    }
    if (this.editing && p.land && p.vehicle)
      this.fleet?.preview(
        spawnPose(
          p.land,
          p.vehicle,
          p.entities.find((e) => e.kind === 'hero')!,
        ),
      )
    this.cascades.configure(
      this.scene,
      this.camera,
      this.sun,
      this.sunDirection,
      graphics,
      budget(graphics, this.mobile),
    )
    this.bindShaders(this.scene)
  }
  private bindShaders(root: T.Object3D) {
    this.shaders.bind(
      root,
      !!budget(this.level.graphics ?? defaultGraphics, this.mobile).reflectionSteps,
      this.cascades,
    )
  }
  draw(renderer: T.WebGLRenderer) {
    const g = this.level.graphics ?? defaultGraphics
    this.cascades.update(this.camera)
    this.effects.draw(
      renderer,
      this.scene,
      this.camera,
      g,
      budget(g, this.mobile),
      this.sunDirection,
      this.time,
    )
  }
  place(e: Entity) {
    const o = this.nodes.get(e.id)!
    const floor = elevation(this.landscape?.data, e.x, e.z)
    o.position.set(e.x, 0.08 + e.y + floor, e.z)
    o.rotation.y = ((e.yaw + (e.kind === 'hero' ? (e.motion?.facing ?? 0) : 0)) * Math.PI) / 180
    o.scale.setScalar(e.scale)
    o.visible = e.visible && !(this.editing && e.kind === 'hero' && this.level.vehicle?.seated)
    if (this.editing && this.selected === e.id) {
      this.marker.visible = e.visible
      this.marker.position.set(e.x, floor + 0.095, e.z)
      this.marker.scale.setScalar(
        e.scale * (e.kind === 'gate' ? 1.8 : e.kind === 'hero' ? 0.83 : 1),
      )
    }
  }
  pan(dx: number, dy: number) {
    if (!this.landscape) return
    const v = this.view,
      c = Math.cos(v.yaw),
      s = Math.sin(v.yaw),
      limit = landLimit(this.landscape.data)
    v.x = T.MathUtils.clamp(v.x + (c * dx + s * dy) / v.zoom, -limit, limit)
    v.z = T.MathUtils.clamp(v.z + (c * dy - s * dx) / v.zoom, -limit, limit)
  }
  resize(aspect: number) {
    this.aspect = aspect
  }
  update(dt: number, a: Actions) {
    this.time += dt
    if (this.animators.size)
      for (const e of this.level.entities) {
        const controlled = !this.editing && e.kind === 'hero'
        const override = this.round.overrides.get(e.id)
        const clip =
          override?.clip ?? (controlled ? e.motion?.[this.round.state] : e.motion?.preview) ?? 0
        this.animators
          .get(e.id)
          ?.update(
            dt,
            clip,
            e.motion?.rate ?? 1,
            controlled &&
              !override &&
              this.round.state === 'airborne' &&
              clip !== e.motion?.idle &&
              clip !== e.motion?.walk &&
              clip !== e.motion?.run,
          )
      }
    if (this.editing) {
      if (!this.dragBlocked) {
        this.view.yaw -= a.dragX * 4
        this.view.tilt = T.MathUtils.clamp(this.view.tilt + a.dragY * 1.8, 0.18, 1.48)
        this.view.zoom = T.MathUtils.clamp(this.view.zoom * Math.exp(a.zoom), 0.55, 4.8)
      }
      return
    }
    const r = this.round
    let x = Number(a.held('right')) - Number(a.held('left')) + this.stick.x
    let z = Number(a.held('down')) - Number(a.held('up')) + this.stick.z
    const rover = r.physics.mount,
      rig = r.physics.rig
    const nose = Number(a.held('noseUp')) - Number(a.held('noseDown'))
    if (rig?.driving && rig.config.kind === 'plane') {
      rig.pitch = this.pitch + nose
      rig.rudder = this.rudder + Number(a.held('yawRight')) - Number(a.held('yawLeft'))
    } else z += nose
    if (rig?.driving && a.held('recover') && !this.resetHeld) rig.reset()
    this.resetHeld = a.held('recover')
    if (a.held('board') && !this.enterHeld) r.toggleVehicle()
    this.enterHeld = a.held('board')
    if (rover) rover.brake = rover.driving && (this.brake || a.held('jump'))
    if (x || z || rover?.driving) this.target = undefined
    if (this.target) {
      x = this.target.x - r.x
      z = this.target.z - r.z
      const d = Math.hypot(x, z)
      if (d < 0.12) {
        this.target = undefined
        x = z = 0
      } else {
        x /= d
        z /= d
      }
    }
    if (a.held('jump') && !this.jumpHeld) r.jump()
    this.jumpHeld = a.held('jump')
    r.step(dt, x, z, this.sprint || a.held('sprint'))
    if (this.sound) {
      const sea = this.level.land?.sea
      const depth = sea ? sea.height - elevation(this.level.land, r.x, r.z) : 0
      const speed = rover?.driving ? rover.speed : 0
      this.sound.update(
        {
          climate: this.level.climate,
          night: this.level.light === 'night',
          sea: sea
            ? Math.max(0.01, sea.swell) * Math.max(0, 1 + Math.min(depth, 0) / 12)
            : this.level.coast?.sea
              ? 1
              : 0,
          depth,
          motor: rover?.driving ? (rig?.config.kind ?? 'truck') : undefined,
          power: rig?.throttle ?? speed / 90,
          speed,
          rpm: rig?.transmission.rpm ?? 800 + speed * 39,
          inside: this.bridge && !!rig?.driving,
          score: r.score,
          health: r.health,
        },
        this.level.audio ?? mixes.balanced,
        r.elapsed,
      )
    }
    const gauges = rig?.driving
      ? rig.config.kind === 'plane'
        ? 'TAS ' +
          rig.airspeed +
          ' km/h   ·   ' +
          Math.round(rig.body.position.y) +
          ' m   ·   ' +
          Math.round(rig.body.velocity.y) +
          ' m/s   ·   ' +
          Math.round(rig.throttle * 100) +
          '%' +
          (rig.stall ? '   STALL' : '')
        : rig.config.kind === 'truck'
          ? (rig.transmission.gear < 0 ? 'R' : 'D' + rig.transmission.gear) +
            '   ·   ' +
            Math.round(rig.transmission.rpm / 50) * 50 +
            ' RPM'
          : (rig.config.kind === 'ship'
              ? 'Engine ' + Math.round(100 * rig.throttle) + '% · '
              : '') +
            (rig.speed / 1.852).toFixed(1) +
            ' kn   ·   Rudder ' +
            Math.round(-rig.steer * 32) +
            '°'
      : undefined
    let instruments: Hud['instruments']
    if (this.level.widgets?.some((w) => w.kind === 'gauge')) {
      const weather = this.level.climate && conditions(this.level.climate, r.elapsed)
      const minutes = Math.floor(
        (weather?.hour ??
          (this.level.light === 'day' ? 12 : this.level.light === 'sunset' ? 18 : 0)) * 60,
      )
      const q = rover?.driving ? rover.body.quaternion : null
      const angle = q
        ? Math.atan2(-2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y))
        : Math.PI - r.heading
      const velocity = rover?.driving ? rover.body.velocity : r.physics.player.body.velocity
      const speed = Math.hypot(velocity.x, velocity.z)
      const sea = this.level.land?.sea
      instruments = {
        speed: Math.round(speed * 3.6) + ' km/h',
        knots: (speed * 1.944).toFixed(1) + ' kn',
        heading: String((Math.round((angle * 180) / Math.PI) + 360) % 360).padStart(3, '0') + '°',
        altitude:
          Math.round((rover?.driving ? rover.body : r.physics.player.body).position.y) + ' m',
        clock:
          String(Math.floor(minutes / 60)).padStart(2, '0') +
          ':' +
          String(minutes % 60).padStart(2, '0'),
        wind: (weather ? Math.hypot(weather.windX, weather.windZ) : 0).toFixed(1) + ' m/s',
        throttle: Math.round((rig?.throttle ?? 0) * 100) + '%',
        depth: sea
          ? Math.max(0, sea.height - elevation(this.level.land, r.x, r.z)).toFixed(1) + ' m'
          : '—',
      }
    }
    let shoal = false
    if (rig?.driving && rig.config.kind === 'ship' && this.level.land?.sea) {
      const a = rig.heading,
        sea = this.level.land.sea
      for (const d of [0, 7, 15, 24]) {
        const depth =
          sea.height - elevation(this.level.land, r.x + Math.sin(a) * d, r.z - Math.cos(a) * d)
        if (depth < 2.5) {
          shoal = true
          break
        }
      }
    }
    const hud = {
      shoal,
      lock: rig?.courseLock,
      instruments,
      gauges,
      health: r.health,
      inventory: { ...r.inventory },
      speed: rover?.speed ?? 0,
      nearby: !!rover?.near(r.physics.player.body),
      driving: !!rover?.driving,
      message: r.message,
      score: r.score,
      locked: r.locked,
      status: r.status,
      boost: r.boosted > 0,
    }
    if (hudChanged(this.last, hud)) {
      this.onHud?.(hud)
      this.last = hud
    }
  }
  render(alpha: number) {
    this.meter.reset()
    const settings = this.level.performance ?? defaults
    // The island base is a flat receiver. Avoid submitting every grass blade and distant cloud.
    if (this.terrain) this.terrain.castShadow = !settings.proxies
    const t = this.time + alpha / 60
    const { yaw, tilt, zoom } = this.view
    const hero = this.round
    const sky = this.landscape?.sky.uniforms ?? this.coast?.uniforms
    const weather =
      this.level.climate &&
      sky &&
      this.weather?.update(
        this.level.climate,
        t,
        sky,
        this.sun,
        this.ambient,
        this.scene,
        this.radius() * 30,
        this.mobile || this.radius() === 3,
        this.level.coast?.fog ?? 0.008,
      )
    if (this.landscape) {
      const land = this.landscape,
        cam = this.perspective
      const x = this.editing ? this.view.x : hero.x,
        z = this.editing ? this.view.z : hero.z
      land.update(x, z, this.radius())
      land.climate(t, weather)
      land.sky.uniforms.time.value = t
      const rig = hero.physics.rig
      if (rig && !this.editing) this.fleet?.update(rig)
      const wake = land.sky.uniforms.wake.value
      if (rig && (rig.config.kind === 'boat' || rig.config.kind === 'ship') && !this.editing) {
        const { position: p, velocity: v } = rig.body
        const normalizer = Math.max(12, Math.hypot(v.x, v.z))
        wake.set(p.x, p.z, -v.x / normalizer, -v.z / normalizer)
      } else wake.set(0, 0, 0, 0)
      const ground = elevation(this.level.land, x, z)
      const y =
        !this.editing && rig?.driving
          ? rig.body.position.y
          : Math.max(ground, land.data.sea?.height ?? -Infinity)
      this.sun.target.position.set(x, y, z)
      this.sun.target.updateMatrixWorld()
      this.sun.position.copy(this.sunDirection).multiplyScalar(55).add(this.sun.target.position)
      cam.aspect = this.aspect
      cam.fov = 58
      cam.updateProjectionMatrix()
      if (this.editing) {
        cam.position
          .setFromSphericalCoords(28 / zoom, Math.PI / 2 - tilt, yaw)
          .add(new T.Vector3(x, y, z))
        cam.position.y = Math.max(
          cam.position.y,
          elevation(land.data, cam.position.x, cam.position.z) + 1,
        )
        cam.lookAt(x, y, z)
      } else if (rig?.driving) {
        const { x: qx, y: qy, z: qz, w: qw } = rig.body.quaternion
        const aft = new T.Vector3(0, 0, 1).applyQuaternion(new T.Quaternion(qx, qy, qz, qw))
        const plane = rig.config.kind === 'plane',
          boat = rig.config.kind === 'boat',
          ship = rig.config.kind === 'ship'
        const dist = ship
          ? Math.min(34, 26 * Math.max(1, 0.64 / this.aspect))
          : (plane ? 14 : boat ? 10 : 7.6) * Math.max(1, 0.84 / this.aspect)
        aft.y = plane ? aft.y * 0.75 : 0
        aft.normalize()
        cam.position.set(x, y + (ship ? 10 : plane ? 4 : 3.4), z).addScaledVector(aft, dist)
        cam.position.y = Math.max(
          cam.position.y,
          elevation(land.data, cam.position.x, cam.position.z) + 1,
        )
        cam.lookAt(x - aft.x * 4, y + (ship ? 3.5 : 1.1) - aft.y * 4, z - aft.z * 4)
        if (ship && this.bridge) {
          const q = new T.Quaternion(qx, qy, qz, qw)
          cam.position
            .set(0, 4.8, -4.72)
            .applyQuaternion(q)
            .add(new T.Vector3(x, y, z))
          cam.lookAt(new T.Vector3(0, -0.135, -1).applyQuaternion(q).add(cam.position))
        }
      } else {
        const dist = this.aspect < 1 ? 9 : 6
        cam.position.set(x, Math.max(y + 4, elevation(land.data, x, z + dist) + 1.4), z + dist)
        cam.lookAt(x, y + 1, z - 2)
        // Keep the chase camera below the roof, including when leaving the far portal.
        if (land.data.paths.some((p) => p.kind === 'cave')) {
          for (let k = 0; k <= dist; k++) {
            const s = crossing(land.data.paths, x, z + k)
            if (s?.path.kind !== 'cave' || s.edge > 1.5) continue
            const h = Math.min(y + 2.36, hero.physics.player.body.position.y + 1.2)
            cam.position.set(x, h, z + Math.min(1.65, Math.max(0.52, k - 0.6)))
            cam.lookAt(x, h - 0.48, z - 3)
            break
          }
        }
      }
    } else if (this.coast) {
      const cam = this.perspective
      const portrait = T.MathUtils.clamp((1 - this.aspect) * 1.85, 0, 1)
      cam.fov = 59 + portrait * 14
      cam.aspect = this.aspect
      cam.updateProjectionMatrix()
      const x = this.editing ? this.view.x : hero.x
      const z = this.editing ? this.view.z : hero.z
      this.coast.terrain.update(z, settings)
      this.coast.frame(t, x, z, this.sun)
      const rover = hero.physics.rover
      if (rover && !this.editing) this.coast.vehicle?.update(rover)
      if (this.editing) {
        cam.position
          .setFromSphericalCoords(15 / zoom, Math.PI / 2 - tilt, yaw)
          .add(new T.Vector3(x, 1, z))
        cam.lookAt(x, 1, z)
      } else if (rover?.driving) {
        const { x: qx, y: qy, z: qz, w: qw } = rover.body.quaternion
        const yaw = Math.atan2(2 * (qx * qz + qy * qw), 1 - 2 * (qx * qx + qy * qy))
        cam.position.set(x + Math.sin(yaw) * 7.8, 3.6, z + Math.cos(yaw) * 7.8)
        cam.lookAt(x, 1.08, z)
      } else {
        cam.position.set(x + 0.85, 2.32 + portrait * 0.62, z + 4.15 + portrait * 1.65)
        cam.lookAt(x + 0.65 + portrait * 0.32, 1.55 - portrait * 0.35, z - 3)
      }
    } else if (this.xr?.isPresenting) {
      const cam = this.perspective
      const xrCfg = this.level.xr ?? defaultXR
      cam.fov = 72
      cam.aspect = this.aspect
      cam.updateProjectionMatrix()
      const rig = this.xr.rig
      const anchor = this.xr.currentState.anchored ? this.xr.anchor : null
      const baseX = anchor ? anchor.x : this.editing ? this.view.x : hero.x
      const baseZ = anchor ? anchor.z : this.editing ? this.view.z : hero.z
      const baseY = anchor ? anchor.y : xrCfg.eyeHeight * (1 - xrCfg.worldScale)
      rig.position.set(baseX, Math.max(0, baseY), baseZ + (this.xr.activeMode === 'ar' ? 2.2 : 1.5))
      rig.rotation.y = this.view.yaw
      if (this.xr.activeMode === 'ar' && xrCfg.arPassthrough) {
        this.scene.background = null
      }
    } else {
      const cam = this.ortho
      const half =
        (this.editing
          ? Math.max(7.0, 8.75 / this.aspect)
          : Math.min(10.4, Math.max(7.95, 9.72 / this.aspect))) / zoom
      cam.top = half
      cam.bottom = -half
      cam.left = -half * this.aspect
      cam.right = -cam.left
      cam.updateProjectionMatrix()
      const x = this.editing ? this.view.x : hero.x * Math.max(0.1, 1 - (half * this.aspect) / 10.8)
      const z = this.editing ? this.view.z : hero.z * 0.29
      const y = this.editing ? 1.04 : 0.72
      cam.position.setFromSphericalCoords(42, Math.PI / 2 - tilt, yaw)
      cam.position.add(new T.Vector3(x, y, z))
      cam.lookAt(x, y, z)
    }
    for (const e of this.level.entities) {
      const o = this.nodes.get(e.id)!
      if (!this.editing) {
        o.visible = e.visible && !hero.taken.has(e.id)
        const info = hero.physics.bodies.get(e.id)
        if (info && e.kind !== 'hero' && info.body.mass > 0) {
          const { position: q, quaternion: r } = info.body
          o.quaternion.set(r.x, r.y, r.z, r.w)
          o.position.set(0, -info.offset, 0).applyQuaternion(o.quaternion)
          o.position.add(new T.Vector3(q.x, q.y + 0.08, q.z))
        }
        if (e.kind === 'hero') {
          if (hero.physics.mount?.driving) o.visible = false
          o.position.set(
            hero.x,
            hero.physics.player.body.position.y - hero.physics.player.offset + 0.08,
            hero.z,
          )
          o.rotation.y = hero.heading + ((e.motion?.facing ?? 0) * Math.PI) / 180
        }
      }
      if (
        !this.editing &&
        this.level.vehicle &&
        e.kind !== 'hero' &&
        e.rule !== 'block' &&
        Math.hypot(e.x - hero.x, e.z - hero.z) > this.radius() * 29
      )
        o.visible = false
      if (e.spin) o.rotation.y = (e.yaw * Math.PI) / 180 + t * 1.85
      if (
        !e.model &&
        (this.editing || (!e.body && e.kind === 'crystal')) &&
        (e.kind === 'crystal' || e.kind === 'hero')
      )
        o.position.y =
          elevation(this.landscape?.data, e.x, e.z) +
          e.y +
          0.095 +
          0.052 * Math.sin(t * 3 + o.position.x)
      if (o.visible)
        this.details
          .get(e.id)
          ?.update(this.camera, e, settings, this.previewProxies, this.staticLights.has(e.id))
      if (e.kind === 'gate' && !this.coast && !this.level.vehicle && !e.model) {
        const portal = o.getObjectByName('portal') as T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
        portal.material.uniforms.clock!.value = t
      }
    }
  }
  ray(canvas: HTMLCanvasElement, x: number, y: number) {
    const r = canvas.getBoundingClientRect()
    const caster = new T.Raycaster()
    caster.setFromCamera(
      new T.Vector2(((x - r.left) * 2) / r.width - 1, 1 - ((y - r.top) * 2) / r.height),
      this.camera,
    )
    return caster
  }
  pick(ray: T.Raycaster) {
    let hit = ray.intersectObjects(
      [...this.nodes.values()].filter((o) => o.visible),
      true,
    )[0]?.object
    while (hit && !hit.userData.id) hit = hit.parent ?? undefined
    return hit?.userData.id as string | undefined
  }
  ground(ray: T.Raycaster, y = 0) {
    if (this.landscape) return this.landscape.hit(ray)
    return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), new T.Vector3())
  }
  onXRInput(motion: XRLocomotionFrame, _dt: number) {
    if (this.editing) return
    if (motion.turnDelta !== 0) this.view.yaw += motion.turnDelta
    if (motion.jump) this.round.jump()
    if (motion.teleportTarget) {
      this.target = motion.teleportTarget.clone()
      return
    }
    this.stick = { x: motion.moveX, z: motion.moveZ }
  }
  pause() {
    this.pitch = this.rudder = 0
    this.brake = false
    this.stick = { x: 0, z: 0 }
    this.target = undefined
  }
  dispose() {
    this.sound?.dispose()
    this.shaders.clear()
    this.cascades.dispose()
    this.landscape?.dispose()
    this.effects.dispose()
    this.radiance.restore(this.scene)
    this.radiance.clear()
    this.groundLight.clear()
    if (this.scene?.background instanceof T.Texture) this.scene.background.dispose()
    this.reflection?.dispose()
    this.coast?.terrain.dispose()
    for (const id of this.nodes.keys()) this.forget(id)
    this.nodes.clear()
  }
}
