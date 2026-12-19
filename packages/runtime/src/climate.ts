import { z } from 'zod'
export const modes = {
  clear: 'Açık',
  cloudy: 'Kapalı',
  rain: 'Yağmur',
  snow: 'Kar',
  auto: 'Değişken',
}
export const climateSchema = z.strictObject({
  mode: z.enum(['clear', 'cloudy', 'rain', 'snow', 'auto']),
  hour: z.number().min(0).max(24),
  minutes: z.number().min(0).max(180),
  wind: z.number().min(0).max(24),
  bearing: z.number().min(0).max(360),
  strength: z.number().min(0).max(1),
  interval: z.number().min(10).max(600),
})
export type Climate = z.infer<typeof climateSchema>
export const climateDefault: Climate = {
  mode: 'auto',
  hour: 8,
  minutes: 8,
  wind: 4,
  bearing: 70,
  strength: 0.85,
  interval: 60,
}
const fronts = ['clear', 'cloudy', 'rain', 'cloudy', 'snow', 'cloudy'] as const
export function conditions(c: Climate, t: number) {
  const hour = (c.hour + (c.minutes ? (t * 0.4) / c.minutes : 0)) % 24
  const phase = t / c.interval,
    i = Math.floor(phase)
  const a = c.mode === 'auto' ? fronts[i % 6] : c.mode,
    b = c.mode === 'auto' ? fronts[(i + 1) % 6] : c.mode
  const f = Math.max(0, (phase - i) * 2 - 1),
    blend = f * f * (3 - 2 * f)
  const weight = (kind: (typeof fronts)[number]) =>
    Number(a === kind) * (1 - blend) + Number(b === kind) * blend
  const theta = (c.bearing * Math.PI) / 180
  const speed = c.wind * (0.91 + 0.14 * Math.sin(t * 0.73) + 0.09 * Math.sin(t * 1.27))
  return {
    hour,
    storm: 0,
    clouds: 1 - weight('clear') - 0.23 * weight('cloudy'),
    rain: c.strength * weight('rain'),
    snow: c.strength * weight('snow'),
    windX: speed * Math.sin(theta),
    windZ: -speed * Math.cos(theta),
  }
}
export const particleBudget = (low: boolean) => (low ? 640 : 3200)
