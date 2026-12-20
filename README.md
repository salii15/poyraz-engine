<div align="center">

![Poyraz Engine — illustrated lighthouse and wireframe coastline](docs/assets/poyraz-engine.jpg)

**An open-source 3D game engine, visual editor and player for the browser.**

[![CI](https://github.com/salii15/poyraz-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/salii15/poyraz-engine/actions/workflows/ci.yml)
[![Security](https://github.com/salii15/poyraz-engine/actions/workflows/security.yml/badge.svg)](https://github.com/salii15/poyraz-engine/actions/workflows/security.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-187c66)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Three.js](https://img.shields.io/badge/Three.js-r187-222222?logo=three.js)](https://threejs.org/)

[Make your first game](docs/first-game.md) · [Explore 15 examples](examples/README.md) · [Roadmap](#where-poyraz-is-going) · [Contribute](CONTRIBUTING.md)

**English** · [Türkçe](docs/i18n/README.tr.md) · [Español](docs/i18n/README.es.md)

</div>

Build a forest trail, change the rules and send a friend a game they can open in **Poyraz Arcade**. Keep the editable **Poyraz Studio** project so you can make the next version together. You can do all of this locally without an account or an AI service.

| Edit in Studio | Play in Arcade |
|:---:|:---:|
| [![Crystal Valley in Studio with its scene tree, 3D viewport and object library](docs/assets/crystal-studio.jpg)](docs/first-game.md) | [![The same island in Arcade with a virtual joystick and jump control](docs/assets/island-touch.jpg)](examples/Crystal-Valley.poygame) |
| [Crystal Valley project](examples/Crystal-Valley.poyproj) | [Crystal Valley game](examples/Crystal-Valley.poygame) |
| [![Carrier deck in Studio with camera and weather settings](docs/assets/ship-studio.jpg)](docs/poyraz-07.md) | [![Poyraz 07 at takeoff with touch controls](docs/assets/flight-touch.jpg)](examples/Poyraz-07.poygame) |
| [Poyraz 07 project](examples/Poyraz-07.poyproj) | [Poyraz 07 game](examples/Poyraz-07.poygame) |

*These are browser captures. The right column uses touch emulation. The illustrated cover is concept art.*

## Where Poyraz is going

![Poyraz Engine roadmap. Today, build a game in the browser. Next, play across devices. Optional AI assistance is planned. The goal is to share and remix games with the community.](docs/assets/roadmap-en.jpg)

**Today** you can edit a game in Studio, export it and share the file with another Arcade player. **Next** we want to verify that the same game works on computers, phones, tablets and compatible XR headsets.

**Our goal** is one platform where you can describe a game to an optional AI assistant, edit the result, playtest it and publish a versioned link in a community library. Other players could open the game on their own devices and remix it with credit when the license permits. AI authoring, hosted publishing and cross-device sync are **planned**.

[Full roadmap and milestones](ROADMAP.md) · [Device testing](docs/platforms.md) · [AI and community proposal](docs/creator-platform.md)

## Quick start

Use **Node.js 24+**, **pnpm 10.4.1** and a **WebGL 2** browser. Run from the repository root.

```sh
git clone https://github.com/salii15/poyraz-engine.git
cd poyraz-engine
pnpm install --frozen-lockfile
pnpm dev
```

Open [Studio](http://localhost:5173/?lang=en) or [Arcade](http://localhost:5173/?player&lang=en) at the address Vite prints. To try a game immediately, open [Pine Pass](http://localhost:5173/?land), [Cinematic Coast](http://localhost:5173/?cinema), [Carrier Flight](http://localhost:5173/?carrier) or the [Spatial XR Lab](http://localhost:5173/?xr).

**First edit** · Open `examples/Crystal-Valley.poyproj` in Studio, confirm **Open Project**, then choose **World & XR → Game Settings → Target score**. Change 5 to 2 and press Enter. Use **Save** to keep your source and **Export → Download Package** to make a `.poygame`. Open it in Arcade and look for **0 / 2**. [Follow the illustrated walkthrough](docs/first-game.md).

## What works today

| Area | In the repository | Where to start |
|---|---|---|
| Visual editing | Dockable panels, scene tree, prefabs, Blueprint logic, UI design and terrain tools | [Studio](apps/client/src/editor.tsx) · [Blueprints](docs/mechanics.md) |
| Simulation | Fixed 60 Hz updates, keyboard and pointer input, physics, vehicles, [six-degree-of-freedom flight](packages/runtime/src/flight6dof.ts) and animation | [Engine](packages/engine/src/index.ts) · [World](packages/runtime/src/world.ts) |
| Rendering | Three.js, PBR materials, terrain chunks, weather, lightmaps and graphics profiles | [Rendering](docs/render.md) · [Graphics](docs/graphics.md) |
| Portable games | Validated project and game files, local Arcade library and touch controls | [File format](packages/runtime/src/format.ts) · [Player](apps/client/src/player.tsx) |
| Mobile & XR | Capacitor projects for Android and iOS, WebXR capability detection, AR placement and VR controls | [Platform testing](docs/platforms.md) · [WebXR](docs/xr-ar-vr.md) |
| Languages | English default, Turkish, Spanish, German, French and Japanese. Some panels and examples still mix languages. | [Translations](docs/internationalization.md) |

| [Cinematic Coast](examples/Cinematic-Coast.poyproj) · lighting and reflections | [Lighthouse Strait](examples/Lighthouse-Strait.poyproj) · navigation and waves |
|:---:|:---:|
| ![A vehicle on a sunlit coastal road at golden hour](docs/assets/coast-play.jpg) | ![Ship controls and gauges in a narrow channel](docs/assets/lighthouse.jpg) |

## Build the same game in TypeScript

In the client workspace, the runtime can turn a level into a package without opening Studio. This example uses the built-in forest preset, changes the score and checks the exported game with the same loader Arcade uses.

```ts
import { buildGame, openGame } from '@platform/runtime/format'
import { preset } from '@platform/runtime/presets'

const level = preset('forest')
level.goal = 2
const bytes = await buildGame(level)
const game = await openGame(new Blob([bytes]))
console.log(game.name, game.goal) // Crystal Valley 2
```

The [engine](packages/engine) owns the clock, rendering loop, input and XR sessions. The [runtime](packages/runtime) defines levels and game behavior. [Studio and Arcade](apps/client) share both packages. These imports resolve within the pnpm workspace. See [TypeScript recipes](docs/examples.md) for a custom game loop and XR controls.

## Documentation

- **Start creating** · [First game](docs/first-game.md) · [All sample files](examples/README.md) · [Contribute a game](docs/share-a-game.md)
- **Write code** · [TypeScript recipes](docs/examples.md) · [Sample game module](games/island) · [Engine interfaces](packages/engine/src/index.ts)
- **Test a device** · [Platform matrix](docs/platforms.md) · [Accessibility](docs/accessibility.md) · [AR and VR](docs/xr-ar-vr.md)
- **Follow development** · [Roadmap](ROADMAP.md) · [AI and community design](docs/creator-platform.md) · [Changelog](CHANGELOG.md)

<details>
<summary>Engineering guides in Turkish · Türkçe teknik belgeler</summary>

- [Kurulum ve geliştirme](docs/development.md) · [Studio kısayolları](docs/studio-guide.md) · [Çalışma alanları](docs/workspace-layouts.md) · [İçerik tarayıcısı](docs/content-browser.md)
- [Prefab sınıfları](docs/prefabs.md) · [Oyun mekanikleri](docs/mechanics.md) · [Arayüz ve erozyon](docs/ui-and-erosion.md) · [Karakterler](docs/characters.md)
- [PBR, LOD ve ışık haritaları](docs/render.md) · [Grafik profilleri](docs/graphics.md) · [Arazi](docs/terrain.md) · [Dünya tasarımı](docs/world-design.md)
- [Hava ve araçlar](docs/weather-and-vehicles.md) · [Fener Boğazı](docs/lighthouse-strait.md) · [Poyraz 07](docs/poyraz-07.md)

</details>

## Contributing

A first contribution can be a [device report](https://github.com/salii15/poyraz-engine/issues/new?template=device_report.yml), a [translation](docs/internationalization.md), a small [playable example](docs/share-a-game.md) or a fix for a [reproducible bug](https://github.com/salii15/poyraz-engine/issues/new?template=bug_report.yml). [Propose a feature](https://github.com/salii15/poyraz-engine/issues/new?template=feature_request.yml) with one example of what a player or creator should be able to do.

```sh
pnpm test    # Unit tests and sample project/package checks
pnpm build   # TypeScript check and production web bundle
```

[Contribution guide](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Private security reports](SECURITY.md) · [MIT license](LICENSE)
