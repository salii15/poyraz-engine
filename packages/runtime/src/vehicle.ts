import { Body, Box, RaycastVehicle, Vec3, type World } from 'cannon-es'

export const parking = { x: 1, y: 0.83, z: 3.1 }
export const axles = [
  [-0.94, -1.39],
  [0.94, -1.39],
  [-0.94, 1.38],
  [0.94, 1.38],
] as const
export class Rover {
  body = new Body({
    mass: 1450,
    shape: new Box(new Vec3(1, 0.48, 2.12)),
    position: new Vec3(parking.x, parking.y, parking.z),
    angularDamping: 0.5,
    linearDamping: 0.17,
    allowSleep: false,
    collisionFilterGroup: 2,
  })
  car = new RaycastVehicle({
    chassisBody: this.body,
    indexRightAxis: 0,
    indexUpAxis: 1,
    indexForwardAxis: 2,
  })
  driving = false
  brake = false
  steer = 0
  constructor(world: World) {
    for (const [x, z] of axles)
      this.car.addWheel({
        chassisConnectionPointLocal: new Vec3(x, 0.03, z),
        axleLocal: new Vec3(1, 0, 0),
        directionLocal: new Vec3(0, -1, 0),
        radius: 0.43,
        suspensionRestLength: 0.42,
        suspensionStiffness: 35,
        dampingCompression: 4.4,
        dampingRelaxation: 4.8,
        maxSuspensionTravel: 0.26,
        maxSuspensionForce: 39000,
        frictionSlip: 3.8,
        rollInfluence: 0.09,
      })
    this.car.addToWorld(world)
  }
  get speed() {
    return Math.round(Math.hypot(this.body.velocity.x, this.body.velocity.z) * 3.6)
  }
  near(body: Body) {
    return body.position.distanceTo(this.body.position) < 4.4
  }
  toggle(world: World, player: Body, offset: number) {
    if (this.driving) {
      if (this.speed > 3) return false
      for (const dx of [-2.05, 2.05]) {
        const pos = this.body.pointToWorldFrame(new Vec3(dx, 0, 0))
        if (pos.x < -4.5 || pos.x > 7 || Math.abs(pos.z) > 79) continue
        pos.y = offset + 0.03
        player.position.copy(pos)
        player.updateAABB()
        if (
          world.bodies.some(
            (b) => b !== this.body && b.collisionResponse && b.aabb.overlaps(player.aabb),
          )
        )
          continue
        player.velocity.setZero()
        player.aabbNeedsUpdate = true
        world.addBody(player)
        this.body.collisionFilterGroup = 2
        this.driving = this.brake = false
        return true
      }
      return false
    }
    if (!this.near(player)) return false
    world.removeBody(player)
    this.body.collisionFilterGroup = 1
    this.driving = true
    return true
  }
  input(dt: number, steer: number, gas: number) {
    const cap = (v: number) => Math.max(-1, Math.min(1, v))
    this.steer +=
      ((this.driving ? (-cap(steer) * 0.48) / (1 + this.speed * 0.024) : 0) - this.steer) *
      Math.min(1, dt * 8)
    for (let i = 0; i < 4; i++) {
      const stop = this.brake || !this.driving
      this.car.setSteeringValue(i < 2 ? this.steer : 0, i)
      this.car.applyEngineForce(stop || this.speed > 76 ? 0 : cap(gas) * 1950, i)
      this.car.setBrake(stop ? 68 : gas === 0 ? 1.8 : 0, i)
    }
  }
}
