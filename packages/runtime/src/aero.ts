import { Vec3, type Body, type RaycastVehicle } from 'cannon-es'
import type { RigConfig } from './rigConfig.ts'
import {
  aeroPolar,
  groundEffectFactor,
  isaAtmosphere,
  type SixDofTelemetry,
} from './flight6dof.ts'

export function polar(angle: number, groundEffect = 0) {
  const sample = aeroPolar(angle, { groundEffect, aspectRatio: 6.4, oswaldEfficiency: 0.81, cd0: 0.031 })
  return { cl: sample.cl, cd: sample.cd, cm: sample.cm, stall: sample.stall }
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
  // Body coordinates: forward -Z, right +X, up +Y (full 6-DOF forces & moments)
  const forward = -air.z
  const speed = Math.hypot(forward, air.y)
  const totalSpeed = Math.hypot(air.x, air.y, air.z)
  const alpha = Math.atan2(-air.y, Math.max(0.1, forward))
  const beta = Math.atan2(air.x, Math.max(3, forward))

  const atm = isaAtmosphere(body.position.y)
  const wingspan = Math.sqrt(Math.max(4, c.area) * 6.4)
  const ge = groundEffectFactor(Math.max(0, body.position.y - 0.8), wingspan)
  const { cl, cd, cm, stall } = polar(alpha, ge)

  const q = 0.5 * atm.density * speed * speed
  const lift = forward > 0 ? q * c.area * cl : 0
  const drag = q * c.area * (cd + (brake ? 0.075 : 0))
  const densityRatio = Math.pow(atm.density / 1.225, 0.7)
  const thrust = ((throttle * c.kw * 790) / Math.max(31, forward)) * densityRatio
  const divisor = Math.max(1, speed)
  const side = -air.x * (54 + 7 * Math.abs(air.x) + 3.2 * Math.abs(forward))

  // 3 Translational axes (surge, sway, heave) in body frame
  const fx = side
  const fy = (lift * forward - drag * air.y) / divisor
  const fz = (lift * air.y + drag * forward) / divisor - thrust
  body.applyLocalForce(new Vec3(fx, fy, fz))

  // 3 Rotational axes (pitch X, yaw Y, roll Z) with adverse yaw, dihedral stability & rate damping
  const rates = body.vectorToLocalFrame(body.angularVelocity)
  const authority = Math.min(2450, q) * c.area
  const controlScale = stall && speed > 12 ? 0.55 : 1
  const torque = new Vec3(
    authority * (pitch * 0.36 * controlScale - alpha * 1.42 + cm * 0.18 - 0.64 * rates.x),
    authority * (-yaw * 0.24 - beta * 0.72 - 0.54 * rates.y - roll * 0.045), // adverse yaw
    authority * (-roll * 0.42 * controlScale - 0.45 * rates.z + beta * 0.22), // dihedral roll stability
  )
  body.applyTorque(body.vectorToWorldFrame(torque))

  for (let i = 0; i < 3; i++) {
    car.setSteeringValue(i === 0 ? (-yaw * 0.38 - roll * 0.18) / (1 + 0.012 * forward ** 2) : 0, i)
    car.setBrake(brake ? c.mass * 0.026 : 0.18, i)
  }

  const gLoad = Math.round(((fy / Math.max(1, c.mass * 9.80665)) * 10)) / 10
  const radToDeg = 180 / Math.PI
  const telemetry: SixDofTelemetry = {
    iasKnots: Math.round(totalSpeed * Math.sqrt(atm.density / 1.225) * 1.94384449),
    tasKnots: Math.round(totalSpeed * 1.94384449),
    mach: Math.round((totalSpeed / atm.speedOfSound) * 100) / 100,
    altitudeMeters: Math.round(body.position.y),
    verticalSpeedFpm: Math.round(body.velocity.y * 196.8504),
    alphaDeg: Math.round(alpha * radToDeg * 10) / 10,
    betaDeg: Math.round(beta * radToDeg * 10) / 10,
    gLoad,
    rollDeg: 0,
    pitchDeg: 0,
    yawDeg: 0,
    rollRateDegS: Math.round(-rates.z * radToDeg * 10) / 10,
    pitchRateDegS: Math.round(rates.x * radToDeg * 10) / 10,
    yawRateDegS: Math.round(-rates.y * radToDeg * 10) / 10,
    ax: Math.round((-fz / c.mass) * 100) / 100,
    ay: Math.round((fx / c.mass) * 100) / 100,
    az: Math.round((fy / c.mass) * 100) / 100,
    groundEffect: Math.round(ge * 100) / 100,
    airDensity: Math.round(atm.density * 1000) / 1000,
    stall: stall && speed > 12,
    overspeed: totalSpeed / atm.speedOfSound > 0.92,
  }

  return { stall: stall && speed > 12, airspeed: Math.round(totalSpeed * 3.6), telemetry }
}
