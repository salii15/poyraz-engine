import * as T from 'three'
import { runway, wires } from './recovery'
import type { Sortie } from './flight'
export function arrestingGear(ship: T.Group, jet: T.Group) {
  const cable = new T.CylinderGeometry(0.046, 0.046, 1, 7)
  const metal = new T.MeshStandardMaterial({ color: 0x292f33, metalness: 0.68, roughness: 0.35 })
  const halves = wires.map(() =>
    [-1, 1].map(() => {
      const mesh = new T.Mesh(cable, metal)
      ship.add(mesh)
      return mesh
    }),
  )
  const hook = new T.Mesh(new T.CylinderGeometry(0.062, 0.092, 1, 9), metal)
  jet.add(hook)
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  function link(part: T.Mesh, x: number, y: number, z: number, dx: number, dy: number, dz: number) {
    dir.set(dx - x, dy - y, dz - z)
    part.position.set(x, y, z).addScaledVector(dir, 0.5)
    part.scale.y = dir.length()
    part.quaternion.setFromUnitVectors(up, dir.normalize())
  }
  return (s: Sortie) => {
    hook.visible = s.hook
    link(hook, 0, 1.59, 4.95, 0, 0.08, runway.hook)
    halves.forEach((pair, i) => {
      const z = wires[i]!,
        engaged = s.wire === i + 1
      pair.forEach((m, j) =>
        link(
          m,
          runway.x + (j ? 10 : -10),
          0.065,
          z,
          engaged ? s.x : runway.x,
          0.072,
          engaged ? s.z + runway.hook : z,
        ),
      )
    })
  }
}
