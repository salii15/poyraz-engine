# Poyraz Engine · Open roadmap

[Overview](README.md) · [Türkçe yol haritası](docs/i18n/ROADMAP.tr.md) · [Changelog](CHANGELOG.md) · [Suggest a change](https://github.com/salii15/poyraz-engine/issues/new?template=feature_request.yml)

![Poyraz roadmap from browser editing to cross-device play, optional AI-assisted creation and community publishing](docs/assets/roadmap-en.jpg)

**The goal** is to make a game on one device, hand it to someone on another, and let them build on it with permission. Studio and Arcade share a game format today. The longer-term plan brings optional AI creation, a community library and cross-device play into the same platform.

Imagine a teacher describing a two-point treasure hunt on a tablet. A student moves the objects in Studio, checks the game on a phone and publishes a playable link. Another class forks the level with the original credits attached. The [two-point game](docs/first-game.md) already works with a manual edit and a file transfer. Prompting, public links and online remixing are future work.

## Delivered in the repository

| Stage | Available today | Evidence |
|---|---|---|
| 0.1 · Engine | WebGL 2, fixed-step simulation, input, resource disposal, lighting, terrain, physics, vehicles and weather | [Engine](packages/engine/src) · [Runtime](packages/runtime/src) · [Tests](tests) |
| 0.1 · Authoring | Studio scene editing, visual Blueprint graphs, prefabs, UI, workspaces and game export | [Studio](apps/client/src/editor.tsx) · [Example pairs](examples/README.md) |
| 0.1 · Playback | Arcade imports packages into a local library. Android and iOS projects wrap the player with Capacitor. | [Library](apps/client/src/installed.ts) · [Mobile configuration](apps/client/capacitor.config.ts) |
| 0.2 · Spatial and language tools | WebXR sessions, AR hit testing, VR movement, Studio preview, XR Lab and six locale options with partial UI coverage | [XR tests](tests/xr.test.ts) · [Localization](docs/internationalization.md) |
| Open development | MIT license, contributor templates, type checks, unit tests, build, dependency audit and CodeQL | [Workflows](.github/workflows) · [Contributing](CONTRIBUTING.md) |

A checked item below has a reproducible path in this repository. Device support is tracked separately in the [platform matrix](docs/platforms.md). The dates below retain the project’s planning windows. They are estimates and can move as testing uncovers gaps.

### Recent additions on main

- [x] [Six-degree-of-freedom flight model](packages/runtime/src/flight6dof.ts) with atmospheric modeling, cockpit telemetry and [flight tests](tests/flight6dof.test.ts).
- [x] English defaults for additional Studio panels, runtime presets and flight controls. Some saved example content retains its original Turkish names.

## Next · Prove the same game travels

- [x] Check that every example has a source and a playable package. [Rebuild and compare the decoded levels](tests/examples.test.ts) in `pnpm test`.
- [x] [Edit, export and reopen a game](tests/first-game.spec.ts) in a separate touch-emulated browser context.
- [ ] Repeat on a physical iPhone or iPad, an Android device and a desktop browser. Record OS, browser, input, orientation changes and relaunch behavior.
- [ ] Verify the native wrappers separately, including file import and offline restart. Publish device results and known limitations.
- [ ] Translate the remaining mixed-language labels in project import, export and the inspector. Check keyboard navigation and touch targets.

**Exit test.** A contributor can export Crystal Valley with a target of two points and another person can open that exact package, finish it, close it and reopen it on each documented target. [Submit a device report](https://github.com/salii15/poyraz-engine/issues/new?template=device_report.yml).

## 0.3 · Spatial interaction and developer tools · Q1 2027 target

- [ ] Prototype XR hand grabbing and release, positional audio, controller events and AR placement nodes for Blueprints.
- [ ] Package the engine and runtime with TypeScript declarations. Test a clean install outside this monorepo before announcing npm availability.
- [ ] Expand locale coverage toward ten languages and test right-to-left layouts.

**Exit test.** An external sample can load a room, manipulate an object with a supported XR input and still offer a usable screen-based interaction without a headset.

## 0.4 · Device continuity and networking · Q2 2027 target

- [ ] Test an optional WebGPU renderer with a WebGL 2 fallback on the same level.
- [ ] Prototype multiplayer rooms and shared XR scenes. Start with two clients, reconnect and state recovery.
- [ ] Design opt-in, self-hostable save sync with visible conflicts and a local export path.

**Exit test.** Start a level on a computer and resume it on a phone. A conflicting offline save must stay recoverable. Ordinary file-based play must still work without a server.

## 0.5 · Creator tools and community · Q3 2027 target

- [ ] Add a plugin API, starter CLI and visual regression coverage for templates and XR preview.
- [ ] Trial an **optional AI assistant** on one template. Turn a prompt into editable objects, scoring rules and a preview. Support review, rejection and undo before saving.
- [ ] Start a curated gallery with a playable version, source license, credits, supported controls, device reports and a way to flag problems.
- [ ] Let authors publish a versioned link, withdraw a listing and allow a remix with attribution where the license permits.

**Exit test.** A creator builds a small game with or without assistance. A second person opens it on another device and remixes a permitted version without overwriting the original. [Read the design proposal](docs/creator-platform.md).

## 1.0 · Compatibility and public release · H2 2027 target

- [ ] Define a stable API and a versioned package migration policy. Test old examples before adopting a new schema.
- [ ] Publish interactive documentation, a supported-device list and repeatable performance measurements. The original performance goals are 60 FPS on mid-range mobile and 72–90 FPS on standalone XR hardware.
- [ ] Verify the full create → test → publish → play → remix flow across the supported matrix, with clear fallbacks for unavailable capabilities.

**Exit test.** A new contributor can reproduce the release from a clean checkout, migrate an older project and play it from a supported browser without installing the editor. Performance goals count as met only with named devices, scenes and measurements.

## Help choose the next task

Pick a missing [device test](docs/platforms.md), [contribute a template](docs/share-a-game.md) or [describe a creator workflow](https://github.com/salii15/poyraz-engine/issues/new?template=feature_request.yml). Include the target device, the smallest example and the result that would make the task complete. Use [private reporting](SECURITY.md) for security findings.
