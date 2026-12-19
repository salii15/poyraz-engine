import { crossing } from './paths.ts'
import type { State } from './motion.ts'
import { Dynamics } from './physics.ts'
import { execute, type Op } from './graph.ts'
import type { Level, Entity } from './format'
export type Status = 'playing' | 'won' | 'lost'
export class Round {
  hero: Entity
  state: State = 'idle'
  sprintUntil = 0
  overrides = new Map<string, { clip: number; until: number }>()
  jump() {
    this.physics.jump(this.hero.motion?.jump ?? 7.6)
  }
  x: number
  z: number
  heading: number
  score = 0
  health = 100
  inventory = { gem: 0, key: 0, potion: 0 }
  private immuneUntil = 0
  private damage(n: number) {
    this.health = Math.max(0, this.health - n)
    if (!this.health) this.status = 'lost'
  }
  press(id: string, item?: keyof Round['inventory']) {
    const widget = this.level.widgets?.find((w) => w.id === id)
    if (!widget || this.status !== 'playing') return
    if (widget.kind === 'inventory') {
      if (!item || !this.inventory[item]) return
      if (item === 'potion' && !widget.graph && this.health === 100) return
      if (!widget.graph && item !== 'potion') return
      this.inventory[item]--
      if (!widget.graph) this.health = Math.min(100, this.health + 25)
    }
    if (widget.graph) this.emit({ ...this.hero, graph: widget.graph }, 'press')
  }
  taken = new Set<string>()
  boosted = 0
  status: Status = 'playing'
  locked = false
  elapsed = 0
  message = ''
  until = 0
  physics: Dynamics
  contacts = new Set<string>()
  private zone?: 'water' | 'road' | 'cave'
  private checkZone() {
    const l = this.level.land
    if (!l) return
    const s = crossing(l.paths, this.x, this.z)
    const feet = this.physics.rig?.driving
      ? this.physics.rig.body.position.y - 0.5
      : this.physics.player.body.position.y - this.physics.player.offset
    let zone: typeof this.zone
    if (s && s.edge <= 0) {
      if (s.path.kind === 'road') zone = 'road'
      else if (s.path.kind === 'cave' && feet < s.y + 3.5 && !s.outsidePortal) zone = 'cave'
      else if ((s.path.kind === 'lake' || s.path.kind === 'river') && feet <= s.y + 0.05)
        zone = 'water'
    }
    if (l.sea && feet <= l.sea.height) zone = 'water'
    if (zone === this.zone) return
    const previous = this.zone
    this.zone = zone
    for (const entity of this.level.entities) {
      if (!entity.visible || !entity.graph) continue
      if (previous) this.emit(entity, `${previous}Exit`)
      if (zone) this.emit(entity, `${zone}Enter`)
    }
  }
  private emit(e: Entity, event: Op, previous = 0) {
    if (!e.graph || this.status !== 'playing' || this.taken.has(e.id)) return
    execute(
      e.graph,
      event,
      previous,
      this.elapsed,
      () => this.score,
      (b) => {
        switch (b.op) {
          case 'damage':
            this.damage(b.amount)
            if (!this.health) return false
            break
          case 'heal':
            this.health = Math.min(100, this.health + b.amount)
            break
          case 'giveItem':
          case 'takeItem': {
            const key = b.item ?? 'gem'
            this.inventory[key] = Math.min(
              999,
              Math.max(0, this.inventory[key] + (b.op === 'giveItem' ? b.amount : -b.amount)),
            )
            break
          }
          case 'sprint':
            this.sprintUntil = this.elapsed + b.amount
            break
          case 'playClip':
            this.overrides.set(e.id, { clip: b.clip ?? 0, until: this.elapsed + b.amount })
            break
          case 'resumeMotion':
            this.overrides.delete(e.id)
            break
          case 'jump':
            this.physics.jump(b.amount, true)
            break
          case 'impulse':
            this.physics.impulse(e.id, b.amount)
            break
          case 'bonus':
            this.score += b.amount
            break
          case 'speed':
            this.boosted = b.amount
            break
          case 'message':
            this.message = b.text
            this.until = this.elapsed + 2.5
            break
          case 'remove':
            if (e.kind !== 'hero') this.taken.add(e.id)
            break
          case 'win':
            this.status = 'won'
            return false
          case 'lose':
            this.status = 'lost'
            return false
        }
        return true
      },
      (b) => (b.op === 'healthy' ? this.health : this.inventory[b.item ?? 'gem']),
    )
  }
  level: Level
  constructor(level: Level) {
    this.physics = new Dynamics(level)
    this.level = level
    const hero = level.entities.find((e) => e.kind === 'hero')!
    this.hero = hero
    this.x = hero.x
    this.z = hero.z
    this.heading = (hero.yaw * Math.PI) / 180
    if (level.vehicle?.seated) this.physics.rig?.board(this.physics.world, this.physics.player.body)
  }
  toggleVehicle() {
    const { world, player, mount: rover } = this.physics
    if (!rover || this.status !== 'playing') return
    if (rover.toggle(world, player.body, player.offset)) {
      const pos = (rover.driving ? rover.body : player.body).position
      this.x = pos.x
      this.z = pos.z
      for (const e of this.level.entities)
        if (e.visible && e.graph) this.emit(e, rover.driving ? 'board' : 'dismount')
    }
  }
  step(dt: number, dx: number, dz: number, sprint = false) {
    if (this.status !== 'playing') return
    const prev = this.elapsed
    this.elapsed += dt
    for (const [id, v] of this.overrides) if (v.until <= this.elapsed) this.overrides.delete(id)
    if (this.elapsed >= this.until) this.message = ''
    for (const e of this.level.entities)
      if (e.visible && e.graph) {
        if (prev === 0) {
          this.emit(e, 'start')
          if (this.physics.rig?.driving) this.emit(e, 'board')
        }
        this.emit(e, 'timer', prev)
      }
    if (this.status !== 'playing') return
    const len = Math.hypot(dx, dz)
    const running = sprint || this.elapsed < this.sprintUntil
    const move =
      (this.level.speed *
        (running ? (this.hero.motion?.sprint ?? 1.65) : 1) *
        (this.boosted > 0 ? 1.6 : 1)) /
      Math.max(1, len)
    this.boosted = Math.max(0, this.boosted - dt)
    if (len > 0.01) this.heading = Math.atan2(dx, dz)
    const rover = this.physics.mount
    const driving = rover?.driving
    const collisions = this.physics.step(
      dt,
      driving ? dx : dx * move,
      driving ? dz : dz * move,
      this.taken,
    )
    const pos = driving ? rover!.body.position : this.physics.player.body.position
    const moving = Math.hypot(pos.x - this.x, pos.z - this.z) > dt * 0.12
    this.x = pos.x
    this.z = pos.z
    this.checkZone()
    if (this.status !== 'playing') return
    const state: State = driving
      ? 'idle'
      : !this.physics.grounded
        ? 'airborne'
        : !moving
          ? 'idle'
          : running
            ? 'run'
            : 'walk'
    if (state !== this.state) {
      const landed = this.state === 'airborne'
      this.state = state
      for (const e of this.level.entities)
        if (e.visible && e.graph) {
          if (landed) this.emit(e, 'land')
          this.emit(e, state)
        }
      if (this.status !== 'playing') return
    }
    this.locked = false
    for (const e of this.level.entities) {
      if (!e.visible || e.kind === 'hero' || this.taken.has(e.id)) continue
      const touching = collisions.has(e.id)
      if (e.graph) {
        if (touching && !this.contacts.has(e.id)) this.emit(e, 'enter')
        if (!touching && this.contacts.has(e.id)) this.emit(e, 'exit')
        if (touching) this.contacts.add(e.id)
        else this.contacts.delete(e.id)
        if (this.status !== 'playing') return
        continue
      }
      if (!touching) continue
      switch (e.rule) {
        case 'collect':
          this.score += e.points
          const item = e.kind === 'chest' ? 'potion' : e.kind === 'crystal' ? 'gem' : 'key'
          this.inventory[item] = Math.min(999, this.inventory[item] + 1)
          this.taken.add(e.id)
          break
        case 'speed':
          this.boosted = 5
          this.taken.add(e.id)
          break
        case 'hurt':
          if (!this.level.widgets?.some((w) => w.kind === 'health')) {
            this.damage(100)
            return
          }
          if (this.immuneUntil <= this.elapsed) {
            this.damage(25)
            this.immuneUntil = this.elapsed + 1
            if (!this.health) return
          }
          break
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
