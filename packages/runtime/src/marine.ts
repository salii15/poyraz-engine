import { Vec3, type Body } from 'cannon-es'
import type { RigConfig } from './rigConfig.ts'
import { orbitalVelocity, waveHeight, type harmonics } from './ocean.ts'
import { elevation, type Land } from './land.ts'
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
  land: Land,
  bands: ReturnType<typeof harmonics> | undefined,
  strength: number,
) {
  let immersed = 0,
    shoal = 0
  const current = new Vec3()
  const ship = c.kind === 'ship'
  const stations = ship ? [-7.2, -3.6, 0, 3.6, 7.2] : [-2, 0, 2]
  for (const z of stations)
    for (const side of [-1, 1]) {
      const p = body.pointToWorldFrame(new Vec3(side * c.beam * 0.37, ship ? -1.46 : -0.42, z))
      const bed = bands ? sea.height - elevation(land, p.x, p.z) : 80
      const depth =
        (bands
          ? sea.height + sea.swell * strength * waveHeight(bands, p.x, p.z, t, bed)
          : seaSurface(sea, p.x, p.z, t)) - p.y
      if (depth <= 0) continue
      const velocity = body.getVelocityAtWorldPoint(p, new Vec3())
      if (ship && bands) {
        const flow = orbitalVelocity(bands, p.x, p.z, t, bed, depth * 0.5)
        const k = sea.swell * strength
        velocity.y -= flow.vy * k
        current.x += flow.vx * k * 0.1
        current.z += flow.vz * k * 0.1
        shoal += Math.max(0, 1 - bed / 4) * 0.1
      }
      const area =
        c.beam *
        (ship ? 1.47 : 0.48) *
        (ship ? (z < -6 ? 0.57 : z < 0 ? 0.89 : 1) : z < 0 ? 0.78 : 1)
      const up = Math.max(
        0,
        Math.min(depth, ship ? 2.85 : 0.96) * 1025 * gravity * area -
          velocity.y * c.mass * (ship ? 0.39 : 0.69),
      )
      body.applyForce(new Vec3(0, up, 0), p.vsub(body.position))
      immersed += Math.min(1, depth * (ship ? 1.7 : 5)) / (2 * stations.length)
    }
  const v = body.vectorToLocalFrame(body.velocity)
  if (ship) {
    const water = body.vectorToLocalFrame(current)
    v.vsub(water, v)
    // Displacement hull with lateral drag at bow and stern and prop wash over the rudder.
    const order = brake ? Math.max(-0.68, Math.min(0.68, v.z * 0.23)) : gas
    const thrust = (order * c.kw * 535) / Math.max(7, Math.abs(v.z))
    const rudder =
      steer * (Math.abs(thrust) * 0.19 + Math.min(82000, 620 * v.z * v.z)) * (v.z > 0.4 ? -1 : 1)
    const yaw = body.vectorToLocalFrame(body.angularVelocity).y
    for (const z of [-5, 5]) {
      const slip = v.x + yaw * z
      body.applyLocalForce(
        new Vec3(-slip * (16200 + 4100 * Math.abs(slip)) * immersed, 0, 0),
        new Vec3(0, -0.33, z),
      )
    }
    body.applyLocalForce(
      new Vec3(rudder * immersed, 0, -thrust * immersed),
      new Vec3(0, -0.86, 7.8),
    )
    body.applyLocalForce(
      new Vec3(0, 0, -v.z * (1550 + 475 * Math.abs(v.z)) * immersed * (1 + shoal * 1.65)),
    )
    // Project apparent wind on the wheelhouse sides and the smaller frontal area.
    const air = body.vectorToLocalFrame(wind.vsub(body.velocity))
    body.applyLocalForce(
      new Vec3(24 * air.x * Math.abs(air.x), 0, 9 * air.z * Math.abs(air.z)),
      new Vec3(0, 2.3, -1.25),
    )
    // Speed-dependent squat when clearance decreases.
    body.applyLocalForce(
      new Vec3(0, -shoal * Math.min(0.14, 0.0012 * v.z * v.z) * gravity * c.mass, 0),
    )
    return
  }
  const thrust =
    ((brake ? Math.max(-0.6, Math.min(0.6, v.z * 0.6)) : gas) * c.kw * 580) /
    Math.max(10, Math.abs(v.z))
  const rudder =
    steer * (Math.abs(thrust) * 0.39 + Math.min(5500, 38 * v.z * v.z)) * (v.z > 1 ? -1 : 1)
  body.applyLocalForce(new Vec3(rudder * immersed, 0, -thrust * immersed), new Vec3(0, -0.16, 2.45))
  const drag = new Vec3(-v.x * (990 + 480 * Math.abs(v.x)), 0, -v.z * (90 + 29 * Math.abs(v.z)))
  body.applyLocalForce(drag.scale(immersed))
  const rates = body.vectorToLocalFrame(body.angularVelocity)
  // Realistic inward turn heel + roll/yaw hydrodynamic damping on planing boats
  const turnHeel = steer * Math.min(1, Math.abs(v.z) / 14) * c.mass * 1.45 * immersed
  body.applyTorque(
    body.vectorToWorldFrame(
      new Vec3(
        -rates.x * c.mass * 0.65 * immersed,
        -rates.y * c.mass * (1.8 + Math.abs(v.z) * 0.4) * immersed,
        turnHeel - rates.z * c.mass * 1.15 * immersed,
      ),
    ),
  )
  body.applyForce(wind.scale(3 * wind.length()))
}
