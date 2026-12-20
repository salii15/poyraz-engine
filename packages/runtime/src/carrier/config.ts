import { z } from 'zod'
export const carrierSchema = z.strictObject({
  start: z.enum(['deck', 'guided', 'manual']),
  camera: z.int().min(0).max(3),
  weather: z.int().min(0).max(2),
  crew: z.int().min(0).max(8),
  parked: z.int().min(0).max(13),
  panels: z.boolean(),
  exhaust: z.number().min(0).max(1.3),
  glass: z.number().min(0).max(1),
  eco: z.boolean(),
})
export type CarrierConfig = z.infer<typeof carrierSchema>
export const standard: CarrierConfig = {
  start: 'deck',
  camera: 0,
  weather: 0,
  crew: 8,
  parked: 13,
  panels: true,
  exhaust: 1,
  glass: 1,
  eco: false,
}
export const carrierPresets = {
  Deck: standard,
  'Landing School': { ...standard, start: 'guided', weather: 2, camera: 1 },
  'Storm Landing': { ...standard, start: 'manual', camera: 2, weather: 1 },
  Mobile: { ...standard, crew: 4, parked: 6, eco: true },
} satisfies Record<string, CarrierConfig>
export function carrierBudget(c: CarrierConfig, mobile: boolean) {
  const low = mobile || c.eco
  return {
    low,
    crew: Math.min(c.crew, low ? 4 : 8),
    parked: Math.min(c.parked, low ? 8 : 13),
    pixels: low ? 680000 : 2200000,
  }
}
