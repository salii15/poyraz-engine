import { Vec3, type Body } from 'cannon-es'
import type { RigConfig } from './rigConfig.ts'
import type { Land } from './land.ts'
// Matches environment/sea.ts vertex displacement in world space.
export function seaSurface(sea: NonNullable<Land['sea']>, x: number, z: number, t: number) {
  return (
    sea.height +
    sea.swell * (0.18 * Math.sin(0.5 * x + t) + 0.09 * Math.cos(0.8 * x + 0.6 * z - t * 1.4))
  )
}
export function marine(
  body: Body,
  sea: NonNullable<Land['sea']>,
  c: RigConfig,
  t: number,
  gas: number,
  steer: number,
  brake: boolean,
  wind: Vec3,
  gravity: number,
) {
  let immersed = 0
  // Six hull sections. Hydrostatic pressure times waterplane area plus vertical heave damping.
  for (const z of [-2, 0, 2])
    for (const side of [-1, 1]) {
      const p = body.pointToWorldFrame(new Vec3(side * c.beam * 0.37, -0.42, z))
      const depth = seaSurface(sea, p.x, p.z, t) - p.y
      if (depth <= 0) continue
      const velocity = body.getVelocityAtWorldPoint(p, new Vec3())
      const area = c.beam * 0.48 * (z < 0 ? 0.78 : 1)
      const up = Math.max(
        0,
        Math.min(depth, 0.96) * 1025 * gravity * area - velocity.y * c.mass * 0.69,
      )
      body.applyForce(new Vec3(0, up, 0), p.vsub(body.position))
      immersed += Math.min(1, depth * 5) / 6
    }
  const v = body.vectorToLocalFrame(body.velocity)
  const thrust =
    ((brake ? Math.max(-0.6, Math.min(0.6, v.z * 0.6)) : gas) * c.kw * 580) /
    Math.max(10, Math.abs(v.z))
  const rudder =
    steer * (Math.abs(thrust) * 0.39 + Math.min(5500, 38 * v.z * v.z)) * (v.z > 1 ? -1 : 1)
  body.applyLocalForce(new Vec3(rudder * immersed, 0, -thrust * immersed), new Vec3(0, -0.16, 2.45))
  const drag = new Vec3(-v.x * (990 + 480 * Math.abs(v.x)), 0, -v.z * (90 + 29 * Math.abs(v.z)))
  body.applyLocalForce(drag.scale(immersed))
  const rates = body.vectorToLocalFrame(body.angularVelocity)
  body.applyTorque(
    body.vectorToWorldFrame(
      new Vec3(0, -rates.y * c.mass * (1.8 + Math.abs(v.z) * 0.4) * immersed, 0),
    ),
  )
  body.applyForce(wind.scale(3 * wind.length()))
}
