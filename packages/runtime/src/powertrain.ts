import { RaycastVehicle, Vec3, type Body, type World } from 'cannon-es'
import { axles } from './vehicle.ts'
import type { RigConfig } from './rigConfig.ts'
export const gearPoints = [
  [0, -1.85],
  [-1.12, 0.6],
  [1.12, 0.6],
] as const
export function suspension(world: World, body: Body, plane: boolean) {
  const car = new RaycastVehicle({
    chassisBody: body,
    indexRightAxis: 0,
    indexUpAxis: 1,
    indexForwardAxis: 2,
  })
  for (const [x, z] of plane ? gearPoints : axles)
    car.addWheel({
      chassisConnectionPointLocal: new Vec3(x, plane ? -0.52 : 0.03, z),
      axleLocal: new Vec3(1, 0, 0),
      directionLocal: new Vec3(0, -1, 0),
      radius: plane ? 0.24 : 0.43,
      suspensionRestLength: plane ? 0.45 : 0.42,
      suspensionStiffness: plane ? 65 : 39,
      dampingCompression: 4.5,
      dampingRelaxation: 5.1,
      maxSuspensionTravel: 0.24,
      maxSuspensionForce: 50000,
      frictionSlip: 2,
      rollInfluence: 0.17,
    })
  car.addToWorld(world)
  return car
}
const gearbox = [3.8, 2.32, 1.54, 1.13, 0.87, 0.68]
export class Transmission {
  gear = 1
  rpm = 800
  update(
    car: RaycastVehicle,
    c: RigConfig,
    forward: number,
    gas: number,
    steer: number,
    brake: boolean,
    traction: number,
  ) {
    const revs = (Math.abs(forward) * 60 * 3.95) / (2 * Math.PI * 0.43)
    const opposing = Math.abs(forward) > 0.55 && gas * forward < 0
    if (Math.abs(forward) < 0.6 && gas) this.gear = gas < 0 ? -1 : 1
    const rpm = revs * (gearbox[this.gear - 1] ?? 3.6)
    if (this.gear > 0) {
      if (rpm > 4150 && this.gear < 6) this.gear++
      else if (rpm < 1710 && this.gear > 1) this.gear--
    }
    const ratio = gearbox[this.gear - 1] ?? 3.6
    this.rpm = Math.round(Math.max(800, revs * ratio))
    const torque = c.kw * 2.53 * Math.max(0.38, 1 - 0.34 * ((this.rpm - 2450) / 1950) ** 2)
    const drive = (torque * ratio * 3.95 * 0.87) / 0.43
    const force = brake || opposing || this.rpm > 4950 ? 0 : gas * drive
    const drag = forward * Math.abs(forward) * 0.67
    car.chassisBody.applyLocalForce(new Vec3(0, 0, drag))
    for (const [i, w] of car.wheelInfos.entries()) {
      w.frictionSlip = 2.75 * traction * c.grip
      car.setSteeringValue(i < 2 ? (steer * 0.55) / (1 + 0.0045 * forward ** 2) : 0, i)
      car.applyEngineForce(force * (i < 2 ? 0.215 : 0.285), i)
      // Cannon limits braking impulse per wheel per fixed step.
      car.setBrake(brake || opposing ? c.mass * 0.017 * traction : gas ? 0 : c.mass * 0.00115, i)
    }
  }
}
