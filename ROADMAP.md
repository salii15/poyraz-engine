# Poyraz Engine Roadmap

This roadmap outlines the technical and community trajectory of **Poyraz Engine** from its open-source launch (`v0.2`) to a stable `v1.0` cross-platform 3D & Spatial XR ecosystem.

---

## Completed Milestones

### v0.1 — Core 3D Engine, Studio & Cross-Platform Runtime
- [x] Deterministic 60 Hz fixed-timestep WebGL 2 engine (`@platform/engine`)
- [x] PBR rendering pipeline: HDRI/RGBE environments, CSM shadows, SSAO, SSR, volumetric fog, lightmap baking, LOD & shadow proxies
- [x] Chunked open-world terrain (4,096 tiles), heightmap import, hydraulic/thermal erosion, spline roads/rivers/lakes/tunnels
- [x] `cannon-es` physics, skeletal animation (`.glb`, `.fbx`, `.obj`), multi-domain vehicles (truck, aircraft, boat, ship, aircraft carrier)
- [x] Visual Blueprint event graphs, reusable Prefab classes, drag-and-drop UI designer, dockable Studio workspaces
- [x] Portable `.poyproj` / `.poygame` file format with Zod validation and Capacitor iOS/Android builds

### v0.2 — Open-Source Launch, WebXR (AR/VR) & Multi-Language i18n
- [x] Core `XRManager` in `@platform/engine/xr` supporting `immersive-vr` and `immersive-ar`
- [x] AR camera passthrough transparency, WebXR surface hit-test reticle & world anchoring
- [x] VR smooth locomotion, controller teleport raycast, 30° comfort snap turn, and world scale presets (`1:1 Room` & `Tabletop AR`)
- [x] Poyraz Studio AR/VR inspector, desktop XR stereo/AR grid simulator, and **Spatial XR Lab** template
- [x] Zero-dependency `i18n` framework with **English (`en`)** default + **Turkish (`tr`)**, **Spanish (`es`)**, **German (`de`)**, **French (`fr`)**, and **Japanese (`ja`)**
- [x] MIT License, GitHub Actions CI, contributor templates, security policy, and multilingual documentation

---

## Upcoming Milestones

### v0.3 — Interactive Spatial XR & Developer SDK (Q1 2027)
- [ ] **XR Hand & Physics Grabbing**: Pinch-to-grab and throw rigid bodies in VR/AR using WebXR Hand Input API
- [ ] **Spatial 3D Audio (HRTF)**: PannerNode-based 3D positional audio tied to XR headset orientation
- [ ] **VR Blueprint Nodes**: Dedicated visual Blueprint triggers for XR controller trigger, squeeze, teleport, and AR surface placement
- [ ] **Standalone npm Packages**: Publish `@poyraz/engine` and `@poyraz/runtime` to npm with generated `.d.ts` declarations
- [ ] **Community Localization Drive**: Expand verified translations to 10+ languages (Portuguese, Korean, Chinese, Italian, Arabic with RTL support)

### v0.4 — WebGPU, Multiplayer & Cloud Sync (Q2 2027)
- [ ] **WebGPU Renderer Backend**: Opt-in Three.js WebGPU backend with automatic WebGL 2 fallback
- [ ] **Real-Time Multiplayer Module**: Room state synchronization over WebRTC DataChannels / WebSockets with client-side prediction
- [ ] **Cross-Device Cloud Save Sync**: Optional open-source self-hostable sync server (Fastify + PostgreSQL) with conflict resolution
- [ ] **XR Multi-User Co-Presence**: Shared avatars and synchronized AR anchors for collaborative spatial scenes

### v0.5 — Extensibility & Community Ecosystem (Q3 2027)
- [ ] **Plugin API**: Officially supported hooks for custom Studio panels, Blueprint nodes, shaders, and terrain generators
- [ ] **CLI Scaffolding (`create-poyraz-game`)**: One-command project initialization for TypeScript + XR games
- [ ] **Community Template Gallery**: Curated open-source starter games and XR experiences contributed by the community
- [ ] **Automated Visual Regression & XR CI Matrix**: Expanded Playwright WebGL/WebXR emulator tests in CI

### v1.0 — Production Stability (H2 2027)
- [ ] SemVer-stable public API for `@poyraz/engine`, `@poyraz/runtime`, and `.poygame` schema v2
- [ ] Full developer documentation portal with interactive live playgrounds
- [ ] Performance benchmarks targeting locked 72–90 FPS on standalone XR headsets and 60 FPS on mid-tier mobile devices

---

## How to Influence the Roadmap

Have a feature you need for your 3D or XR project?
- Open a [Feature Request](.github/ISSUE_TEMPLATE/feature_request.yml) describing your use case.
- Pick up an open item and check [CONTRIBUTING.md](CONTRIBUTING.md) to get started!
