import type { Entity, ModelData } from './format.ts'
export const states = { idle: 'Idle', walk: 'Walk', run: 'Run', airborne: 'Jump' }
export type State = keyof typeof states
export type Motion = NonNullable<Entity['motion']>
export function autoMotion(clips: ModelData['clips'] = []): Motion {
  const find = (regex: RegExp, fallback: number) => {
    const i = clips.findIndex((c) => regex.test(c.name))
    return i < 0 ? fallback : i
  }
  const idle = find(/idle|stand/i, 0)
  const walk = find(/walk/i, idle)
  return {
    idle,
    walk,
    run: find(/run|sprint|jog/i, walk),
    airborne: find(/jump|leap/i, idle),
  }
}

export function promote(level: import('./format.ts').Level, e: Entity) {
  const prior = level.entities.find((o) => o.kind === 'hero')!
  const hero: Entity = {
    ...prior,
    name: e.name,
    model: e.model,
    motion: { ...autoMotion(level.models?.find((m) => m.id === e.model)?.clips), ...e.motion },
    color: e.color,
    material: e.material,
    scale: e.scale,
    visible: true,
  }
  const entities = level.entities.filter((o) => o !== e).map((o) => (o === prior ? hero : o))
  return {
    ...level,
    entities,
    models: level.models?.filter((m) => entities.some((o) => o.model === m.id)),
  }
}
