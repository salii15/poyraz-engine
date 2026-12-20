import { z } from 'zod'

export const xrSchema = z.strictObject({
  enabled: z.boolean(),
  vr: z.boolean(),
  ar: z.boolean(),
  referenceSpace: z.enum(['local-floor', 'local', 'bounded-floor']),
  locomotion: z.enum(['smooth', 'teleport', 'both']),
  worldScale: z.number().min(0.05).max(2),
  arPassthrough: z.boolean(),
  arHitTest: z.boolean(),
  handTracking: z.boolean(),
  comfortTurn: z.boolean(),
  eyeHeight: z.number().min(0.5).max(2.5),
})

export type XRSettings = z.infer<typeof xrSchema>

export const defaultXR: XRSettings = {
  enabled: false,
  vr: true,
  ar: true,
  referenceSpace: 'local-floor',
  locomotion: 'both',
  worldScale: 1,
  arPassthrough: true,
  arHitTest: true,
  handTracking: true,
  comfortTurn: true,
  eyeHeight: 1.6,
}

export const vrRoomScaleXR: XRSettings = {
  ...defaultXR,
  enabled: true,
  vr: true,
  ar: true,
  worldScale: 1,
  referenceSpace: 'local-floor',
  locomotion: 'both',
}

export const arTabletopXR: XRSettings = {
  ...defaultXR,
  enabled: true,
  vr: true,
  ar: true,
  worldScale: 0.25,
  referenceSpace: 'local-floor',
  locomotion: 'teleport',
  arPassthrough: true,
  arHitTest: true,
  handTracking: true,
}
