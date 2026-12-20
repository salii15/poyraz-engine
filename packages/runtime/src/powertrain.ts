import { RaycastVehicle, Vec3, type Body, type World } from 'cannon-es'
import { axles } from './vehicle.ts'
import type { RigConfig } from './rigConfig.ts'

export const gearPoints = [
  [0, -1.85],
  [-1.12, 0.6],
  [1.12, 0.6],
] as const

/**
 * Computes realistic Ackermann front wheel steering angles so the inner wheel
 * follows a tighter turning radius than the outer wheel, reducing tire scrub.
 */
export function ackermannAngles(
  steerRad: number,
  wheelbase = 2.77,
  trackWidth = 1.88,
): [number, number] {
  if (Math.abs(steerRad) < 1e-4) return [0, 0]
  const sign = Math.sign(steerRad)
  const abs = Math.min(0.62, Math.abs(steerRad))
  const radius = wheelbase / Math.tan(abs)
  const inner = Math.atan(wheelbase / Math.max(0.5, radius - trackWidth * 0.5))
  const outer = Math.atan(wheelbase / (radius + trackWidth * 0.5))
  // Left wheel is index 0 (-x), right wheel is index 1 (+x).
  // Positive steerRad turns left (left wheel is inner, right wheel is outer).
  return sign > 0 ? [inner, outer] : [-outer, -inner]
}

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
      rollInfluence: 0.14,
    })
  car.addToWorld(world)
  return car
}

const gearbox = [3.8, 2.32, 1.54, 1.13, 0.87, 0.68]

export class Transmission {
  gear = 1
  rpm = 800
  brakePressure = 0
  private shiftCooldown = 0
  private absPhase = 0

  update(
    car: RaycastVehicle,
    c: RigConfig,
    forward: number,
    gas: number,
    steer: number,
    brake: boolean,
    traction: number,
    dt = 1 / 60,
  ) {
    const absSpeed = Math.abs(forward)
    const revs = (absSpeed * 60 * 3.95) / (2 * Math.PI * 0.43)
    const opposing = absSpeed > 0.55 && gas * forward < 0
    if (absSpeed < 0.6 && gas) this.gear = gas < 0 ? -1 : 1

    this.shiftCooldown = Math.max(0, this.shiftCooldown - dt)
    const rawRpm = revs * (gearbox[this.gear - 1] ?? 3.6)
    if (this.gear > 0 && this.shiftCooldown <= 0) {
      if (rawRpm > 4180 && this.gear < 6) {
        this.gear++
        this.shiftCooldown = 0.24
      } else if (rawRpm < 1680 && this.gear > 1) {
        this.gear--
        this.shiftCooldown = 0.24
      }
    }

    const ratio = gearbox[this.gear - 1] ?? 3.6
    const targetRpm = Math.max(800, revs * ratio + (gas > 0 && absSpeed < 1.5 ? gas * 650 : 0))
    this.rpm = Math.round(this.rpm + (targetRpm - this.rpm) * Math.min(1, dt * 16))

    // Realistic torque curve peaking in mid-range + brief clutch torque cut during upshift
    const clutchFactor = this.shiftCooldown > 0.14 ? 0.35 : 1
    const torque =
      c.kw * 2.55 * Math.max(0.4, 1 - 0.33 * ((this.rpm - 2500) / 1950) ** 2) * clutchFactor
    const drive = (torque * ratio * 3.95 * 0.87) / 0.43
    const force = brake || opposing || this.rpm > 4980 ? 0 : gas * drive

    // Progressive hydraulic brake ramp with high-speed ABS modulation
    const wantBrake = brake || opposing
    this.brakePressure += ((wantBrake ? 1 : 0) - this.brakePressure) * Math.min(1, dt * (wantBrake ? 14 : 18))
    this.absPhase += dt * 42
    const absMod = wantBrake && absSpeed > 6 ? 0.84 + 0.16 * Math.sin(this.absPhase) : 1

    // Aerodynamic drag + subtle downforce at higher speed
    const drag = forward * absSpeed * 0.67
    const downforce = -Math.min(1800, absSpeed * absSpeed * 1.15)
    car.chassisBody.applyLocalForce(new Vec3(0, downforce, drag))

    // Anti-roll bar restoring torque from front & rear left/right suspension travel differential
    const w0 = car.wheelInfos[0]
    const w1 = car.wheelInfos[1]
    const w2 = car.wheelInfos[2]
    const w3 = car.wheelInfos[3]
    if (w0 && w1 && w2 && w3) {
      const frontDelta = w0.suspensionLength - w1.suspensionLength
      const rearDelta = w2.suspensionLength - w3.suspensionLength
      const antiRollTorque = (frontDelta + rearDelta) * c.mass * 3.2
      car.chassisBody.applyTorque(
        car.chassisBody.vectorToWorldFrame(new Vec3(0, 0, -antiRollTorque)),
      )
    }

    // Speed-sensitive Ackermann steering angles
    const centerSteer = (steer * 0.56) / (1 + 0.0048 * forward * forward)
    const [leftSteer, rightSteer] = ackermannAngles(centerSteer)

    for (const [i, w] of car.wheelInfos.entries()) {
      w.frictionSlip = 2.8 * traction * c.grip * (wantBrake && absSpeed > 6 ? 1.06 : 1)
      car.setSteeringValue(i === 0 ? leftSteer : i === 1 ? rightSteer : 0, i)
      // AWD torque split biased slightly rear (43% front / 57% rear) for balanced cornering
      car.applyEngineForce(force * (i < 2 ? 0.215 : 0.285), i)
      const engineBrake = !gas && !wantBrake ? c.mass * (0.001 + 0.00025 * ratio) : 0
      const serviceBrake = wantBrake ? c.mass * 0.0175 * traction * this.brakePressure * absMod : 0
      car.setBrake(wantBrake ? serviceBrake : engineBrake, i)
    }
  }
}
