import { curve } from './paths.ts'
import { scatter } from './scatter.ts'
import type { Entity } from './format.ts'
import { Body, Material, Heightfield, World, Box, Sphere, Vec3 } from 'cannon-es'
import { type Land, side, lattice } from './land.ts'

// Collision tiles follow moving bodies, including crates outside the camera frustum.
export class LandPhysics {
  private tunnels = new Map<string, Body>()
  private sections?: ReturnType<typeof tunnelSections>
  private tiles = new Map<string, Body>()
  private material = new Material({ friction: 1, restitution: 1 })
  update(world: World, l: Land, entities: Entity[], bodies: Iterable<{ body: Body }>) {
    const keep = new Set<string>()
    const moving: Body[] = []
    for (const { body } of bodies) {
      if (!body.mass) continue
      moving.push(body)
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
    this.sections ??= tunnelSections(l)
    for (const s of this.sections) {
      let live = false
      for (const body of moving) {
        const { x, z } = body.position
        if (Math.hypot(x - s.x, z - s.z) < s.length / 2 + s.width + 12) {
          live = true
          break
        }
      }
      const prev = this.tunnels.get(s.key)
      if (!live && prev) {
        world.removeBody(prev)
        this.tunnels.delete(s.key)
      }
      if (!live || prev) continue
      const rock = new Body({ mass: 0, material: this.material })
      rock.position.set(s.x, s.y, s.z)
      rock.quaternion.setFromEuler(-s.slope, s.yaw, 0, 'YXZ')
      const r = s.width / 2,
        h = s.length * 0.5 + 0.18
      for (const side of [-1, 1])
        rock.addShape(new Box(new Vec3(0.66, 2.65, h)), new Vec3(side * (r + 0.34), 1.25, 0))
      rock.addShape(new Box(new Vec3(r + 1, 0.86, h)), new Vec3(0, 4.31, 0))
      this.tunnels.set(s.key, rock)
      world.addBody(rock)
    }
    for (const [key, tile] of this.tiles)
      if (!keep.has(key)) {
        world.removeBody(tile)
        this.tiles.delete(key)
      }
  }
}
function tunnelSections(l: Land) {
  return l.paths
    .filter((p) => p.kind === 'cave')
    .flatMap((p) => {
      const pts = curve(p)
      return pts.slice(1).flatMap((b, i) => {
        const a = pts[i]!,
          dx = b.x - a.x,
          dz = b.z - a.z
        const span = Math.hypot(dx, dz)
        if (span < 0.001) return []
        return [
          {
            key: p.id + '#' + i,
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
            z: (a.z + b.z) / 2,
            yaw: Math.atan2(dx, dz),
            slope: Math.atan2(b.y - a.y, span),
            length: b.distanceTo(a),
            width: p.width,
          },
        ]
      })
    })
}
