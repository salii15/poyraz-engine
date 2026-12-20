# Contributing to Poyraz Engine

Thank you for your interest in contributing to **Poyraz Engine**! We welcome contributions of all sizes — from bug reports, documentation improvements, and new language translations to WebXR features, shaders, physics improvements, and scene templates.

## Pick a first task

| If you have… | Try this | Useful result |
|---|---|---|
| A phone or tablet | [Repeat the two-point game test](docs/platforms.md) | [Device report](https://github.com/salii15/poyraz-engine/issues/new?template=device_report.yml) with versions, input and results |
| A second language | [Find a missing translation](docs/internationalization.md) | One translated workflow, including a check of its keyboard labels |
| A small playable scene | [Share a game](docs/share-a-game.md) | An editable project, its exported game, credits and a win condition |
| A game idea | [Read the creator proposal](docs/creator-platform.md) | A prompt, expected edits and a way to verify them by hand |

Read the [open roadmap](ROADMAP.md) and check [existing issues](https://github.com/salii15/poyraz-engine/issues) before starting a larger feature. A useful report can describe either a successful test or a failure.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Ways to Contribute](#ways-to-contribute)
- [Pull Request Process](#pull-request-process)
- [Coding Standards](#coding-standards)

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md) in all project interactions.

## Development Setup

### Prerequisites

- **Node.js** `>= 24`
- **pnpm** `10.4.1` (`corepack enable` recommended)
- Modern browser with **WebGL 2** (and **WebXR** or a WebXR emulator extension for AR/VR work)

### Local Setup

```bash
# 1. Fork and clone the repository
git clone https://github.com/<your-username>/poyraz-engine.git
cd poyraz-engine

# 2. Install dependencies
pnpm install --frozen-lockfile

# 3. Start the development server (Studio at /, Arcade at /?player)
pnpm dev

# 4. In another terminal, from the repository root
pnpm check
pnpm test
pnpm build
```

For the [first-game walkthrough](docs/first-game.md), build first and run the focused Playwright check. It uses a second browser context with emulated touch controls.

```sh
pnpm exec playwright install chromium --only-shell
pnpm test:e2e tests/first-game.spec.ts
```

The Node suite runs [example pairing and export checks](tests/examples.test.ts) automatically. For a documentation-only edit, verify the links, image descriptions and steps you changed. When documenting device behavior, distinguish a physical device from browser emulation.

## Project Structure

```text
poyraz-engine/
├── packages/
│   ├── engine/       # Core WebGL2 game loop, fixed clock, input, resources, i18n, WebXR
│   └── runtime/      # Scene schema, PBR/LOD renderer, terrain, climate, physics, vehicles, blueprints, XR config
├── apps/
│   └── client/       # Poyraz Studio visual editor & Poyraz Arcade cross-platform player (Web/iOS/Android)
├── games/            # Standalone modular games built on @platform/engine
├── examples/         # Ready-to-open .poyproj studio projects & .poygame packages
├── docs/             # Guides, architecture docs, and localized READMEs
└── tests/            # Node unit tests (*.test.ts) & Playwright E2E specs (*.spec.ts)
```

## Ways to Contribute

### 1. Adding or Improving Translations (Great First Contribution!)
Poyraz Engine defaults to **English (`en`)** and includes built-in translations for **Turkish (`tr`)**, **Spanish (`es`)**, **German (`de`)**, **French (`fr`)**, and **Japanese (`ja`)**.
- Engine & core translations live in `packages/engine/src/i18n.ts`.
- Studio & Arcade UI translations live in `apps/client/src/i18n.tsx`.
- Add a new locale or refine existing strings, then run `pnpm check && pnpm test`.

### 2. WebXR (AR / VR) Features
- Core WebXR session management, locomotion, and AR hit-testing live in `packages/engine/src/xr.ts`.
- Scene-level XR schema and presets live in `packages/runtime/src/xr.ts`.
- Studio XR inspector and Arcade XR launch controls live in `apps/client/src/xrPanel.tsx`.

### 3. Scene Templates, Shaders & Plugins
- Share new starter scenes, Blueprint behaviors, custom PBR shaders, or vehicle presets.
- Ensure all new `.poyproj` / `.poygame` schemas remain backwards-compatible and validated via Zod in `packages/runtime/src/format.ts`.

### 4. Bug Reports & Feature Ideas
- Open a [bug report](https://github.com/salii15/poyraz-engine/issues/new?template=bug_report.yml) or [feature request](https://github.com/salii15/poyraz-engine/issues/new?template=feature_request.yml). Use [private reporting](SECURITY.md) for vulnerabilities.

## Pull Request Process

1. Create a feature branch from `main`: `git checkout -b feat/your-feature-name`
2. Keep commits focused and descriptive (Conventional Commits style: `feat:`, `fix:`, `docs:`, `i18n:`, `xr:`, `test:`).
3. Add or update unit tests in `tests/*.test.ts` for any engine or runtime behavior changes.
4. Ensure all checks pass locally before opening a PR:
   ```bash
   pnpm check && pnpm test && pnpm build
   ```
5. Fill out the PR template clearly, including screenshots or recordings for UI/3D/XR changes.

## Coding Standards

- **Strict TypeScript**: No `any` leaks; validate external/file inputs with Zod schemas.
- **Deterministic Simulation**: Keep gameplay simulation inside fixed timestep updates (`1/60s`) independent of render frame rate.
- **GPU Resource Hygiene**: Always dispose geometries, materials, textures, and XR sessions on teardown (`releaseTree`).
- **Formatting**: Format code with Prettier on the files you changed.
