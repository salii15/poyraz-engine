import { z } from 'zod'

export const profiles = {
  auto: 'Otomatik',
  battery: 'Tasarruf',
  balanced: 'Dengeli',
  cinema: 'Sinematik',
}
export const environments = {
  scene: 'Sahne',
  studio: 'Stüdyo',
  dusk: 'Kızıl ufuk',
  custom: 'HDR dosyası',
}
const range = (a: number, b: number) => z.number().min(a).max(b)
export const graphicsSchema = z.strictObject({
  profile: z.enum(['auto', 'battery', 'balanced', 'cinema']).default('auto'),
  environment: z.enum(['scene', 'studio', 'dusk', 'custom']).default('scene'),
  environmentPower: range(0, 3).default(0.65),
  rotation: range(-180, 180).default(0),
  backdrop: z.boolean().default(false),
  exposure: range(0.3, 2.5).default(1),
})
export type Graphics = z.infer<typeof graphicsSchema>
export const defaultGraphics = graphicsSchema.parse({})
export function budget(g: Graphics, mobile: boolean) {
  const profile = g.profile === 'auto' ? (mobile ? 'battery' : 'balanced') : g.profile
  const low = profile === 'battery',
    high = profile === 'cinema'
  return {
    profile,
    low,
    high,
    pixels: Math.min(mobile ? 1200000 : 3600000, low ? 720000 : high ? 3600000 : 1800000),
    hdrWidth: low ? 512 : high && !mobile ? 2048 : 1024,
  }
}
