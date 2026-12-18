import { scatter } from './scatter.ts'
import type { Entity } from './format.ts'
import { Body, Material, Heightfield, World, Box, Sphere, Vec3 } from 'cannon-es'
import { type Land, side, lattice } from './land.ts'

// Collision tiles follow moving bodies, including crates outside the camera frustum.
export class LandPhysics {
  private tiles = new Map<string, Body>()
  private material = new Material({ friction: 1, restitution: 1 })
  update(world: World, l: Land, entities: Entity[], bodies: Iterable<{ body: Body }>) {
    const keep = new Set<string>()
    for (const { body } of bodies) {
      if (!body.mass) continue
      const { x, z } = body.position
      const pad = Math.min(26, body.boundingRadius + 3)
      for (let i = Math.floor((x - pad) / side); i <= Math.floor((x + pad) / side); i++) {
        for (let j = Math.floor((z - pad) / side); j <= Math.floor((z + pad) / side); j++) {
          const key = i + ',' + j
          keep.add(key)
          if (this.tiles.has(key)) continue
          const data = Array.from({ length: side + 1 }, (_, u) =>
            Array.from({ length: side + 1 }, (_, v) =>
              lattice(l, i * side + u, (j + 1) * side - v),
            ),
          )
          const ground = new Body({
            shape: new Heightfield(data, { elementSize: 1 }),
            material: this.material,
          })
          ground.position.set(i * side, 0, (j + 1) * side)
          ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
          if (
            l.nature.solid &&
            Math.max(Math.abs(i + 0.5), Math.abs(j + 0.5)) * side < l.size / 2
          ) {
            for (const kind of ['trees', 'rocks'] as const)
              for (const p of scatter(l, i, j, kind, entities)) {
                const r = p.size,
                  tree = kind === 'trees'
                const shape = tree
                  ? new Box(new Vec3(0.15 * r, 0.15 * r, 1.8 * r))
                  : new Sphere(0.69 * r)
                ground.addShape(
                  shape,
                  new Vec3(p.x - i * side, (j + 1) * side - p.z, p.y + (tree ? 1.4 * r : -0.15)),
                )
              }
          }
          ground.updateAABB()
          this.tiles.set(key, ground)
          world.addBody(ground)
        }
      }
    }
    for (const [key, tile] of this.tiles)
      if (!keep.has(key)) {
        world.removeBody(tile)
        this.tiles.delete(key)
      }
  }
}
