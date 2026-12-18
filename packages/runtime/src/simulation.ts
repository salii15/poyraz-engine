import type { Level, Entity } from './format'
export type Status = 'playing' | 'won' | 'lost'
export class Round {
  x: number
  z: number
  heading: number
  score = 0
  taken = new Set<string>()
  boosted = 0
  status: Status = 'playing'
  locked = false
  level: Level
  constructor(level: Level) {
    this.level = level
    const hero = level.entities.find((e) => e.kind === 'hero')!
    this.x = hero.x
    this.z = hero.z
    this.heading = (hero.yaw * Math.PI) / 180
  }
  private range(e: Entity) {
    return (
      (e.kind === 'gate' ? 1.24 : e.kind === 'fence' ? 1.04 : e.kind === 'pine' ? 0.52 : 0.66) *
        e.scale +
      0.32
    )
  }
  step(dt: number, dx: number, dz: number) {
    if (this.status !== 'playing') return
    const len = Math.hypot(dx, dz)
    const move = (dt * this.level.speed * (this.boosted > 0 ? 1.6 : 1)) / Math.max(1, len)
    this.boosted = Math.max(0, this.boosted - dt)
    if (len > 0.01) this.heading = Math.atan2(dx, dz)
    const clamp = (v: number) => Math.min(8, Math.max(-8, v))
    const can = (x: number, z: number) =>
      !this.level.entities.some((e) => {
        if (!e.visible || e.kind === 'hero' || e.rule !== 'block') return false
        const d = Math.hypot(x - e.x, z - e.z)
        return d < this.range(e) && d < Math.hypot(this.x - e.x, this.z - e.z)
      })
    const x = clamp(this.x + dx * move),
      z = clamp(this.z + dz * move)
    if (can(x, this.z)) this.x = x
    if (can(this.x, z)) this.z = z
    this.locked = false
    for (const e of this.level.entities) {
      if (
        !e.visible ||
        e.kind === 'hero' ||
        this.taken.has(e.id) ||
        Math.hypot(this.x - e.x, this.z - e.z) > this.range(e)
      )
        continue
      switch (e.rule) {
        case 'collect':
          this.score += e.points
          this.taken.add(e.id)
          break
        case 'speed':
          this.boosted = 5
          this.taken.add(e.id)
          break
        case 'hurt':
          this.status = 'lost'
          return
        case 'finish':
          if (this.score >= this.level.goal) {
            this.status = 'won'
            return
          }
          this.locked = true
      }
    }
  }
}
