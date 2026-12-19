import { z } from 'zod'
export const rigs = {
  truck: 'Kara · 4×4',
  plane: 'Hava · Tek motorlu uçak',
  boat: 'Deniz · Motorlu tekne',
}
export const rigSchema = z.strictObject({
  kind: z.enum(['truck', 'plane', 'boat']),
  mass: z.number().min(650).max(3600),
  kw: z.number().min(35).max(300),
  yaw: z.number().min(-180).max(180),
  seated: z.boolean(),
  grip: z.number().min(0.4).max(1.6),
  area: z.number().min(10).max(28),
  beam: z.number().min(1.8).max(3.2),
})
export type RigConfig = z.infer<typeof rigSchema>
export type RigKind = RigConfig['kind']
export function rigDefaults(kind: RigKind): RigConfig {
  return {
    kind,
    mass: { plane: 980, truck: 1760, boat: 1550 }[kind],
    kw: { truck: 143, plane: 132, boat: 175 }[kind],
    yaw: 0,
    seated: true,
    grip: 1,
    area: 16.2,
    beam: 2.4,
  }
}
