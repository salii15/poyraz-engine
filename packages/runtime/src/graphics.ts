import { z } from 'zod'

export const profiles = {
  auto: 'Automatic',
  battery: 'Eco',
  balanced: 'Balanced',
  cinema: 'Cinematic',
}
export const environments = {
  scene: 'Scene',
  studio: 'Studio',
  dusk: 'Crimson Horizon',
  custom: 'Custom HDR',
}
const range = (a: number, b: number) => z.number().min(a).max(b)
export const graphicsSchema = z.strictObject({
  profile: z.enum(['auto', 'battery', 'balanced', 'cinema']).default('auto'),
  environment: z.enum(['scene', 'studio', 'dusk', 'custom']).default('scene'),
  environmentPower: range(0, 3).default(0.65),
  rotation: range(-180, 180).default(0),
  backdrop: z.boolean().default(false),
  csm: z.boolean().default(false),
  cascades: range(2, 4).int().default(3),
  shadowRange: range(40, 180).default(85),
  shadowSize: z.union([z.literal(512), z.literal(1024), z.literal(2048)]).default(1024),
  ao: z.boolean().default(false),
  aoRadius: range(0.1, 4).default(0.95),
  aoStrength: range(0, 3).default(1.15),
  reflections: z.boolean().default(false),
  reflectionPower: range(0, 1).default(0.65),
  reach: range(2, 60).default(24),
  volume: z.boolean().default(false),
  density: range(0, 0.08).default(0.009),
  height: range(1, 40).default(7),
  turbulence: range(0, 1).default(0.55),
  mist: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .default('#bdd5e9'),
  bloom: z.boolean().default(false),
  bloomPower: range(0, 2).default(0.32),
  threshold: range(0.2, 3).default(0.95),
  tone: z.enum(['auto', 'aces', 'agx', 'neutral']).default('auto'),
  grading: z.boolean().default(false),
  contrast: range(0.5, 1.5).default(1.08),
  saturation: range(0, 2).default(1.1),
  warmth: range(-1, 1).default(0.12),
  vignette: range(0, 1).default(0.25),
  grain: range(0, 0.1).default(0.012),
  smoothing: z.boolean().default(false),
  exposure: range(0.3, 2.5).default(1),
})
export type Graphics = z.infer<typeof graphicsSchema>
export const defaultGraphics = graphicsSchema.parse({})
export const film: Partial<Graphics> = {
  environment: 'dusk',
  environmentPower: 0.48,
  ao: true,
  csm: true,
  reflections: true,
  volume: true,
  bloom: true,
  grading: true,
  smoothing: true,
  tone: 'aces',
}
export function budget(g: Graphics, mobile: boolean) {
  const profile = g.profile === 'auto' ? (mobile ? 'battery' : 'balanced') : g.profile
  const low = profile === 'battery',
    high = profile === 'cinema'
  return {
    profile,
    low,
    high,
    cascades: g.csm && !low ? Math.min(g.cascades, mobile ? 2 : high ? 4 : 3) : 0,
    shadowSize: Math.min(g.shadowSize, mobile ? 512 : high ? 2048 : 1024),
    scale: low ? 0.33 : high && !mobile ? 0.75 : 0.5,
    aoSamples: g.ao ? (low ? 5 : high && !mobile ? 16 : 9) : 0,
    reflectionSteps: g.reflections && !low ? (mobile ? 12 : high ? 36 : 22) : 0,
    fogSteps: g.volume ? (low ? 4 : high && !mobile ? 14 : 8) : 0,
    bloomScale: low ? 0.125 : 0.25,
    pixels: Math.min(mobile ? 1200000 : 3600000, low ? 720000 : high ? 3600000 : 1800000),
    hdrWidth: low ? 512 : high && !mobile ? 2048 : 1024,
  }
}
