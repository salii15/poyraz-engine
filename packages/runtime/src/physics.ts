import { Body, Box, Sphere, Vec3, World, Material, Plane, SAPBroadphase } from 'cannon-es'
import { Rig } from './rig.ts'
import { LandPhysics } from './landPhysics.ts'
import { type Land, elevation, landLimit } from './land.ts'
import { Rover } from './vehicle.ts'
import type { Level, Entity } from './format.ts'
import { bodySettings } from './format.ts'

type BodyInfo = { body: Body; offset: number; id: string }
export class Dynamics {
  world: World
  player: BodyInfo
  bodies = new Map<string, BodyInfo>()
  private lookup = new Map<number, string>()
  rover?: Rover
  rig?: Rig
  get mount() {
    return this.rig ?? this.rover
  }
  private *streamBodies() {
    if (this.rig) yield this.rig
    for (const info of this.bodies.values())
      if (info !== this.player || !this.rig?.driving) yield info
  }
  limit = 8
  private boundX = 8
  private entities: Entity[]
  private field?: Land
  private terrain = new LandPhysics()
  grounded = false
  constructor(level: Level) {
    this.entities = level.entities
    this.field = level.land
    if (this.field) this.boundX = landLimit(this.field)
    this.limit = level.coast ? 80 : this.boundX
    this.world = new World({
      gravity: new Vec3(0, -(level.gravity ?? (level.vehicle ? 9.81 : 18)), 0),
      allowSleep: true,
    })
    this.world.broadphase = new SAPBroadphase(this.world)
    const ground = new Body({
      shape: level.coast ? new Box(new Vec3(12, 0.5, 90)) : new Plane(),
      material: new Material({ friction: 1, restitution: 1 }),
    })
    if (level.coast) ground.position.y = -0.5
    else ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
    ground.updateAABB()
    if (!this.field) this.world.addBody(ground)
    if (level.coast) {
      for (const x of [-5, 8])
        this.world.addBody(
          new Body({ position: new Vec3(x, 0.5, 0), shape: new Box(new Vec3(0.1, 0.55, 86)) }),
        )
      if (level.coast.vehicle) this.rover = new Rover(this.world)
    }
    for (const e of level.entities) if (e.visible || e.kind === 'hero') this.add(e)
    this.player = this.bodies.get(level.entities.find((e) => e.kind === 'hero')!.id)!
    if (level.land && level.vehicle)
      this.rig = new Rig(this.world, level.land, level.vehicle, this.player.body, level.climate)
    this.grounded =
      this.player.body.position.y <=
      this.player.offset +
        elevation(this.field, this.player.body.position.x, this.player.body.position.z) +
        0.01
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
      position: new Vec3(e.x, offset + e.y + elevation(this.field, e.x, e.z), e.z),
      fixedRotation: hero || s.fixed,
      allowSleep: !hero,
      linearDamping: 0.1,
      // A driven hero can touch many coplanar heightfield triangles on a graded path.
      material: new Material({
        friction: hero && this.field && !e.body ? 0 : s.friction,
        restitution: s.bounce,
      }),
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
    if (this.mount?.driving) return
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
    const driving = this.mount?.driving
    const p = driving ? this.mount!.body : this.player.body
    this.rover?.input(dt, x, -z)
    const hits = new Set<string>()
    const steps = Math.max(1, Math.ceil(dt * 120))
    for (let i = 0; i < steps; i++) {
      if (!driving) {
        p.velocity.x = x
        p.velocity.z = z
      }
      if (this.field)
        this.terrain.update(this.world, this.field, this.entities, this.streamBodies())
      this.rig?.step(dt / steps, x, -z, -this.world.gravity.y)
      this.world.step(dt / steps)
      if (this.rover) {
        const b = this.rover.body
        if (Math.abs(b.position.z) > 80) {
          b.position.z = 80 * Math.sign(b.position.z)
          b.velocity.z = 0
          b.aabbNeedsUpdate = true
        }
      }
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
            if (Math.abs(body.position[k]) > (k === 'z' ? this.limit : this.boundX)) {
              body.position[k] =
                Math.sign(body.position[k]) * (k === 'z' ? this.limit : this.boundX)
              body.velocity[k] = 0
              body.aabbNeedsUpdate = true
            }
        }
    }
    return hits
  }
}
