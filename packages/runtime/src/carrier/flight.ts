import { inbound, follow, cableCrossing, runway, slope, type Leg } from './recovery.ts'
import { harmonics, waveHeight, waters } from '../ocean.ts'
export const bands = harmonics({ ...waters.ocean, length: 82, direction: 217 })
export const deckHeight = 18
export const shipSpeed = 8
export function deckMotion(t: number, gain = 1.7) {
  const z = -shipSpeed * t
  const sample = (x: number, d: number) => waveHeight(bands, x, z + d, t, 90) * gain
  const port = sample(-22, 0),
    starboard = sample(22, 0),
    bow = sample(0, -108),
    stern = sample(0, 108)
  return {
    heave: (port + starboard + bow + stern) * 0.16,
    pitch: (bow - stern) / 216,
    roll: (starboard - port) / 62,
  }
}
const clamp = (n: number, a = -1, b = 1) => Math.min(b, Math.max(a, n))
const angle = (x: number) => Math.atan2(Math.sin(x), Math.cos(x))
export type Phase = 'ready' | 'launch' | 'flight' | 'lost' | 'rollout' | 'arrest' | 'parked'
export class Sortie {
  phase: Phase = 'ready'
  x = -7
  z = 43
  y = deckHeight
  time = 0
  speed = 0
  power = 0.18
  bank = 0
  heading = 0
  climb = 0
  circuit = false
  distance = 0
  airborne = 0
  gear = false
  hook = false
  gearTravel = 0
  wire = 0
  waveGain = 1.694
  recovering = false
  legs: Leg[] = []
  remaining = 0
  notice = ''
  private stopRate = 0
  get surface() {
    const m = deckMotion(this.time, this.waveGain)
    return deckHeight + m.heave + this.x * Math.tan(m.roll) - this.z * Math.tan(m.pitch)
  }
  get pathError() {
    return this.y - deckHeight - slope(this.z)
  }
  // A training checkpoint, also usable for manual landings.
  finalApproach(assist = true) {
    this.phase = 'flight'
    this.airborne = 10
    this.speed = 74
    this.heading = this.bank = 0
    this.climb = -0.055
    this.x = runway.x
    this.z = runway.gate
    this.y = deckHeight + slope(this.z)
    this.gear = this.hook = true
    this.gearTravel = 1
    this.power = 0.19
    this.circuit = false
    this.legs = []
    this.remaining = 0
    this.recovering = assist
    this.wire = 0
    this.notice = ''
  }
  returnToShip() {
    if (this.phase !== 'flight') return
    this.circuit = false
    this.recovering = true
    this.notice = ''
    this.gear = this.hook = true
    const route = inbound(this, Math.max(485, Math.min(950, this.speed * 5.2)))
    this.legs = route.legs
    this.remaining = route.length
  }
  release() {
    this.recovering = false
    this.legs = []
    this.remaining = 0
  }
  private goAround() {
    this.release()
    this.phase = 'flight'
    this.notice = 'Pas geçiş'
    this.airborne = 1
    this.power = 1
    this.climb = 0.16
    this.gear = this.hook = false
    this.y = this.surface + 0.25
  }
  private rollout(dt: number) {
    const before = this.z
    this.z -= this.speed * dt
    if (this.phase === 'rollout') {
      if (this.hook) this.wire = cableCrossing(before, this.z, this.x)
      if (this.wire) {
        this.phase = 'arrest'
        this.stopRate = this.speed ** 2 / 144
      } else if (this.z < 55) {
        this.goAround()
        return
      }
    }
    this.y = this.surface
    if (this.phase === 'arrest') {
      this.speed = Math.max(0, this.speed - this.stopRate * dt)
      if (!this.speed) this.phase = 'parked'
    }
  }
  private contact(previous: number, dt: number) {
    if (this.y <= 1) {
      this.phase = 'lost'
      this.notice = 'Suya temas'
      return
    }
    if (Math.abs(this.x) > 34 || Math.abs(this.z) > 150) return
    const above = this.y - this.surface
    if (above > 0) return
    const sink = (previous - above) / dt
    if (
      !this.gear ||
      this.gearTravel < 0.98 ||
      Math.abs(this.x - runway.x) > runway.halfWidth ||
      Math.abs(this.heading) > 0.14 ||
      Math.abs(this.bank) > 0.17 ||
      sink > 7.5 ||
      previous < -0.1 ||
      this.speed > 94 ||
      this.speed < 56
    ) {
      this.phase = 'lost'
      this.notice = !this.gear
        ? 'İniş takımı kapalı'
        : sink > 7.5
          ? 'Sert iniş'
          : 'Güverte dışı veya dengesiz temas'
      return
    }
    this.release()
    this.circuit = false
    this.notice = ''
    this.phase = 'rollout'
    this.y = this.surface
    this.speed -= shipSpeed
    this.power = this.climb = this.bank = this.heading = 0
    if (this.z < 55) this.goAround()
  }
  private guide(dt: number) {
    const targetSpeed = this.remaining > 550 ? 89 : 74
    this.speed += clamp(targetSpeed - this.speed, -14 * dt, 7 * dt)
    const d = (this.speed - shipSpeed) * dt
    const rest = follow(this, this.legs, d)
    this.remaining = Math.max(0, this.remaining - d)
    this.z -= rest
    this.distance += d
    const turn = this.legs[0]?.curvature ?? 0
    this.bank +=
      (Math.atan(((this.speed - shipSpeed) ** 2 * turn) / 9.81) - this.bank) *
      (1 - Math.exp(-dt * 3))
    const target = this.legs.length
      ? deckHeight + slope(runway.gate) + Math.min(90, this.remaining * 0.074)
      : deckHeight +
        slope(this.z) +
        clamp((230 - this.z) / 100, 0) * (this.surface - deckHeight) -
        clamp((runway.touchdown - this.z) * 0.06, 0, 2)
    const rate = clamp((target - this.y) * (this.legs.length ? 1 : 3), -10, 16)
    this.y += rate * dt
    this.climb = Math.asin(rate / this.speed)
    this.power = clamp(0.21 + (targetSpeed - this.speed) * 0.01 + rate * 0.008, 0.08, 0.75)
    if (!this.legs.length && this.z < 61 && this.y > this.surface) this.goAround()
  }
  launch() {
    if (this.phase !== 'ready') return
    this.phase = 'launch'
    this.power = 1
  }
  step(dt: number, roll = 0, pitch = 0, throttle = 0) {
    if (this.phase === 'lost' || dt <= 0) return
    const previous =
      this.y - (Math.abs(this.z) < 200 && Math.abs(this.x) < 50 ? this.surface : deckHeight)
    this.time += dt
    if (this.phase === 'ready' || this.phase === 'parked') return
    if (this.phase === 'rollout' || this.phase === 'arrest') {
      this.rollout(dt)
      return
    }
    if (this.phase === 'launch') {
      // Accelerate down the shuttle in the ship's frame. Transfer deck velocity at release.
      this.speed += dt * 30
      this.z -= this.speed * dt
      this.climb = 0.155 * clamp((this.speed - 64) / 18, 0)
      if (this.speed >= 82) {
        this.phase = 'flight'
        this.speed += shipSpeed
        this.y = this.surface + 0.65
      }
      return
    }
    this.airborne += dt
    this.gearTravel = clamp(this.gearTravel + (this.gear ? 1 : -1) * dt, 0, 1)
    if (this.recovering) {
      if (Math.abs(roll) + Math.abs(pitch) + Math.abs(throttle) > 0.08) this.release()
      else {
        this.guide(dt)
        this.contact(previous, dt)
        return
      }
    }
    if (Math.abs(roll) + Math.abs(pitch) + Math.abs(throttle) > 0.08) this.circuit = false
    if (this.circuit) {
      // Clockwise orbit about the moving carrier. Blend toward the tangent near 730 m.
      const radius = Math.hypot(this.x, this.z)
      const tangent = Math.atan2(this.x, -this.z) + Math.PI / 2
      const desired = tangent + Math.atan((radius - 730) / 420)
      roll = clamp(
        (angle(desired - this.heading) * 2.5 +
          Math.atan((this.speed * this.speed) / (9.81 * 730))) /
          1.18,
      )
      pitch = clamp((165 - this.y) / 115)
      this.power = clamp(0.42 + (99 - this.speed) * 0.045, 0, 1)
    } else this.power = clamp(this.power + throttle * dt * 0.42, 0.05, 1)
    this.bank += (roll * 1.18 - this.bank) * (1 - Math.exp(-dt * 3.1))
    // Simplified coordinated turn with lift loss below minimum manoeuvring speed.
    const load = 1 / Math.cos(this.bank)
    const stall = clamp(1 - (this.speed / 58) ** 2 / load, 0)
    const trim = this.airborne < 4 ? 0.16 : this.gear ? -0.055 : 0
    const target = clamp(
      (this.gear ? trim + pitch * 0.134 : pitch ? pitch * 0.53 : trim) - stall * 0.72,
      -0.9,
      0.55,
    )
    this.climb += (target - this.climb) * (1 - Math.exp(-dt * 1.65))
    this.speed = clamp(
      this.speed +
        dt *
          (this.power * 18 - 0.00042 * this.speed ** 2 - 1.5 * load - 9.81 * Math.sin(this.climb)),
      34,
      225,
    )
    this.heading = angle(
      this.heading + ((dt * 9.81 * Math.tan(this.bank)) / this.speed) * (1 - stall),
    )
    const step = this.speed * dt * Math.cos(this.climb)
    this.x += step * Math.sin(this.heading)
    this.z += shipSpeed * dt - step * Math.cos(this.heading)
    this.y += this.speed * dt * Math.sin(this.climb)
    this.distance += step
    if (this.airborne > 1) this.contact(previous, dt)
  }
}
