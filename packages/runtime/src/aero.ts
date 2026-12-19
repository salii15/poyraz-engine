import { Vec3, type Body, type RaycastVehicle } from 'cannon-es'
import type { RigConfig } from './rigConfig.ts'
export function polar(angle: number) {
  const a = Math.abs(angle)
  const separated = Math.min(1, Math.max(0, (a - 0.255) / 0.23))
  const cl = Math.max(-1.28, Math.min(1.48, 0.31 + 4.75 * angle)) * (1 - 0.79 * separated)
  return { cl, cd: 0.031 + 0.054 * cl * cl + 1.21 * Math.sin(angle) ** 2, stall: a > 0.29 }
}
export function flight(
  body: Body,
  car: RaycastVehicle,
  c: RigConfig,
  air: Vec3,
  throttle: number,
  roll: number,
  pitch: number,
  yaw: number,
  brake: boolean,
) {
  // Body coordinates: forward -Z, lift perpendicular to the relative flow in the YZ plane.
  const forward = -air.z,
    speed = Math.hypot(forward, air.y)
  const alpha = Math.atan2(-air.y, Math.max(0.1, forward))
  const { cl, cd, stall } = polar(alpha)
  const rho = 1.225 * Math.exp(-Math.max(0, body.position.y) / 8500)
  const q = 0.5 * rho * speed * speed
  const lift = forward > 0 ? q * c.area * cl : 0,
    drag = q * c.area * cd
  const thrust = (throttle * c.kw * 790) / Math.max(31, forward)
  const divisor = Math.max(1, speed)
  const side = -air.x * (52 + 7 * Math.abs(air.x) + 3 * Math.abs(forward))
  body.applyLocalForce(
    new Vec3(
      side,
      (lift * forward - drag * air.y) / divisor,
      (lift * air.y + drag * forward) / divisor - thrust,
    ),
  )
  const rates = body.vectorToLocalFrame(body.angularVelocity)
  const authority = Math.min(2400, q) * c.area
  const beta = Math.atan2(air.x, Math.max(3, forward))
  const torque = new Vec3(
    authority * (pitch * 0.35 - alpha * 1.43 - 0.62 * rates.x),
    authority * (-yaw * 0.22 - beta * 0.68 - 0.52 * rates.y),
    authority * (-roll * 0.41 - 0.43 * rates.z + beta * 0.2),
  )
  body.applyTorque(body.vectorToWorldFrame(torque))
  for (let i = 0; i < 3; i++) {
    car.setSteeringValue(i === 0 ? (-yaw * 0.38 - roll * 0.18) / (1 + 0.012 * forward ** 2) : 0, i)
    car.setBrake(brake ? c.mass * 0.026 : 0.18, i)
  }
  return { stall: stall && speed > 12, airspeed: Math.round(air.length() * 3.6) }
}
