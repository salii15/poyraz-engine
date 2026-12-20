# WebXR (AR & VR) Guide

![Concept illustration of tabletop AR and immersive VR](assets/webxr-showcase.jpg)

*Concept art. For device coverage and hardware checks, see the [platform matrix](platforms.md).*

Poyraz Engine includes native **WebXR** support across the core engine (`@platform/engine/xr`), scene runtime (`@platform/runtime/xr`), **Poyraz Studio**, and **Poyraz Arcade**.

## XR capabilities in the engine

Availability depends on the device, browser, permissions and requested reference space. This table describes the implementation. Hardware combinations need separate testing.

| Feature | Immersive VR (`immersive-vr`) | Immersive AR (`immersive-ar`) |
| --- | :---: | :---: |
| Stereo Headset Rendering | Yes | Yes |
| Room-Scale (`local-floor`) & Bounded (`bounded-floor`) | Yes | Yes |
| Seated Mode (`local`) | Yes | Yes |
| Smooth Locomotion (Headset-relative Left Stick) | Yes | Optional |
| Controller Ray Teleportation | Yes | Optional |
| 30° Comfort Snap Turning (Right Stick) | Yes | Optional |
| Transparent Camera Passthrough | — | Yes |
| Real-World Surface Hit-Testing & Anchoring | — | Yes |
| World Scale (1:1 Room vs. Tabletop Miniature) | Yes | Yes |
| WebXR Hand Tracking (Optional Feature) | Yes | Yes |

---

## Using XR in Poyraz Studio

1. Open Poyraz Studio (`pnpm dev` -> `http://localhost:5173/`).
2. Select the **Spatial XR Lab (AR / VR)** template from the **Templates** tab — or open any existing scene and click the **World & XR** tab in the right-hand Inspector.
3. Under **AR / VR (WebXR)**:
   - Toggle **Enable WebXR**.
   - Choose a quick preset (**1:1 Room** for full-scale VR exploration, or **Tabletop AR** for a `0.25x` miniature placed on a real-world table).
   - Configure **Tracking space**, **VR locomotion**, **AR camera passthrough**, **AR surface hit-test**, **Hand tracking**, and **30° comfort snap turn**.
4. Preview without a headset: click the glasses icon in the 3D viewport toolbar (or change **Desktop XR simulator** in the inspector) to switch between **VR Stereo HUD** and **AR Passthrough Grid** framing.
5. Click **Export** to save a `.poygame` bundle — all XR settings are stored inside the package and automatically validated by `xrSchema`.

---

## Playing in VR & AR with Poyraz Arcade

Launch the spatial showcase directly at:

```text
http://localhost:5173/?xr
```

Or open any XR-enabled `.poygame` package in **Poyraz Arcade** (`/?player`). Examples of environments to test include the following. Check support for each session mode individually.
- **Meta Quest 2 / 3 / Pro** (Meta Quest Browser)
- **Apple Vision Pro** (Safari with WebXR enabled)
- **Android XR / ARCore** (Chrome on Android)
- **Desktop Testing** (Chrome/Edge with the [Immersive Web Emulator](https://chromewebstore.google.com/detail/immersive-web-emulator/cgffilbpcibhmcfbgggfhfolhkfbhmik) extension)

Arcade displays **Enter VR** and **Enter AR** buttons at the bottom of the screen.

### Controls Inside XR
- **Left Thumbstick**: Move relative to headset facing direction (when locomotion is `smooth` or `both`).
- **Right Thumbstick**: 30° comfort snap turn (or smooth turn when comfort turn is disabled).
- **Trigger / Select (VR)**: Raycast teleport onto ground surfaces (when locomotion is `teleport` or `both`).
- **Trigger / Tap (AR)**: Anchor the scene to the detected hit-test reticle surface.
- **Face Button / Primary Action**: Jump.

---

## Programmatic Engine API

```ts
import { Engine, defaultXRConfig } from '@platform/engine'

// engine.xr is an XRManager instance created automatically by Engine
engine.xr.configure({
  ...defaultXRConfig,
  enabled: true,
  vr: true,
  ar: true,
  worldScale: 1.0,
  locomotion: 'both',
  comfortTurn: true,
  arPassthrough: true,
  arHitTest: true,
})

// Subscribe to live XR session state
const unsubscribe = engine.xr.subscribe((state) => {
  console.log('XR Mode:', state.activeMode, 'Anchored:', state.anchored)
})

// Detect device support before enabling UI buttons
const caps = await engine.xr.detectCapabilities()
if (caps.vr) document.querySelector('#vr-btn')?.addEventListener('click', () => engine.xr.enterVR())
```

### Handling Custom XR Input in Your `GameModule`

Implement the optional `onXRInput(motion, dt)` hook on any `GameModule`:

```ts
onXRInput(motion: XRLocomotionFrame, dt: number) {
  if (motion.teleportTarget) {
    player.position.copy(motion.teleportTarget)
    return
  }
  player.position.x += motion.moveX * 4 * dt
  player.position.z += motion.moveZ * 4 * dt
  player.rotation.y += motion.turnDelta
  if (motion.jump) player.jump()
}
```
