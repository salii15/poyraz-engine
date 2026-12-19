import { z } from 'zod'
import { conditions, strike, type Climate } from './climate.ts'
import type { RigKind } from './rigConfig.ts'
export const channels = {
  master: 'Ana ses',
  wind: 'Rüzgâr',
  weather: 'Yağmur ve kar',
  thunder: 'Gök gürültüsü',
  surf: 'Dalga ve kıyı',
  nature: 'Doğa',
  engine: 'Motor',
  signals: 'Bildirimler',
}
const volume = z.number().min(0).max(1)
export const audioSchema = z.strictObject({
  master: volume,
  wind: volume,
  weather: volume,
  thunder: volume,
  surf: volume,
  nature: volume,
  engine: volume,
  signals: volume,
})
export type Mix = z.infer<typeof audioSchema>
export const mixes = {
  balanced: {
    master: 0.68,
    wind: 0.62,
    weather: 0.68,
    thunder: 0.78,
    surf: 0.78,
    nature: 0.65,
    engine: 0.72,
    signals: 0.6,
  },
  cabin: {
    master: 0.57,
    wind: 0.28,
    weather: 0.32,
    thunder: 0.52,
    surf: 0.36,
    nature: 0.24,
    engine: 0.88,
    signals: 0.8,
  },
  wild: {
    master: 0.75,
    wind: 0.87,
    weather: 0.76,
    thunder: 0.78,
    surf: 0.96,
    nature: 1,
    engine: 0.33,
    signals: 0.5,
  },
} satisfies Record<string, Mix>
export type Listening = {
  climate?: Climate
  night?: boolean
  sea: number
  depth: number
  motor?: RigKind
  power: number
  speed: number
  rpm: number
  inside: boolean
  score: number
  health: number
}
export function soundState(input: Listening, m: Mix, t: number) {
  const c = input.climate && conditions(input.climate, t)
  const gust = c ? Math.hypot(c.windX, c.windZ) : 1.3,
    rain = c?.rain ?? 0,
    snow = c?.snow ?? 0,
    storm = c?.storm ?? 0
  const night = c ? Math.cos((c.hour * Math.PI) / 12) > 0.04 : input.night
  const water = input.sea > 0,
    shore = water ? Math.max(0, 1 - Math.abs(input.depth) / 9) : 0
  const roll = 0.68 + 0.2 * Math.sin(t * 1.55) + 0.12 * Math.sin(t * 2.43)
  const power = Math.abs(input.power)
  const rate =
    input.motor === 'truck'
      ? input.rpm / 18
      : input.motor === 'ship'
        ? 32 + power * 45
        : input.motor === 'plane'
          ? 47 + power * 77
          : 51 + power * 80
  const thunder = strike(t)
  return {
    name: input.inside
      ? 'Kabin'
      : storm > 0.25
        ? 'Fırtına'
        : snow > 0.1
          ? 'Kar'
          : rain > 0.1
            ? 'Yağmur'
            : shore > 0.5
              ? 'Kıyı'
              : water
                ? 'Açık deniz'
                : night
                  ? 'Gece'
                  : 'Gündüz',
    master: m.master,
    cutoff: input.inside ? 1040 : 17500 - 10500 * snow,
    wind: m.wind * Math.min(1, (gust + input.speed * 0.027) / 22) * (0.92 + 0.08 * Math.sin(t * 3)),
    rain: m.weather * rain,
    snow: m.weather * snow,
    rumble: m.thunder * storm * thunder.rumble,
    pan: thunder.azimuth,
    surf:
      m.surf *
      (water
        ? Math.min(1, (input.sea * 0.18 + 0.61 * shore + storm * 0.51 + input.speed * 0.005) * roll)
        : 0),
    night,
    nature: m.nature * (water ? 0.2 : 1) * (1 - rain) * (1 - snow) * (input.inside ? 0.12 : 1),
    engine: input.motor ? m.engine * (0.29 + power * 0.71) : 0,
    rate,
    signals: m.signals,
  }
}
