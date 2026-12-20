# Changelog

All notable changes to **Poyraz Engine** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- Documented the Studio-to-Arcade workflow, platform test plan, optional AI authoring proposal and community roadmap, with a Turkish overview and roadmap.
- Added a library of links to the 15 existing example pairs, with automated export comparisons and a Playwright walkthrough.
- Added GitHub forms for device results and requests for a private contact channel.

## [0.2.0] - 2026-12-21

### Added
- **WebXR (AR & VR) Engine & Runtime**:
  - Core `XRManager` in `@platform/engine` supporting `immersive-vr` and `immersive-ar` sessions, controller rays, teleport & smooth locomotion, snap turn, world scaling, AR passthrough transparency, and WebXR surface hit-testing.
  - Scene-level `xrSchema` in `@platform/runtime` (backwards-compatible `.poyproj` / `.poygame` support) plus a ready-to-run **Spatial XR Lab** template.
  - Poyraz Studio **AR / VR (XR)** inspector panel with desktop spatial preview simulator and Poyraz Arcade **Enter VR / Enter AR** launch controls.
- **Internationalization (`i18n`)**:
  - Built-in zero-dependency localization framework in `@platform/engine` with **English (`en`)** as the default language.
  - Translation catalogs for **English (`en`)**, **Turkish (`tr`)**, **Spanish (`es`)**, **German (`de`)**, **French (`fr`)**, and **Japanese (`ja`)**.
  - Live language switcher in both Poyraz Studio and Poyraz Arcade, persisted in `localStorage` with `?lang=` URL override support.
- **Open-Source Community Foundation**:
  - Added MIT `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `ROADMAP.md`, GitHub Issue/PR templates, and GitHub Actions CI workflow.
  - Comprehensive English `README.md` with vision, quickstart, code examples, architecture guide, and localized READMEs (`tr`, `es`).

## [0.1.0] - 2026-12-20

### Added
- Initial release of **Poyraz Engine**, **Poyraz Studio**, and **Poyraz Arcade**.
- Three.js WebGL 2 core loop (`FixedClock`, `Input`, `releaseTree`), PBR shading, CSM shadows, SSAO, SSR, volumetric fog, open-world chunked terrain, erosion, climate/weather, Cannon-es physics, vehicles (truck, plane, boat, ship, aircraft carrier), visual Blueprint graphs, prefabs, dockable Studio layouts, and `.poygame` packaging for Web, iOS, and Android.
