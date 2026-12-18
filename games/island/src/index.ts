import * as T from 'three'
import type { GameModule, GameContext, Actions } from '@platform/engine'
import { createWater } from './water'

export type Sky = 'day' | 'sunset' | 'night'
export const environments = {
  day: {
    sun: 0xfff1ce,
    light: 2.26,
    sky: 0xe1f4ff,
    ambient: 1.86,
    ground: 0xffdfc9,
    sea: [1, 1, 1],
    cloud: 0xffffff,
  },
  sunset: {
    sun: 0xffa34a,
    light: 2.38,
    sky: 0xffc8c5,
    ambient: 1.54,
    ground: 0xff8e76,
    sea: [1.14, 0.79, 0.74],
    cloud: 0xffe5cf,
  },
  night: {
    sun: 0x91bcff,
    light: 1.04,
    sky: 0x94aaff,
    ambient: 0.87,
    ground: 0x807dc4,
    sea: [0.18, 0.29, 0.48],
    cloud: 0x627fa9,
  },
} as const
const initial = () => ({ yaw: 0.51, tilt: 0.49, zoom: 1 })
const clamp = T.MathUtils.clamp

function boat() {
  const group = new T.Group()
  function part(geo: T.BufferGeometry, c: number, y: number) {
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }))
    mesh.position.y = y
    group.add(mesh)
    return mesh
  }
  part(new T.CylinderGeometry(0.77, 0.54, 0.28, 8), 0xd24425, 0.14).scale.z = 0.48
  part(new T.CylinderGeometry(0.79, 0.79, 0.068, 8), 0xfff3d8, 0.3).scale.z = 0.48
  part(new T.CylinderGeometry(0.022, 0.022, 1.63, 6), 0x634336, 1.08)
  function sail(points: number[], c: number) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.computeVertexNormals()
    part(geo, c, 0)
  }
  sail([-0.06, 0.48, 0, -0.74, 0.48, 0, -0.06, 1.7, 0], 0xfff8e9)
  sail([0.07, 0.48, 0, 0.07, 1.48, 0, 0.6, 0.48, 0], 0xffebcd)
  sail([0, 1.9, 0, 0.44, 1.79, 0, 0, 1.67, 0], 0xff4325)
  return group
}

