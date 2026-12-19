import * as T from 'three'
import type { Sortie } from './flight'
const positions = [
  [-15, 29, 0xffbd24],
  [5, 29, 0xf7c635],
  [7, 33, 0xd74424],
  [13, 43, 0x22bda7],
  [-15, -13, 0xe04f22],
  [5, -4, 0x3499dc],
  [-14, 55, 0x35af93],
  [6, 57, 0xe2642d],
] as const
// Per-person joint positions are written into three draw batches. No per-frame mesh construction.
export function deckCrew(low: boolean, count: number) {
  const root = new T.Group(),
    n = Math.min(low ? 4 : 8, count)
  const cloth = new T.MeshStandardMaterial({ roughness: 0.74, metalness: 0.06 })
  const bones = new T.InstancedMesh(new T.CylinderGeometry(0.75, 1, 1, low ? 5 : 9), cloth, n * 12)
  const blocks = new T.InstancedMesh(new T.BoxGeometry(), cloth, n * 12)
  const helmets = new T.InstancedMesh(
    new T.SphereGeometry(1, low ? 8 : 16, low ? 6 : 10),
    cloth,
    n * 4,
  )
  for (const mesh of [bones, blocks, helmets]) {
    mesh.frustumCulled = false
    mesh.castShadow = !low
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
  }
  const matrix = new T.Matrix4(),
    pos = new T.Vector3(),
    size = new T.Vector3(),
    q = new T.Quaternion()
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    colour = new T.Color()
  const navy = 0x172634,
    sole = 0x101822,
    silver = 0xdfeae5
  let last = -Infinity,
    px = 0,
    pz = 0,
    facing = 1
  function part(
    m: T.InstancedMesh,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    pos.set(px + x * facing, y, pz + z * facing)
    matrix.compose(pos, q, size.set(w, h, d))
    m.setMatrixAt(m.count, matrix)
    if (last === -Infinity) m.setColorAt(m.count, colour.set(c))
    m.count++
    q.identity()
  }
  function limb(
    c: number,
    x: number,
    y: number,
    z: number,
    x2: number,
    y2: number,
    z2: number,
    r: number,
  ) {
    dir.set((x2 - x) * facing, y2 - y, (z2 - z) * facing)
    const len = dir.length()
    q.setFromUnitVectors(up, dir.normalize())
    part(bones, c, (x + x2) * 0.5, (y + y2) * 0.5, (z + z2) * 0.5, r, len, r)
  }
  function animate(s: Sortie, distance: number) {
    root.visible = n > 0 && distance < (low ? 150 : 330)
    if (!root.visible || (s.time >= last && s.time - last < 1 / (low ? 15 : 40))) return
    bones.count = blocks.count = helmets.count = 0
    for (let i = 0; i < n; i++) {
      const [x, z, shirt] = positions[i]!,
        director = i < 2
      const t = s.time + i * 1.71,
        phase = t * 0.29
      const walk = director ? 0 : Math.abs(Math.cos(phase))
      px = x
      pz = z + (director ? 0 : 4.2 * Math.sin(phase))
      facing = director ? 1 : Math.cos(phase) > 0 ? 1 : -1
      const stride = Math.sin(phase) * 24
      const wave =
        s.phase === 'launch' ? 1 : s.phase === 'ready' ? 0.5 + 0.44 * Math.sin(t * 3) : 0.12
      const hip =
        0.91 + 0.032 * walk * Math.sin(stride * 2) - (director && s.phase === 'launch' ? 0.19 : 0)
      for (const k of [-1, 1]) {
        const swing = k * Math.sin(stride) * walk
        const foot = 0.29 * swing,
          lift = Math.max(0, k * Math.cos(stride)) * 0.16 * walk
        const kneeZ = foot * 0.45 + 0.1 + lift * 0.57 + (1 - hip) * 0.35
        limb(navy, k * 0.117, hip, 0, k * 0.14, hip * 0.54, kneeZ, 0.124)
        limb(navy, k * 0.14, hip * 0.54, kneeZ, k * 0.18, 0.12 + lift, foot, 0.099)
        part(blocks, sole, k * 0.18, 0.083 + lift, foot + 0.037, 0.178, 0.162, 0.313)
        const elbowY = hip + (director ? 0.21 + 0.36 * wave : 0.24)
        const wristY = director ? elbowY + 0.48 * wave - 0.16 : hip - 0.012 + Math.abs(swing) * 0.1
        const elbowX = k * (director ? 0.48 : 0.306)
        const wristX = k * (director ? 0.75 - 0.13 * wave : 0.313)
        const wristZ = director ? 0.105 : -swing * 0.31 + 0.1
        limb(shirt, k * 0.216, hip + 0.51, 0, elbowX, elbowY, wristZ * 0.4, 0.106)
        limb(shirt, elbowX, elbowY, wristZ * 0.4, wristX, wristY, wristZ, 0.087)
        part(helmets, sole, wristX, wristY, wristZ, 0.071, 0.095, 0.071)
        part(blocks, silver, k * 0.12, hip + 0.33, 0.156, 0.034, 0.39, 0.02)
      }
      part(blocks, shirt, 0, hip + 0.31, 0, 0.455, 0.56, 0.317)
      part(blocks, navy, 0, hip + 0.026, 0, 0.428, 0.115, 0.34)
      part(blocks, silver, 0, hip + 0.216, 0, 0.469, 0.053, 0.336)
      part(blocks, sole, 0, hip + 0.66, 0, 0.185, 0.21, 0.17)
      part(helmets, shirt, 0, hip + 0.813, 0, 0.18, 0.196, 0.189)
      part(helmets, navy, 0, hip + 0.785, 0.115, 0.168, 0.107, 0.109)
      part(blocks, silver, 0, hip + 0.937, 0, 0.046, 0.113, 0.264)
    }
    for (const mesh of [bones, blocks, helmets]) mesh.instanceMatrix.needsUpdate = true
    last = s.time
  }
  return { root, animate }
}
