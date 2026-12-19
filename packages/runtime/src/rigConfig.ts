import { z } from 'zod'
export const rigs = {
  truck: 'Kara · 4×4',
  plane: 'Hava · Tek motorlu uçak',
  ship: 'Deniz · Kılavuz gemisi',
  boat: 'Deniz · Motorlu tekne',
}
export const rigSchema = z
  .strictObject({
    kind: z.enum(['truck', 'plane', 'boat', 'ship']),
    mass: z.number().min(650).max(90000),
    kw: z.number().min(35).max(2200),
    yaw: z.number().min(-180).max(180),
    seated: z.boolean(),
    grip: z.number().min(0.4).max(1.6),
    area: z.number().min(10).max(28),
    beam: z.number().min(1.8).max(6.4),
  })
  .refine((c) =>
    c.kind === 'ship'
      ? c.mass >= 35000 && c.beam >= 4.6 && c.kw >= 450 && c.seated
      : c.mass <= 3600 && c.kw <= 300 && c.beam <= 3.2,
  )
export type RigConfig = z.infer<typeof rigSchema>
export type RigKind = RigConfig['kind']
export function rigDefaults(kind: RigKind): RigConfig {
  return {
    kind,
    mass: { plane: 980, truck: 1760, boat: 1550, ship: 56000 }[kind],
    kw: { truck: 143, plane: 132, boat: 175, ship: 1200 }[kind],
    yaw: 0,
    seated: true,
    grip: 1,
    area: 16.2,
    beam: kind === 'ship' ? 5.4 : 2.4,
  }
}
