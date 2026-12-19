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
export type Phase = 'ready' | 'launch' | 'flight' | 'lost'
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
  launch() {
    if (this.phase !== 'ready') return
    this.phase = 'launch'
    this.power = 1
  }
  step(dt: number, roll = 0, pitch = 0, throttle = 0) {
    if (this.phase === 'lost') return
    this.time += dt
    if (this.phase === 'ready') return
    if (this.phase === 'launch') {
      // Accelerate down the shuttle in the ship's frame. Transfer deck velocity at release.
      this.speed += dt * 30
      this.z -= this.speed * dt
      this.climb = 0.155 * clamp((this.speed - 64) / 18, 0)
      if (this.speed >= 82) {
        this.phase = 'flight'
        this.speed += shipSpeed
        this.y += deckMotion(this.time).heave
      }
      return
    }
    this.airborne += dt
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
    const trim = this.airborne < 4 ? 0.16 : 0
    const target = clamp((pitch ? pitch * 0.53 : trim) - stall * 0.72, -0.9, 0.55)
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
    if (
      this.y < 1 ||
      (Math.abs(this.x) < 34 && Math.abs(this.z) < 155 && this.y < deckHeight - 0.4)
    )
      this.phase = 'lost'
  }
}
