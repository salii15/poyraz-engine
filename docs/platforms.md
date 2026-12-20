# Platform support and testing

[First game](first-game.md) · [Roadmap](../ROADMAP.md) · [Submit a device report](https://github.com/salii15/poyraz-engine/issues/new?template=device_report.yml)

Poyraz uses WebGL 2 for rendering. Studio edits the source, Arcade opens the exported file, and the Capacitor projects wrap Arcade. The goal is to carry a game between these surfaces without rebuilding its rules for each one.

| Target | What is available | What remains to verify |
|---|---|---|
| Desktop browser | Studio, Arcade, keyboard, pointer and local import/export. Tested in Chrome on macOS for the walkthrough. | Repeat the same steps in Safari and Firefox, including keyboard-only navigation. |
| Phone and tablet browsers | Touch controls, responsive layouts and graphics profiles. Chrome touch emulation passed the two-point import and relaunch. | Test real iOS, iPadOS and Android browsers, rotation, interruptions and long sessions. |
| Android | [Capacitor project](../apps/client/android) with an Arcade entry point | Install a build, test the system file picker, offline restart and background recovery on hardware. |
| iPhone and iPad | [Xcode project](../apps/client/ios/App) with the same Arcade entry point | Sign and run on hardware. Check Files import, safe areas and orientation changes. |
| WebXR | [XR Lab](http://localhost:5173/?xr), session detection and a desktop preview | Record browser, headset, session mode, available inputs, placement, comfort and exit behavior for each combination. |

An emulated viewport exercises browser UI and input paths. It cannot establish native integration, battery use, sustained frame rate or headset comfort. An installed package is local to one browser profile and site. Hosted offline startup and cloud sync are separate capabilities.

## Repeat the reference test

1. Record the commit with `git rev-parse --short HEAD`. Use the [two-point Crystal Valley walkthrough](first-game.md) to prepare one package.
2. Open the **same file** in Arcade on each target. Check the initial **0 / 2**, movement, jump, pause and resume.
3. Collect two points, enter the gate and restart. On a phone or tablet rotate once, background the app, then resume. Note clipped controls and any lost input.
4. Exit to the library. Reload, launch the installed copy and check its target again. Test offline startup separately for a native build.
5. For XR, use `/?xr` in a secure context, check the available modes and enter through a user action. Note unsupported capabilities and test exit to flat-screen play. [More about WebXR](xr-ar-vr.md).

Try [Mountain Drive](../examples/Mountain-Drive.poygame) for vehicle controls and [Pine Pass](../examples/Pine-Pass.poygame) for terrain. Report the device model, software versions, input method, game, graphics profile and the exact failing step. Avoid including device IDs, credentials or private projects.

![Mountain Drive with steering, brake and exit controls in a touch-emulated browser](assets/truck-touch.jpg)

## Run the automated walkthrough

After installing dependencies, run these commands from the repository root. Playwright starts the built app on `127.0.0.1:4174`. Stop any other Vite preview for this checkout first.

```sh
pnpm build
pnpm exec playwright install chromium --only-shell
pnpm test:e2e tests/first-game.spec.ts
```

The [test](../tests/first-game.spec.ts) uses a separate touch-enabled browser context for Arcade, taps **Jump** and reopens the installed package. It does not play through the finish gate. The [CI workflow](../.github/workflows/ci.yml) runs the type check, Node tests and web build. The browser check is a separate command.

## Prepare native testing

Run `pnpm mobile:sync` from the root to build `dist-mobile` and synchronize the platform projects. This can update generated native files. Review the diff before committing. Open `apps/client/android` in Android Studio or `apps/client/ios/App/App.xcodeproj` in Xcode on macOS. See [native setup notes in Turkish](development.md) and the [sync script](../scripts/sync-ios.mjs).

For a browser test on a second device, serve the production output in `apps/client/dist` over HTTPS on a host you control. Use the host’s `/?player` path. Localhost on your phone does not reach a server running on your laptop.