export class Island implements GameModule {
  readonly camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 130)
  readonly bindings = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
    KeyA: 'left',
    KeyD: 'right',
    KeyW: 'up',
    KeyS: 'down',
    Equal: 'in',
    Minus: 'out',
  }
  private view = initial()
  private aspect = 1
  private elapsed = 0
  private glintTransform = new T.Object3D()
  private sun = new T.DirectionalLight()
  private sky = new T.HemisphereLight()
  private water = createWater()
  private ship = boat()
  private clouds = new T.Group()
  private cloudMat = new T.MeshLambertMaterial({ flatShading: true })
  private birds = new T.Group()
  private glints = new T.InstancedMesh(
    new T.BoxGeometry(1, 0.019, 1),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.69 }),
    185,
  )
  private beacon = new T.Group()
  private windows?: T.MeshStandardMaterial
  private bulb = new T.PointLight(0xff9e20, 0, 4)
  private beam = new T.Mesh(
    new T.ConeGeometry(1, 7, 24, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffdd82,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )

  async load(ctx: GameContext) {
    const { scene } = ctx
    this.sun.position.set(-6, 10, 5)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    Object.assign(this.sun.shadow.camera, {
      left: -9,
      right: 9,
      top: 9,
      bottom: -9,
      near: 0.5,
      far: 30,
    })
    this.sun.shadow.normalBias = 0.035
    this.sun.shadow.bias = -0.0003
    this.beacon.position.set(-1.08, 6.65, -0.49)
    this.beam.rotation.z = Math.PI / 2
    this.beam.position.x = 3.5
    this.bulb.position.x = 0.78
    this.beacon.add(this.bulb, this.beam)
    scene.add(
      this.sun,
      this.sky,
      this.water,
      this.glints,
      this.ship,
      this.clouds,
      this.birds,
      this.beacon,
    )
    const puff = new T.DodecahedronGeometry(1)
    for (let i = 0; i < 4; i++) {
      const cloud = new T.Group()
      for (const [x, y, s] of [
        [0, 0.3, 0.86],
        [-0.78, 0, 0.62],
        [0.79, 0.04, 0.57],
        [1.25, -0.12, 0.33],
        [-1.24, -0.14, 0.32],
      ] as const) {
        const m = new T.Mesh(puff, this.cloudMat)
        m.scale.set(s, s * 0.75, s)
        m.position.set(x, y, 0)
        cloud.add(m)
      }
      this.clouds.add(cloud)
    }
    const wing = new T.BufferGeometry()
    wing.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [0, 0, 0, 0.27, 0.13, 0.1, 0.6, 0.025, 0, 0, 0, 0, 0.21, 0.045, -0.09, 0.27, 0.13, 0.1],
        3,
      ),
    )
    const feather = new T.MeshBasicMaterial({ color: 0x294462, side: T.DoubleSide })
    for (let i = 0; i < 5; i++) {
      const bird = new T.Group()
      bird.add(new T.Mesh(wing, feather), new T.Mesh(wing, feather))
      bird.scale.setScalar(0.52 + i * 0.064)
      this.birds.add(bird)
    }
    this.setSky('day')
    const model = await ctx.loadModel(new URL('../assets/island.glb', import.meta.url).href)
    model.traverse((o) => {
      o.castShadow = o.receiveShadow = true
    })
    const windows = model.getObjectByName('Windows')
    if (windows instanceof T.Mesh) this.windows = windows.material
    scene.add(model)
  }

  start() {
    this.reset()
  }
  reset() {
    this.view = initial()
  }
  setSky(mode: Sky) {
    const e = environments[mode]
    this.sun.color.setHex(e.sun)
    this.sun.intensity = e.light
    this.sun.position.set(-6, mode === 'sunset' ? 4 : 10, 5)
    this.sky.color.setHex(e.sky)
    this.sky.groundColor.setHex(e.ground)
    this.sky.intensity = e.ambient
    this.water.material.uniforms.tint!.value.set(...e.sea)
    this.cloudMat.color.setHex(e.cloud)
    this.windows?.emissive.setHex(mode === 'day' ? 0 : mode === 'night' ? 0xffca58 : 0xfe9c24)
    this.beam.visible = mode !== 'day'
    this.glints.material.opacity = mode === 'night' ? 0.18 : 0.67
    this.bulb.intensity = mode === 'day' ? 0 : 9
  }
  resize(aspect: number) {
    this.aspect = aspect
  }
  update(dt: number, a: Actions) {
    this.elapsed += dt
    const axis = (pos: string, neg: string) => Number(a.held(pos)) - Number(a.held(neg))
    this.view.yaw += axis('right', 'left') * dt * 1.55 - a.dragX * 5.6
    this.view.tilt = clamp(this.view.tilt + a.dragY * 2 + dt * axis('up', 'down'), 0.2, 1.22)
    this.view.zoom = clamp(this.view.zoom * Math.exp(a.zoom + axis('in', 'out') * dt), 0.7, 2.2)
  }
  render(alpha: number) {
    const t = this.elapsed + alpha / 60
    const { yaw, tilt, zoom } = this.view
    const cam = this.camera
    const half = Math.max(this.aspect > 1.95 ? 8.48 : 7.58, 7.65 / this.aspect) / zoom
    cam.top = half
    cam.bottom = -half
    cam.left = -half * this.aspect
    cam.right = -cam.left
    cam.updateProjectionMatrix()
    const targetY = this.aspect < 0.85 ? 1.6 : 2.56
    cam.position.setFromSphericalCoords(32, Math.PI / 2 - tilt, yaw)
    cam.position.y += targetY
    cam.lookAt(0, targetY, 0)
    this.water.material.uniforms.time!.value = t
    this.beacon.rotation.y = t * 0.85
    this.ship.position.set(5.2 + Math.sin(t * 0.31) * 0.2, 0.06 + Math.sin(t * 2) * 0.065, 2.78)
    this.ship.rotation.set(
      0.05 * Math.sin(t),
      -0.14 + 0.14 * Math.sin(t * 0.33),
      0.044 * Math.cos(t * 2),
    )
    const object = this.glintTransform
    for (let i = 0; i < this.glints.count; i++) {
      const angle = i * 2.4
      const radius = 4.24 + (i % 47) * 0.112
      const v = 0.5 + 0.5 * Math.sin(i * 74 + t * 2)
      object.position.set(Math.sin(angle) * radius, 0.026, Math.cos(angle) * radius * 0.91)
      object.rotation.y = yaw
      object.scale
        .set(0.13 + v * 0.43, 1, 0.025 + v * 0.082)
        .multiplyScalar(v * (1.17 - radius * 0.072))
      object.updateMatrix()
      this.glints.setMatrixAt(i, object.matrix)
    }
    this.glints.instanceMatrix.needsUpdate = true
    this.birds.children.forEach((b, i) => {
      const a = t * (0.32 + i * 0.012) + i * 0.37 + 0.71
      b.position.set(
        Math.cos(a) * 5.4,
        5 + i * 0.36 + 0.23 * Math.sin(a * 3),
        Math.sin(a) * 2.8 - 3.3,
      )
      b.rotation.y = -a + Math.PI / 2
      b.children.forEach((wing, n) => {
        wing.rotation.z = 0.41 * Math.sin(4 * t + i * 6)
        wing.rotation.y = n * Math.PI
      })
    })
    this.clouds.rotation.y = yaw
    this.clouds.visible = this.aspect > 0.9
    this.clouds.children.forEach((cloud, i) => {
      const right = i % 2 === 1
      const wide = i < 2
      cloud.scale.setScalar(wide ? 1.23 : 0.72)
      cloud.position.set(
        (right ? 1 : -1) * (wide ? 10.5 : 7.6) + Math.sin(t * 0.15 + i) * 0.45,
        (right ? 4 : 3) + (wide ? 1.3 : -1),
        -4.5 - (i % 2),
      )
    })
  }

  audio(ctx: AudioContext) {
    // Loop filtered noise with a slow swell, created only after a user gesture.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.frequency.value = 610
    const gain = ctx.createGain()
    gain.gain.value = 0.13
    const swell = ctx.createOscillator()
    swell.frequency.value = 0.18
    const depth = ctx.createGain()
    depth.gain.value = 0.075
    swell.connect(depth).connect(gain.gain)
    src.connect(filter).connect(gain).connect(ctx.destination)
    swell.start()
    src.start()
  }

  dispose() {
    this.glints.dispose()
  }
}
