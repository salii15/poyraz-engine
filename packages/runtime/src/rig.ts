import { Body, Box, Vec3, Heightfield, type World, type RaycastVehicle } from 'cannon-es'
import { elevation, landLimit, type Land } from './land.ts'
import type { RigConfig } from './rigConfig.ts'
import { conditions, type Climate } from './climate.ts'
import { flight } from './aero.ts'
import { harmonics, seaState } from './ocean.ts'
import { marine } from './marine.ts'
import { Transmission, suspension } from './powertrain.ts'

const cap = (v: number) => Math.min(1, Math.max(-1, v))
/** Smooth exponential response curve: finer precision near center, full authority at extremes. */
export function expoCurve(v: number, expo = 0.35): number {
  const c = cap(v)
  return c * (1 - expo + expo * c * c)
}
export function spawnPose(l: Land, c: RigConfig, hero: { x: number; z: number }) {
  const angle = (c.yaw * Math.PI) / 180,
    d = c.seated ? 0 : 2.8
  const limit = landLimit(l) - 1
  const bound = (x: number) => Math.max(-limit, Math.min(limit, x))
  const x = bound(hero.x + d * Math.cos(angle)),
    z = bound(hero.z - d * Math.sin(angle))
  const ground = elevation(l, x, z)
  return {
    x,
    z,
    angle,
    y:
      c.kind === 'ship'
        ? Math.max(ground + 1.58, (l.sea?.height ?? 0) + 0.72)
        : c.kind === 'boat'
          ? Math.max(ground + 0.46, (l.sea?.height ?? 0) + 0.28)
          : ground + (c.kind === 'truck' ? 0.86 : 1.24),
  }
}
export class Rig {
  config: RigConfig
  land: Land
  climate?: Climate
  body: Body
  car?: RaycastVehicle
  transmission = new Transmission()
  courseLock = false
  private track?: { x: number; z: number; angle: number }
  get heading() {
    const q = this.body.quaternion
    return Math.atan2(-2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y))
  }
  driving = false
  brake = false
  steer = 0
  pitch = 0
  rudder = 0
  throttle = 0
  stall = false
  airspeed = 0
  time = 0
  private smoothPitch = 0
  private smoothRudder = 0
  private propSpool = 0
  private bands?: ReturnType<typeof harmonics>
  private engineOrder = 0
  private pose: ReturnType<typeof spawnPose>
  constructor(world: World, l: Land, c: RigConfig, hero: Body, climate?: Climate) {
    this.config = c
    this.land = l
    this.climate = climate
    if (l.sea?.ocean) this.bands = harmonics(l.sea.ocean)
    const plane = c.kind === 'plane',
      boat = c.kind === 'boat' || c.kind === 'ship'
    this.pose = spawnPose(l, c, hero.position)
    this.body = new Body({
      mass: c.mass,
      angularDamping: boat ? 0.28 : 0.12,
      linearDamping: 0.001,
      allowSleep: false,
      collisionFilterGroup: 2,
      shape: new Box(
        plane
          ? new Vec3(0.62, 0.54, 3.1)
          : c.kind === 'ship'
            ? new Vec3(c.beam * 0.45, 1.46, 8.6)
            : boat
              ? new Vec3(c.beam * 0.47, 0.4, 2.8)
              : new Vec3(1, 0.48, 2.12),
      ),
    })
    if (plane)
      this.body.addShape(
        new Box(new Vec3(5 * Math.sqrt(c.area / 16.2), 0.085, 0.78)),
        new Vec3(0, 0.22, 0),
      )
    if (boat) world.addBody(this.body)
    else this.car = suspension(world, this.body, plane)
    this.reset()
  }
  reset() {
    const { x, y, z, angle } = this.pose,
      b = this.body
    b.position.set(x, y, z)
    b.quaternion.setFromEuler(0, angle, 0)
    b.velocity.setZero()
    b.angularVelocity.setZero()
    b.force.setZero()
    b.torque.setZero()
    b.aabbNeedsUpdate = true
    this.transmission = new Transmission()
    this.engineOrder =
      this.throttle =
      this.steer =
      this.pitch =
      this.rudder =
      this.smoothPitch =
      this.smoothRudder =
      this.propSpool =
        0
    this.courseLock = false
    this.track = undefined
    this.stall = false
  }
  get speed() {
    return Math.round(Math.hypot(this.body.velocity.x, this.body.velocity.z) * 3.6)
  }
  near(player: Body) {
    return player.position.distanceTo(this.body.position) < 4.4
  }
  board(world: World, player: Body) {
    world.removeBody(player)
    this.body.collisionFilterGroup = 1
    this.driving = true
  }
  toggle(world: World, player: Body, offset: number) {
    if (!this.driving) {
      if (!this.near(player)) return false
      this.board(world, player)
      return true
    }
    if (this.speed > 3 || Math.abs(this.body.velocity.y) > 1) return false
    for (const sign of [-1, 1]) {
      const p = this.body.pointToWorldFrame(
        new Vec3(
          (this.config.kind === 'ship' ? this.config.beam * 0.5 + 1 : 2.32) * sign,
          0,
          this.config.kind === 'plane' ? 1.7 : 0,
        ),
      )
      if (Math.max(Math.abs(p.x), Math.abs(p.z)) > landLimit(this.land)) continue
      const h = elevation(this.land, p.x, p.z)
      if (Math.abs(p.y - h) > 2.4 || h < (this.land.sea?.height ?? -Infinity)) continue
      p.y = h + offset + 0.05
      const previous = player.position.clone()
      player.position.copy(p)
      player.updateAABB()
      if (
        world.bodies.some(
          (b) =>
            b !== this.body &&
            b.collisionResponse &&
            !(b.shapes[0] instanceof Heightfield) &&
            b.aabb.overlaps(player.aabb),
        )
      ) {
        player.position.copy(previous)
        player.updateAABB()
        continue
      }
      player.velocity.setZero()
      player.aabbNeedsUpdate = true
      world.addBody(player)
      this.body.collisionFilterGroup = 2
      this.driving = this.brake = false
      this.throttle = 0
      return true
    }
    return false
  }
  step(dt: number, x: number, gas: number, gravity: number) {
    const b = this.body,
      c = this.config
    this.time += dt
    const s = this.climate && conditions(this.climate, this.time)
    if (c.kind === 'ship') {
      if (!this.driving || Math.abs(x) > 0.06 || this.brake || gas < -0.06) this.courseLock = false
      if (this.courseLock) {
        const p = b.position
        this.track ??= { x: p.x, z: p.z, angle: this.heading }
        const a = this.track.angle,
          err = a - this.heading
        const cross = (p.x - this.track.x) * Math.cos(a) + (p.z - this.track.z) * Math.sin(a)
        x =
          Math.atan2(Math.sin(err), Math.cos(err)) * 3.6 - cross * 0.044 + b.angularVelocity.y * 4.2
      } else this.track = undefined
    }
    const rawSteer = this.driving ? -cap(x) : 0
    const shapedSteer = c.kind === 'ship' ? rawSteer : expoCurve(rawSteer, c.kind === 'plane' ? 0.32 : 0.25)
    // Faster natural caster self-centering when steering input is released on wheeled vehicles
    const centering = Math.abs(rawSteer) < 0.05
    const speedMps = Math.hypot(b.velocity.x, b.velocity.z)
    const steerRate =
      c.kind === 'ship'
        ? 1.25
        : c.kind === 'plane'
          ? 7.5
          : c.kind === 'boat'
            ? 4.2
            : centering
              ? 8.5 + speedMps * 0.14
              : Math.max(3.6, 6.8 - speedMps * 0.08)
    this.steer += (shapedSteer - this.steer) * Math.min(1, dt * steerRate)
    gas = this.driving ? cap(gas) : 0
    const brake = this.brake || !this.driving
    const wind = new Vec3(s?.windX ?? 0, 0, s?.windZ ?? 0)
    if (c.kind === 'plane') {
      this.throttle = Math.max(0, Math.min(1, this.throttle + gas * dt * 0.48))
      // Engine spool-up & control-surface hydraulic actuator inertia
      this.propSpool += (this.throttle - this.propSpool) * Math.min(1, dt * 4.2)
      const targetPitch = this.driving ? expoCurve(this.pitch, 0.28) : 0
      const targetRudder = this.driving ? expoCurve(this.rudder, 0.25) : 0
      this.smoothPitch += (targetPitch - this.smoothPitch) * Math.min(1, dt * 8.5)
      this.smoothRudder += (targetRudder - this.smoothRudder) * Math.min(1, dt * 7.0)
      const air = b.vectorToLocalFrame(b.velocity.vsub(wind))
      const data = flight(
        b,
        this.car!,
        c,
        air,
        this.propSpool,
        -this.steer,
        this.smoothPitch,
        this.smoothRudder,
        brake,
      )
      this.airspeed = data.airspeed
      this.stall = data.stall
    } else if (c.kind === 'boat' || c.kind === 'ship') {
      if (c.kind === 'ship') {
        this.engineOrder = brake ? 0 : cap(this.engineOrder + gas * dt * 0.37)
        this.throttle += (this.engineOrder - this.throttle) * Math.min(1, dt * 0.75)
      } else this.throttle += (gas - this.throttle) * Math.min(1, dt * 2.9)
      if (this.land.sea)
        marine(
          b,
          this.land.sea,
          c,
          this.time,
          this.throttle,
          this.steer,
          brake,
          wind,
          gravity,
          this.land,
          this.bands,
          seaState(wind.length(), s?.storm ?? 0),
        )
    } else {
      const pedalRate = gas ? 7.8 : 11
      this.throttle += (gas - this.throttle) * Math.min(1, dt * pedalRate)
      if (!gas && Math.abs(this.throttle) < 0.01) this.throttle = 0
      const traction = 1 - 0.31 * (s?.rain ?? 0) - 0.61 * (s?.snow ?? 0)
      this.transmission.update(
        this.car!,
        c,
        -b.vectorToLocalFrame(b.velocity).z,
        this.throttle,
        this.steer,
        brake,
        traction,
        dt,
      )
    }
    const { x: px, y, z } = b.position
    if (
      Math.max(Math.abs(px), Math.abs(z)) > landLimit(this.land) ||
      y < -450 ||
      y > 480 ||
      !Number.isFinite(px + y + z)
    )
      this.reset()
  }
}
