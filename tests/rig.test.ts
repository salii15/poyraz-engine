import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, SkinnedMesh } from 'three'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

for (const ext of ['fbx', 'glb'])
  test(ext + ' skinned scout deforms across a walk cycle', async () => {
    const bytes = Uint8Array.from(await readFile('examples/Scout.' + ext)).buffer
    const result =
      ext === 'fbx'
        ? new FBXLoader().parse(bytes, '')
        : await new GLTFLoader().parseAsync(bytes, '')
    const root = 'scene' in result ? result.scene : result
    const mixer = new AnimationMixer(root)
    const thigh = root.getObjectByName('ThighL')!
    let skinned = false
    root.traverse((o) => {
      if (o instanceof SkinnedMesh && o.skeleton.bones.includes(thigh as import('three').Bone))
        skinned = true
    })
    assert.ok(skinned)
    const walk = result.animations.find((c) => c.name === 'AN_Walk')!
    mixer.clipAction(walk).play()
    mixer.update(0)
    const before = thigh.quaternion.clone()
    mixer.update(walk.duration / 2)
    assert.ok(before.angleTo(thigh.quaternion) > 0.6)
    mixer.update(walk.duration / 2)
    assert.ok(before.angleTo(thigh.quaternion) < 0.002)
    mixer.stopAllAction()
    mixer.uncacheRoot(root)
  })
