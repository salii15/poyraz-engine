import { z } from 'zod'
export const modes = {
  clear: 'Açık',
  cloudy: 'Kapalı',
  rain: 'Yağmur',
  storm: 'Fırtına',
  snow: 'Kar',
  auto: 'Değişken',
}
export const climateSchema = z.strictObject({
  mode: z.enum(['clear', 'cloudy', 'rain', 'storm', 'snow', 'auto']),
  cover: z.number().min(0).max(1).optional(),
  haze: z.number().min(0).max(1).optional(),
  moon: z.number().min(0).max(1).optional(),
  lightning: z.boolean().optional(),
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
const fronts = ['clear', 'cloudy', 'rain', 'cloudy', 'snow', 'cloudy', 'storm', 'rain'] as const
export function conditions(c: Climate, t: number) {
  const hour = (c.hour + (c.minutes ? (t * 0.4) / c.minutes : 0)) % 24
  const phase = t / c.interval,
    i = Math.floor(phase)
  const a = c.mode === 'auto' ? fronts[i % fronts.length] : c.mode,
    b = c.mode === 'auto' ? fronts[(i + 1) % fronts.length] : c.mode
  const f = Math.max(0, (phase - i) * 2 - 1),
    blend = f * f * (3 - 2 * f)
  const weight = (kind: (typeof fronts)[number]) =>
    Number(a === kind) * (1 - blend) + Number(b === kind) * blend
  const theta = (c.bearing * Math.PI) / 180
  const storm = weight('storm')
  const speed =
    (c.wind + storm * (8 + 4 * Math.sin(t * 0.48))) *
    (0.91 + 0.14 * Math.sin(t * 0.73) + 0.09 * Math.sin(t * 1.27))
  return {
    hour,
    storm,
    clouds: c.cover ?? 1 - weight('clear') - 0.23 * weight('cloudy'),
    rain: c.strength * (weight('rain') + storm),
    snow: c.strength * weight('snow'),
    windX: speed * Math.sin(theta),
    windZ: -speed * Math.cos(theta),
  }
}
export const particleBudget = (low: boolean) => (low ? 640 : 3200)

// A shared deterministic strike clock lets the visual flash and delayed sound
// survive frame drops, engine pauses and native WebView suspension.
export function strike(t: number) {
  const id = Math.floor(t / 12)
  const seed = (Math.sin(17.9 * id + 1) + 1) * 0.5
  const distance = 390 + seed * 890
  const age = t - id * 12 - 1.7 - seed * 3
  const delay = distance / 343
  return {
    id,
    age,
    delay,
    azimuth: 0.69 * Math.cos(id * 71 + 1.2),
    flash: age >= 0 ? Math.exp(-age * 6.9) : 0,
    rumble: age >= delay ? Math.exp(-(age - delay) * 0.79) : 0,
  }
}
export const skies = {
  sunrise: { name: 'Şafak', mode: 'clear', hour: 6.35, wind: 2, minutes: 0, haze: 0.32, moon: 1 },
  moonlight: {
    name: 'Ay ışığı',
    mode: 'clear',
    hour: 22,
    wind: 2,
    minutes: 0,
    haze: 0.08,
    moon: 0.86,
  },
  blizzard: { name: 'Tipi', mode: 'snow', hour: 10, minutes: 0, wind: 20, haze: 0.96, strength: 1 },
  squall: {
    name: 'Sağanak',
    mode: 'storm',
    hour: 17,
    minutes: 0,
    wind: 11,
    haze: 0.64,
    strength: 0.97,
  },
} as const
