import type { Entity, Level } from './format.ts'

export function fixed(e: Entity, level: Level) {
  return (
    e.visible &&
    e.kind !== 'hero' &&
    !e.spin &&
    !e.graph &&
    e.shadow !== 'off' &&
    !['collect', 'hurt', 'speed'].includes(e.rule) &&
    e.body?.mode !== 'dynamic' &&
    (e.material?.opacity ?? 1) > 0.9 &&
    !level.models?.find((m) => m.id === e.model)?.clips?.length
  )
}

export function lightingKey(level: Level) {
  const objects = level.entities
    .filter((e) => fixed(e, level))
    .map((e) => [e.id, e.kind, e.model, e.x, e.y, e.z, e.yaw, e.scale])
  const text = JSON.stringify([
    1,
    level.light,
    level.theme,
    !!level.coast,
    !!level.coast?.vehicle,
    objects,
  ])
  let key = 2166136261
  for (let i = 0; i < text.length; i++) key = Math.imul(key ^ text.charCodeAt(i), 16777619)
  return (key >>> 0).toString(16)
}
export function baked(level: Level) {
  return level.bake?.enabled && lightingKey(level) === level.bake.key ? level.bake : undefined
}
