# Usage Examples & Recipes

[Open a sample in Studio](first-game.md) · [Browse every project and game](../examples/README.md) · [Share a game](share-a-game.md)

The imports below resolve inside the client workspace. The engine and runtime use local workspace packages. To try a snippet, use a browser entry point in `apps/client/src` with a canvas on the page. The examples are independent.

---

## 1. Standalone Engine Loop (`@platform/engine`)

Use `@platform/engine` directly if you want full control over Three.js rendering with Poyraz's fixed timestep clock, input mapper, GPU cleanup, and WebXR support:

```ts
import * as THREE from 'three'
import { Engine, type Actions, type GameContext, type GameModule } from '@platform/engine'

export class OrbitalShowcase implements GameModule {
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200)
  readonly bindings = { KeyA: 'left', KeyD: 'right', Space: 'boost' }
  private knot!: THREE.Mesh
  private angle = 0

  async load({ scene }: GameContext) {
    this.camera.position.set(0, 1.8, 4.5)
    scene.add(new THREE.AmbientLight('#dbeafe', 0.8))
    const sun = new THREE.DirectionalLight('#fff7ed', 2.2)
    sun.position.set(4, 8, 5)
    scene.add(sun)

    this.knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.8, 0.25, 128, 32),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.6, roughness: 0.2 }),
    )
    this.knot.position.y = 1.4
    scene.add(this.knot)
  }

  start() {}

  resize(aspect: number) {
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
  }

  update(dt: number, input: Actions) {
    const speed = input.held('boost') ? 2.4 : 0.7
    this.angle += dt * speed
    this.knot.rotation.set(this.angle * 0.6, this.angle, 0)
  }

  render() {}
  dispose() {}
}

const canvas = document.querySelector<HTMLCanvasElement>('canvas')!
const engine = new Engine(canvas, new OrbitalShowcase(), { stats: () => {}, error: console.error })
await engine.start()
// Call engine.dispose() when leaving the game.
```

---

## 2. Launching a Scene with WebXR (VR & AR)

Combine `@platform/runtime` presets with `@platform/engine` to run a complete scene with physics, lighting, and AR/VR support:

```ts
import { Engine } from '@platform/engine'
import { spatialLab } from '@platform/runtime/presets'
import { World } from '@platform/runtime/world'

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!
const level = spatialLab()
const world = new World(level, false)

const engine = new Engine(canvas, world, {
  stats: (s) => console.debug(`FPS: ${s.fps} | Draws: ${s.calls}`),
  error: (err) => console.error(err),
})

await engine.start()

// Wire VR and AR launch buttons
const caps = await engine.xr.detectCapabilities()
if (caps.vr) document.querySelector('#vr-btn')?.addEventListener('click', () => engine.xr.enterVR())
if (caps.ar) document.querySelector('#ar-btn')?.addEventListener('click', () => engine.xr.enterAR())
```

---

## 3. Customizing an Open-World Terrain & Vehicle Level

```ts
import { buildGame } from '@platform/runtime/format'
import { training } from '@platform/runtime/presets'
import { vrRoomScaleXR } from '@platform/runtime/xr'

// Generate a mountain truck training scene and enable VR driving
const mountainDrive = training('truck')
mountainDrive.name = 'Alpine VR Rally'
mountainDrive.xr = {
  ...vrRoomScaleXR,
  enabled: true,
  locomotion: 'smooth',
  comfortTurn: true,
}

// Export as a portable .poygame binary package
const packageBytes = await buildGame(mountainDrive)
console.log('Compiled package size:', packageBytes.byteLength, 'bytes')
```

---

## 4. Bundled Sample Projects (`examples/`)

The `examples/` directory ships with ready-to-open `.poyproj` (Studio source) and `.poygame` (Arcade runtime) scenes:

| Example | Highlights |
| --- | --- |
| `Poyraz-07` | Aircraft carrier deck, catapult launch, arresting cable recovery, cockpit HUD |
| `Lighthouse-Strait` | Open-ocean ship navigation, wave spectrum, dynamic storm & spatial soundscape |
| `Cinematic-Coast` | HDRI sky, SSAO, SSR reflections, cascaded shadows (CSM), volumetric mist |
| `North-Ridge` | Visual UI designer, Blueprint interactions, hydraulic & thermal terrain erosion |
| `Pine-Pass` | Chunked open-world terrain, PBR texture splatting, automatic foliage scatter |
| `Mountain-Drive` / `Flight-School` / `Open-Sea` | 4×4 truck, aircraft flight aerodynamics, and multi-point buoyancy boat physics |
| **Spatial XR Lab** (built-in route `/?xr`) | Pre-configured VR room-scale & AR tabletop passthrough showcase |
