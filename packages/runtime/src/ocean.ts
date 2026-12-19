import { z } from 'zod'
export const oceanSchema = z.strictObject({
  direction: z.number().min(0).max(360),
  length: z.number().min(8).max(90),
  foam: z.number().min(0).max(2),
  clarity: z.number().min(1).max(22),
})
export type Ocean = z.infer<typeof oceanSchema>
export const waters = {
  bay: { direction: 165, length: 12, foam: 0.68, clarity: 12 },
  shelf: { direction: 124, length: 22, foam: 1.2, clarity: 6 },
  ocean: { direction: 202, length: 44, foam: 1, clarity: 4 },
}
export function harmonics(o: Ocean) {
  return [
    [0, 1, 0.54],
    [0.59, 0.49, 0.23],
    [-0.81, 0.285, 0.11],
    [1.28, 0.159, 0.055],
  ].map(([rotation, scale, gain]) => {
    const a = (o.direction * Math.PI) / 180 + rotation!,
      k = (2 * Math.PI) / (o.length * scale!)
    return [k * Math.sin(a), -k * Math.cos(a), Math.sqrt(k * 9.81), gain!] as const
  })
}
export const seaState = (wind: number, storm: number) =>
  0.8 + Math.min(1.3, 0.035 * wind + 0.59 * storm)
// Linear wave particle motion at a submerged hull station. The vertical term
// is the time derivative of waveHeight, attenuated with depth below the surface.
export function orbitalVelocity(
  bands: ReturnType<typeof harmonics>,
  x: number,
  z: number,
  t: number,
  depth: number,
  submerged: number,
) {
  let vx = 0,
    vy = 0,
    vz = 0
  const shoal = Math.max(0.08, Math.min(1, depth * 0.29))
  for (const [kx, kz, w, a] of bands) {
    const k = (w * w) / 9.81,
      phase = kx * x + kz * z - w * t
    const scale = shoal * a * w * Math.exp(-k * Math.max(0, submerged))
    const drift = (scale * Math.sin(phase)) / k
    vx += kx * drift
    vz += kz * drift
    vy -= scale * Math.cos(phase)
  }
  return { vx, vy, vz }
}
export function waveHeight(
  bands: ReturnType<typeof harmonics>,
  x: number,
  z: number,
  t: number,
  depth: number,
) {
  let h = 0
  for (const [kx, kz, w, a] of bands) h += a * Math.sin(kx * x + kz * z - w * t)
  return h * Math.max(0.08, Math.min(1, depth * 0.29))
}
