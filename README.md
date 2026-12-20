<div align="center">

![Poyraz Engine — Open-Source 3D & WebXR Game Engine](docs/assets/hero-banner.jpg)

# Poyraz Engine

**Open-source 3D & WebXR (AR/VR) game engine, visual studio, and cross-platform arcade player built on Three.js and TypeScript.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/salii15/poyraz-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/salii15/poyraz-engine/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=three.js&logoColor=white)](https://threejs.org/)
[![WebXR](https://img.shields.io/badge/WebXR-AR%20%26%20VR-58efcb)](docs/xr-ar-vr.md)
[![i18n](https://img.shields.io/badge/i18n-EN%20%7C%20TR%20%7C%20ES%20%7C%20DE%20%7C%20FR%20%7C%20JA-a78bfa)](docs/internationalization.md)

**Read in other languages:** **English (Default)** · [Türkçe](docs/i18n/README.tr.md) · [Español](docs/i18n/README.es.md)

</div>

---

## Project Vision & Goals

Modern 3D and spatial (AR/VR) game development still suffers from heavy multi-gigabyte editor installs, platform lock-in, and fragmented deployment pipelines. **Poyraz Engine** was created with a clear open-source mission:

> **Design once in the browser. Ship everywhere — Web, iOS, Android, VR headsets, and AR devices — with a single portable package.**

Our core goals:
1. **Zero-Friction 3D & XR Creation**: Combine a code-first TypeScript engine (`@platform/engine`) with a full visual editor (**Poyraz Studio**) that runs directly in any WebGL 2 browser — complete with terrain sculpting, PBR materials, visual Blueprints, prefabs, and live AR/VR preview.
2. **Spatial-First WebXR Support**: Treat Virtual Reality (`immersive-vr`) and Augmented Reality (`immersive-ar`) as first-class targets alongside desktop and mobile, with out-of-the-box room-scale VR, tabletop AR passthrough, surface hit-testing, and comfort locomotion.
3. **Portable, Validated Game Packages (`.poygame`)**: Compile scenes, assets, physics, Blueprints, and XR configs into compact, Zod-validated `.poygame` bundles that **Poyraz Arcade** runs offline across Web, iOS, Android (via Capacitor), and XR browsers.
4. **Global Community Accessibility**: Ship in **English by default** with built-in multi-language localization (`en`, `tr`, `es`, `de`, `fr`, `ja`) and an extensible i18n API so indie studios, educators, and open-source contributors worldwide can build and collaborate effortlessly.

---

## Visual Showcase

| WebXR · Tabletop AR Passthrough & Immersive VR | Build Once · Web, iOS, Android & Spatial Headsets |
| :---: | :---: |
| ![WebXR AR & VR Showcase](docs/assets/webxr-showcase.jpg) | ![Cross-Platform Architecture](docs/assets/cross-platform-showcase.jpg) |

| Poyraz Studio · Visual Editor & Dockable Workspaces | Poyraz 07 · Carrier Flight & Dynamic Weather |
| :---: | :---: |
| ![Poyraz Studio](docs/deck-studio.jpg) | ![Carrier Flight Deck](docs/poyraz07-deck.jpg) |

| Open-World Terrain, Rivers & Erosion | Dynamic Weather, PBR Shaders & Vehicles |
| :---: | :---: |
| ![River Valley](docs/river-valley.png) | ![Rainy Mountain Drive](docs/rainy-drive.png) |

| Visual Blueprint Graph & Prefab Classes | Cinematic Coast · HDRI, SSAO, SSR & CSM |
| :---: | :---: |
| ![Blueprint Flow](docs/blueprint.png) | ![Cinematic Coast](docs/cinematic-coast.png) |

---

## Key Features

- **Core Game Engine (`@platform/engine`)**
  - Fixed-timestep simulation loop (`FixedClock`, 60 Hz deterministic updates with spiral-of-death clamping)
  - Unified keyboard, pointer, touch, and XR controller input system
  - Automatic GPU resource lifecycle management (`releaseTree`) and adaptive pixel-budget scaling
- **Native WebXR — AR & VR (`@platform/engine/xr`, `@platform/runtime/xr`)**
  - `immersive-vr` (room-scale `local-floor`, `bounded-floor`, seated `local`) & `immersive-ar` sessions
  - **AR Camera Passthrough** (automatic transparent clear alpha & background save/restore)
  - **AR Surface Hit-Testing** with placement reticle for anchoring tabletop or room-scale scenes
  - **VR Locomotion & Comfort**: smooth headset-relative movement, controller teleport rays, 30° comfort snap-turning, hand-tracking opt-in, and world scaling (`0.05x` tabletop AR to `2.0x`)
  - **Desktop XR Simulator** in Poyraz Studio for previewing VR stereo framing & AR grids without a headset
- **Internationalization (`@platform/engine/i18n`)**
  - **English (`en`) default**, with built-in **Turkish (`tr`)**, **Spanish (`es`)**, **German (`de`)**, **French (`fr`)**, and **Japanese (`ja`)**
  - Live language switcher in Studio and Arcade, `localStorage` persistence, `?lang=es` URL override, and `registerMessages()` for user games & plugins
- **High-Fidelity Runtime (`@platform/runtime`)**
  - Chunked open-world heightmap terrain (up to 4,096 tiles), hydraulic/thermal erosion, spline roads/rivers/lakes/tunnels, and GPU instanced foliage
  - PBR materials, custom GLSL shaders (wet asphalt, basalt, brushed steel, concrete), HDRI/RGBE panoramas, CSM shadows, SSAO, SSR, volumetric fog, and baked lightmaps
  - `cannon-es` rigid-body physics, skeletal animation (`.glb` / `.fbx` / `.obj`), and multi-domain vehicles (4×4 truck, aircraft, boat, ship, aircraft carrier)
  - Node-based visual **Blueprints**, reusable **Prefab Classes**, and drag-and-drop **Game UI Designer**
- **Cross-Platform Delivery**
  - Web (Vite + PWA), iOS & Android (Capacitor), and WebXR headsets (Meta Quest, Apple Vision Pro, Android XR)

---

## Quick Start

### Prerequisites

- **Node.js** `>= 24`
- **pnpm** `10.4.1`

### Install & Run

```bash
git clone https://github.com/salii15/poyraz-engine.git
cd poyraz-engine
pnpm install --frozen-lockfile
pnpm dev
```

Open your browser at `http://localhost:5173`:

| URL | Mode |
| --- | --- |
| `http://localhost:5173/` | **Poyraz Studio** (Visual 3D & XR Editor) |
| `http://localhost:5173/?player` | **Poyraz Arcade** (Game Launcher & `.poygame` Player) |
| `http://localhost:5173/?xr` | **Spatial XR Lab** (Ready-to-run VR & AR Showcase) |
| `http://localhost:5173/?carrier` | **Poyraz 07** (Aircraft Carrier Flight Demo) |
| `http://localhost:5173/?land` | **Pine Pass** (Open-World Terrain Demo) |
| `http://localhost:5173/?cinema` | **Cinematic Coast** (HDRI, SSAO, SSR, CSM Showcase) |
| `http://localhost:5173/?lang=tr` | Launch in Turkish (`en`, `tr`, `es`, `de`, `fr`, `ja`) |

### Verification Commands

```bash
pnpm check     # Strict TypeScript type-checking across all workspaces
pnpm test      # Run Node.js unit test suite (engine, runtime, physics, XR, i18n)
pnpm build     # Production type-check + Vite client bundle
```

---

## Usage Examples

### 1. Creating a Minimal Game Module with `@platform/engine`

```ts
import * as THREE from 'three'
import { Engine, type Actions, type GameContext, type GameModule } from '@platform/engine'

class SpinningCubeGame implements GameModule {
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
  readonly bindings = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'jump' }
  private cube!: THREE.Mesh

  async load({ scene }: GameContext) {
    this.camera.position.set(0, 2, 5)
    scene.add(new THREE.HemisphereLight('#ffffff', '#334155', 1.4))
    this.cube = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#58efcb', roughness: 0.35 }),
    )
    scene.add(this.cube)
  }

  start() {}
  resize(aspect: number) {
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
  }
  update(dt: number, input: Actions) {
    this.cube.rotation.y += dt * (input.held.has('right') ? 2.5 : 0.8)
  }
  render() {}
  dispose() {}
}

const canvas = document.querySelector('canvas')!
const engine = new Engine(canvas, new SpinningCubeGame(), {
  stats: (s) => console.log(`${s.fps} FPS · ${s.triangles} tris`),
  error: console.error,
})
await engine.start()
```

### 2. Enabling WebXR (Immersive VR & Tabletop AR Passthrough)

```ts
// Detect browser/headset capabilities
const caps = await engine.xr.detectCapabilities()
console.log({ vrSupported: caps.vr, arSupported: caps.ar })

// Configure tabletop AR with camera passthrough and surface hit-testing
engine.xr.configure({
  enabled: true,
  worldScale: 0.25,       // 1:4 miniature tabletop scale
  arPassthrough: true,    // Transparent background showing real-world camera
  arHitTest: true,        // Tap surface reticle to anchor scene
  handTracking: true,
  locomotion: 'both',
  comfortTurn: true,
})

// Trigger from a user gesture (button click)
vrButton.onclick = () => engine.xr.enterVR()
arButton.onclick = () => engine.xr.enterAR()
exitButton.onclick = () => engine.xr.exit()
```

### 3. Multi-Language Support (`i18n`) in Your Game

```ts
import { registerMessages, setLocale, t } from '@platform/engine/i18n'

// Register custom translations for your game or plugin
registerMessages({
  en: { 'hud.welcome': 'Welcome to {world}!' },
  tr: { 'hud.welcome': '{world} dünyasına hoş geldin!' },
  es: { 'hud.welcome': '¡Bienvenido a {world}!' },
})

// English is active by default
console.log(t('hud.welcome', { world: 'Crystal Valley' }))
// -> "Welcome to Crystal Valley!"

// Switch dynamically at runtime
setLocale('es')
console.log(t('hud.welcome', { world: 'Crystal Valley' }))
// -> "¡Bienvenido a Crystal Valley!"
```

### 4. Building & Loading Portable `.poygame` Packages

```ts
import { buildGame, openGame } from '@platform/runtime/format'
import { spatialLab } from '@platform/runtime/presets'

// Create an XR-ready scene preset and compile it to a binary .poygame package
const level = spatialLab()
const bytes = await buildGame(level)

// Load and validate anywhere (Web, iOS, Android, or XR)
const restored = await openGame(new Blob([bytes]))
console.log(restored.name, restored.xr)
```

For more recipes (terrain heightmaps, vehicles, Blueprint graphs, custom shaders), see [docs/examples.md](docs/examples.md).

---

## Architecture

```text
poyraz-engine/
├── packages/
│   ├── engine/          # @platform/engine — FixedClock, Input, Resources, i18n, WebXR Manager
│   └── runtime/         # @platform/runtime — Zod formats, World, PBR/LOD, Terrain, Physics, Vehicles, XR Schema
├── apps/
│   └── client/          # @platform/client — Poyraz Studio (React + Vite) & Poyraz Arcade (Web/iOS/Android)
├── games/
│   └── island/          # Standalone modular sample game built directly on @platform/engine
├── examples/            # Sample .poyproj studio projects & .poygame runtime packages
├── docs/                # English & localized documentation, guides, and screenshots
└── tests/               # Node unit tests (*.test.ts) & Playwright E2E specs (*.spec.ts)
```

---

## Documentation

| Guide | Description |
| --- | --- |
| [WebXR (AR & VR) Guide](docs/xr-ar-vr.md) | Room-scale VR, tabletop AR passthrough, hit-testing, locomotion, and desktop XR preview |
| [Internationalization (i18n) Guide](docs/internationalization.md) | Default English setup, switching languages, adding new locales, and game localization API |
| [Accessibility Guide (WCAG 2.1 AA)](docs/accessibility.md) | Keyboard navigation, focus rings, ARIA live regions, reduced motion, and XR comfort |
| [Usage Examples & Recipes](docs/examples.md) | Runnable TypeScript patterns for games, XR, terrain, vehicles, and `.poygame` packaging |
| [Project Roadmap](ROADMAP.md) | Detailed technical & community milestones from v0.2 to v1.0 |
| [Contributing Guide](CONTRIBUTING.md) | Local dev setup, PR workflow, coding standards, and good first issues |
| [Changelog](CHANGELOG.md) | Version history and release notes |

<details>
<summary><strong>Deep-Dive Technical Guides (Original Turkish Engineering Archives)</strong></summary>

- [Engine Core & Development Setup](docs/development.md)
- [Studio Guide & Shortcuts](docs/studio-guide.md) · [Workspace Layouts](docs/workspace-layouts.md) · [Content Browser](docs/content-browser.md)
- [Prefabs & Blueprint Classes](docs/prefabs.md) · [Visual Mechanics](docs/mechanics.md) · [UI & Terrain Erosion](docs/ui-and-erosion.md)
- [PBR Rendering, LOD & Lightmaps](docs/render.md) · [HDRI, SSAO, SSR, CSM & Mobile Profiles](docs/graphics.md)
- [Open-World Terrain](docs/terrain.md) · [Heightmaps, Splines & Caves](docs/world-design.md)
- [Dynamic Weather & Vehicles](docs/weather-and-vehicles.md) · [Lighthouse Strait](docs/lighthouse-strait.md) · [Poyraz 07 Aircraft Carrier](docs/poyraz-07.md)

</details>

---

## Roadmap Highlights

| Phase | Target | Focus |
| --- | --- | --- |
| **v0.1** | Done | Core Three.js engine, Poyraz Studio, PBR/CSM/SSAO, chunked terrain, physics, vehicles, Blueprints, mobile Capacitor |
| **v0.2** | Current | **WebXR (AR & VR)** core + Studio/Arcade integration, **i18n** (EN default + TR/ES/DE/FR/JA), open-source community foundation & CI |
| **v0.3** | Q1 2027 | WebXR hand-joint mesh interaction, spatial 3D HRTF audio, VR grab/physics interaction, npm publishing (`@poyraz/engine`) |
| **v0.4** | Q2 2027 | **WebGPU** renderer backend option, real-time multiplayer (WebRTC / WebSockets), cloud save sync |
| **v1.0** | H2 2027 | Official plugin SDK & community template registry, asset marketplace tooling, stable engine API |

See the full milestone breakdown in [ROADMAP.md](ROADMAP.md).

---

## Community & Contributing

Poyraz Engine is built for and with the open-source community. Every contribution matters:

- **Add a language** — Help translate Studio & Arcade into new languages ([i18n guide](docs/internationalization.md)).
- **Build XR & 3D features** — Contribute WebXR hand interactions, shaders, physics presets, or terrain brushes.
- **Share templates & games** — Submit open-source `.poyproj` / `.poygame` demos to `examples/`.
- **Report bugs & propose ideas** — Open a structured issue via our [GitHub Issue Templates](.github/ISSUE_TEMPLATE).

Please read [CONTRIBUTING.md](CONTRIBUTING.md), our [Code of Conduct](CODE_OF_CONDUCT.md), and our [Security Policy](SECURITY.md).

---

## License

Poyraz Engine is open-source software licensed under the [MIT License](LICENSE).
