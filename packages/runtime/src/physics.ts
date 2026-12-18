import { Body, Box, Sphere, Vec3, World, Material, Plane, SAPBroadphase } from 'cannon-es'
import type { Level, Entity } from './format.ts'
import { bodySettings } from './format.ts'

type BodyInfo = { body: Body; offset: number; id: string }
export class Dynamics {
  world: World
  player: BodyInfo
  bodies = new Map<string, BodyInfo>()
  private lookup = new Map<number, string>()
  limit = 8
  grounded = false
  constructor(level: Level) {
    this.limit = level.coast ? 80 : 8
    this.world = new World({ gravity: new Vec3(0, -(level.gravity ?? 18), 0), allowSleep: true })
    this.world.broadphase = new SAPBroadphase(this.world)
    const ground = new Body({
      shape: new Plane(),
      material: new Material({ friction: 1, restitution: 1 }),
    })
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
    this.world.addBody(ground)
    for (const e of level.entities) if (e.visible || e.kind === 'hero') this.add(e)
    this.player = this.bodies.get(level.entities.find((e) => e.kind === 'hero')!.id)!
    this.grounded = this.player.body.position.y <= this.player.offset + 0.01
  }
  private add(e: Entity) {
    const hero = e.kind === 'hero'
    const s = bodySettings(e)
    const trigger = !hero && s.mode === 'sensor'
    const size = e.scale * s.size
    const offset = s.shape === 'sphere' ? size / 2 : (s.height * e.scale) / 2
    const shape =
      s.shape === 'sphere'
        ? new Sphere(offset)
        : new Box(new Vec3(size / 2, offset, (s.depth * e.scale) / 2))
    const body = new Body({
      mass: hero ? s.mass : s.mode === 'dynamic' ? s.mass : 0,
      shape,
      position: new Vec3(e.x, offset + e.y, e.z),
      fixedRotation: hero || s.fixed,
      allowSleep: !hero,
      linearDamping: 0.1,
      material: new Material({ friction: s.friction, restitution: s.bounce }),
      collisionResponse: !trigger,
      collisionFilterGroup: hero ? 1 : trigger ? 4 : 2,
      collisionFilterMask: trigger ? 1 : -1,
    })
    if (!hero) body.quaternion.setFromEuler(0, (e.yaw * Math.PI) / 180, 0)
    this.world.addBody(body)
    this.bodies.set(e.id, { body, offset, id: e.id })
    this.lookup.set(body.id, e.id)
  }
  jump(v: number, force = false) {
    if (this.grounded || force) {
      this.player.body.velocity.y = Math.min(v, 16)
      this.grounded = false
    }
  }
  impulse(id: string, value: number) {
    const body = this.bodies.get(id)?.body
    if (body && body.mass > 0) {
      body.wakeUp()
      body.applyImpulse(new Vec3(0, Math.min(value, 16 * body.mass), 0))
    }
  }
  step(dt: number, x: number, z: number, taken: Set<string>) {
    for (const id of taken) {
      const info = this.bodies.get(id)
      if (info) {
        this.world.removeBody(info.body)
        this.bodies.delete(id)
        this.lookup.delete(info.body.id)
      }
    }
    const p = this.player.body
    const hits = new Set<string>()
    const steps = Math.max(1, Math.ceil(dt * 120))
    for (let i = 0; i < steps; i++) {
      p.velocity.x = x
      p.velocity.z = z
      this.world.step(dt / steps)
      this.grounded = false
      for (const c of this.world.contacts) {
        if (c.bi !== p && c.bj !== p) continue
        const other = c.bi === p ? c.bj : c.bi
        if (other.collisionResponse && c.ni.y * (c.bi === p ? -1 : 1) > 0.56 && p.velocity.y < 0.5)
          this.grounded = true
        const id = this.lookup.get(other.id)
        if (id) hits.add(id)
      }
      for (const { body } of this.bodies.values())
        if (body.mass) {
          for (const k of ['x', 'z'] as const)
            if (Math.abs(body.position[k]) > (k === 'z' ? this.limit : 8)) {
              body.position[k] = Math.sign(body.position[k]) * (k === 'z' ? this.limit : 8)
              body.velocity[k] = 0
              body.aabbNeedsUpdate = true
            }
        }
    }
    return hits
  }
}
