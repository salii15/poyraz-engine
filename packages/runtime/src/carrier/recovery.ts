// Ship-relative coordinates in metres. Forward is -Z. Each leg stores arc length.
export const runway = { x: -7, gate: 780, touchdown: 115, halfWidth: 7, hook: 6.8 }
export const wires = [104, 91, 78, 65]
const wrap = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
export type Leg = { length: number; curvature: number }
type Pose = { x: number; z: number; heading: number }

// Connect two circles with their external tangent. Both turns use the same sense.
export function inbound(p: Pose, radius: number) {
  function path(sign: number) {
    const r = radius * sign
    const dx = runway.x + r - (p.x + r * Math.cos(p.heading))
    const dz = runway.gate - (p.z + r * Math.sin(p.heading))
    const direct = Math.atan2(dx, -dz)
    const legs: Leg[] = [
      { length: radius * wrap(sign * (direct - p.heading)), curvature: 1 / r },
      { length: Math.hypot(dx, dz), curvature: 0 },
      { length: radius * wrap(-sign * direct), curvature: 1 / r },
    ]
    return { legs, length: legs.reduce((v, l) => v + l.length, 0) }
  }
  const left = path(-1),
    right = path(1)
  return left.length < right.length ? left : right
}
export function follow(p: Pose, legs: Leg[], distance: number) {
  while (legs.length && distance > 0) {
    const l = legs[0]!,
      d = Math.min(l.length, distance)
    const next = p.heading + d * l.curvature
    if (l.curvature) {
      p.x += (Math.cos(p.heading) - Math.cos(next)) / l.curvature
      p.z += (Math.sin(p.heading) - Math.sin(next)) / l.curvature
    } else {
      p.x += Math.sin(p.heading) * d
      p.z -= Math.cos(p.heading) * d
    }
    p.heading = Math.atan2(Math.sin(next), Math.cos(next))
    distance -= d
    l.length -= d
    if (l.length < 1e-6) legs.shift()
  }
  return distance
}
export const slope = (z: number) => Math.max(0, (z - runway.touchdown) * 0.062)
export function cableCrossing(before: number, after: number, x: number) {
  if (Math.abs(x - runway.x) > runway.halfWidth) return 0
  return 1 + wires.findIndex((z) => before + runway.hook >= z && after + runway.hook <= z)
}
