import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, type WebGLRenderer } from 'three'
import { XRManager, computeLocomotion, defaultXRConfig } from '../packages/engine/src/xr.ts'
import { arTabletopXR, defaultXR, vrRoomScaleXR, xrSchema } from '../packages/runtime/src/xr.ts'
import { spatialLab } from '../packages/runtime/src/presets.ts'
import { buildGame, openGame } from '../packages/runtime/src/format.ts'

test('xrSchema validates VR/AR presets and rejects out-of-range values', () => {
  assert.deepEqual(xrSchema.parse(defaultXR), defaultXR)
  assert.deepEqual(xrSchema.parse(vrRoomScaleXR), vrRoomScaleXR)
  assert.deepEqual(xrSchema.parse(arTabletopXR), arTabletopXR)
  assert.equal(xrSchema.safeParse({ ...defaultXR, worldScale: 0.01 }).success, false)
  assert.equal(xrSchema.safeParse({ ...defaultXR, eyeHeight: 4 }).success, false)
  assert.equal(xrSchema.safeParse({ ...defaultXR, extra: true }).success, false)
})

test('spatialLab XR preset compiles into a .poygame package and round-trips intact', async () => {
  const lab = spatialLab()
  assert.equal(lab.xr?.enabled, true)
  assert.equal(lab.xr?.vr, true)
  assert.equal(lab.xr?.ar, true)
  assert.equal(lab.xr?.arPassthrough, true)
  assert.equal(lab.xr?.arHitTest, true)

  const bytes = await buildGame(lab)
  const restored = await openGame(new Blob([bytes]))
  assert.deepEqual(restored.xr, lab.xr)
  assert.equal(restored.name, 'Spatial XR Lab')
})

test('computeLocomotion handles smooth stick, deadzone, teleport suppression, and 30-deg comfort snap turn', () => {
  const snapState = { snapArmed: true }

  // Within deadzone -> zero motion
  const idle = computeLocomotion(
    [{ handedness: 'left', axes: [0, 0, 0.1, -0.1], buttons: [] }],
    defaultXRConfig,
    snapState,
    1 / 60,
  )
  assert.equal(idle.moveX, 0)
  assert.equal(idle.moveZ, 0)

  // Diagonal full stick -> normalized unit vector
  const diag = computeLocomotion(
    [{ handedness: 'left', axes: [0, 0, 1, -1], buttons: [] }],
    defaultXRConfig,
    snapState,
    1 / 60,
  )
  assert.ok(Math.abs(Math.hypot(diag.moveX, diag.moveZ) - 1) < 1e-6)

  // Teleport-only suppresses smooth left-stick translation
  const teleportOnly = computeLocomotion(
    [{ handedness: 'left', axes: [0, 0, 0.9, -0.9], buttons: [] }],
    { locomotion: 'teleport', comfortTurn: true },
    snapState,
    1 / 60,
  )
  assert.equal(teleportOnly.moveX, 0)
  assert.equal(teleportOnly.moveZ, 0)

  // Comfort snap turn fires once per push and re-arms only when stick returns to center
  const firstTurn = computeLocomotion(
    [{ handedness: 'right', axes: [0, 0, 0.85, 0], buttons: [{ pressed: true }] }],
    { locomotion: 'both', comfortTurn: true },
    snapState,
    1 / 60,
  )
  assert.ok(Math.abs(firstTurn.turnDelta + Math.PI / 6) < 1e-6)
  assert.equal(firstTurn.jump, true)

  const heldTurn = computeLocomotion(
    [{ handedness: 'right', axes: [0, 0, 0.85, 0], buttons: [] }],
    { locomotion: 'both', comfortTurn: true },
    snapState,
    1 / 60,
  )
  assert.equal(heldTurn.turnDelta, 0)

  // Return to center re-arms snap turn
  computeLocomotion(
    [{ handedness: 'right', axes: [0, 0, 0.05, 0], buttons: [] }],
    { locomotion: 'both', comfortTurn: true },
    snapState,
    1 / 60,
  )
  const secondTurn = computeLocomotion(
    [{ handedness: 'right', axes: [0, 0, -0.9, 0], buttons: [] }],
    { locomotion: 'both', comfortTurn: true },
    snapState,
    1 / 60,
  )
  assert.ok(Math.abs(secondTurn.turnDelta - Math.PI / 6) < 1e-6)
})

test('XRManager safely handles missing WebXR, scales the rig, and emits preview state updates', async () => {
  const fakeRenderer = {
    xr: { enabled: false },
    getClearAlpha: () => 1,
    setClearAlpha: () => {},
  } as unknown as WebGLRenderer
  const scene = new Scene()
  const xr = new XRManager(fakeRenderer, scene)

  const caps = await xr.detectCapabilities()
  assert.equal(caps.webxr, false)
  assert.equal(caps.vr, false)
  assert.equal(caps.ar, false)

  xr.configure({ enabled: true, worldScale: 0.25 })
  assert.equal(xr.rig.scale.x, 4)

  const modes: string[] = []
  const unsub = xr.subscribe((s) => modes.push(s.previewMode))
  xr.setPreviewMode('vr')
  xr.setPreviewMode('ar')
  xr.setPreviewMode('off')
  assert.deepEqual(modes, ['off', 'vr', 'ar', 'off'])

  const entered = await xr.enterVR()
  assert.equal(entered, false)
  assert.ok(xr.currentState.error.length > 0)

  unsub()
  xr.dispose()
})
