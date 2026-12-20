import { inbound, follow, cableCrossing, runway, slope, type Leg } from './recovery.ts'
import { harmonics, waveHeight, waters } from '../ocean.ts'
import {
  groundEffectFactor,
  isaAtmosphere,
  type SixDofTelemetry,
} from '../flight6dof.ts'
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
  slip = 0
  spool = 0.18
  private stickRoll = 0
  private stickPitch = 0
  private stickYaw = 0
  sixDof: SixDofTelemetry = {
    iasKnots: 0,
    tasKnots: 0,
    mach: 0,
    altitudeMeters: deckHeight,
    verticalSpeedFpm: 0,
    alphaDeg: 0,
    betaDeg: 0,
    gLoad: 1,
    rollDeg: 0,
    pitchDeg: 0,
    yawDeg: 0,
    rollRateDegS: 0,
    pitchRateDegS: 0,
    yawRateDegS: 0,
    ax: 0,
    ay: 0,
    az: 9.81,
    groundEffect: 0.48,
    airDensity: 1.225,
    stall: false,
    overspeed: false,
  }
  private stopRate = 0
  private updateTelemetry(
    dt: number,
    prevSpeed: number,
    prevBank: number,
    prevClimb: number,
    prevHeading: number,
    loadFactor: number,
    stallFactor: number,
  ) {
    const safeDt = Math.max(1e-4, dt)
    const atm = isaAtmosphere(this.y)
    const hAgl = Math.max(0, this.y - (Math.abs(this.x) < 40 && Math.abs(this.z) < 160 ? this.surface : 0))
    const ge = groundEffectFactor(hAgl, 11.4)
    const radToDeg = 180 / Math.PI
    const pRate = (this.bank - prevBank) / safeDt
    const qRate = (this.climb - prevClimb) / safeDt
    const rRate = angle(this.heading - prevHeading) / safeDt
    const surgeAccel = (this.speed - prevSpeed) / safeDt
    const swayAccel = -this.slip * Math.max(12, this.speed) * 0.65
    const heaveAccel = loadFactor * 9.80665
    const mach = this.speed / atm.speedOfSound
    const alphaRad =
      this.phase === 'flight'
        ? clamp(0.045 + (loadFactor - 1) * 0.085 + stallFactor * 0.24 + (this.gear ? 0.035 : 0), -0.25, 0.55)
        : 0
    const climbRate = this.speed * Math.sin(this.climb)
    this.sixDof = {
      iasKnots: Math.round(this.speed * Math.sqrt(atm.density / 1.225) * 1.94384449),
      tasKnots: Math.round(this.speed * 1.94384449),
      mach: Math.round(mach * 100) / 100,
      altitudeMeters: Math.round(this.y),
      verticalSpeedFpm: Math.round(climbRate * 196.8504),
      alphaDeg: Math.round(alphaRad * radToDeg * 10) / 10,
      betaDeg: Math.round(this.slip * radToDeg * 10) / 10,
      gLoad: Math.round(loadFactor * 10) / 10,
      rollDeg: Math.round(this.bank * radToDeg * 10) / 10,
      pitchDeg: Math.round((this.climb + alphaRad * 0.35) * radToDeg * 10) / 10,
      yawDeg: Math.round(((this.heading * radToDeg) % 360 + 360) % 360),
      rollRateDegS: Math.round(pRate * radToDeg * 10) / 10,
      pitchRateDegS: Math.round(qRate * radToDeg * 10) / 10,
      yawRateDegS: Math.round(rRate * radToDeg * 10) / 10,
      ax: Math.round(surgeAccel * 100) / 100,
      ay: Math.round(swayAccel * 100) / 100,
      az: Math.round(heaveAccel * 100) / 100,
      groundEffect: Math.round(ge * 100) / 100,
      airDensity: Math.round(atm.density * 1000) / 1000,
      stall: stallFactor > 0.15 && this.phase === 'flight',
      overspeed: mach > 0.92,
    }
  }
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
    this.power = this.spool = 0.19
    this.stickRoll = this.stickPitch = this.stickYaw = 0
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
    this.notice = 'Go-around'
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
      this.notice = 'Water impact'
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
        ? 'Landing gear retracted'
        : sink > 7.5
          ? 'Hard landing'
          : 'Off-deck or unstable touchdown'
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
    this.power = this.spool = 1
  }
  step(dt: number, roll = 0, pitch = 0, throttle = 0, yaw = 0) {
    if (this.phase === 'lost' || dt <= 0) return
    const prevSpeed = this.speed
    const prevBank = this.bank
    const prevClimb = this.climb
    const prevHeading = this.heading
    const previous =
      this.y - (Math.abs(this.z) < 200 && Math.abs(this.x) < 50 ? this.surface : deckHeight)
    this.time += dt
    if (this.phase === 'ready' || this.phase === 'parked') {
      this.updateTelemetry(dt, prevSpeed, prevBank, prevClimb, prevHeading, 1, 0)
      return
    }
    if (this.phase === 'rollout' || this.phase === 'arrest') {
      this.rollout(dt)
      this.updateTelemetry(dt, prevSpeed, prevBank, prevClimb, prevHeading, 1, 0)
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
      this.updateTelemetry(dt, prevSpeed, prevBank, prevClimb, prevHeading, 1, 0)
      return
    }
    this.airborne += dt
    this.gearTravel = clamp(this.gearTravel + (this.gear ? 1 : -1) * dt, 0, 1)
    if (this.recovering) {
      if (Math.abs(roll) + Math.abs(pitch) + Math.abs(throttle) + Math.abs(yaw) > 0.08)
        this.release()
      else {
        this.guide(dt)
        this.updateTelemetry(dt, prevSpeed, prevBank, prevClimb, prevHeading, 1 / Math.max(0.25, Math.cos(this.bank)), 0)
        this.contact(previous, dt)
        return
      }
    }
    if (Math.abs(roll) + Math.abs(pitch) + Math.abs(throttle) + Math.abs(yaw) > 0.08)
      this.circuit = false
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
    // Realistic jet turbine spool lag & non-linear fly-by-wire stick shaping
    this.spool += (this.power - this.spool) * (1 - Math.exp(-dt * 2.4))
    const shape = (v: number) => {
      const c = clamp(v)
      return c * (0.72 + 0.28 * c * c)
    }
    const targetRoll = this.circuit ? roll : shape(roll)
    const targetPitch = this.circuit ? pitch : shape(pitch)
    const targetYaw = shape(yaw)
    this.stickRoll += (targetRoll - this.stickRoll) * (1 - Math.exp(-dt * 9.5))
    this.stickPitch += (targetPitch - this.stickPitch) * (1 - Math.exp(-dt * 8.0))
    this.stickYaw += (targetYaw - this.stickYaw) * (1 - Math.exp(-dt * 7.5))
    this.bank += (this.stickRoll * 1.18 - this.bank) * (1 - Math.exp(-dt * 3.1))
    // 6-DOF aerodynamic model: coordinated turn, rudder sideslip, ISA density & ground effect
    const atm = isaAtmosphere(this.y)
    const densityRatio = atm.density / 1.225
    const ge = groundEffectFactor(
      Math.max(0, this.y - (Math.abs(this.x) < 40 && Math.abs(this.z) < 160 ? this.surface : 0)),
      11.4,
    )
    const load = 1 / Math.max(0.22, Math.cos(this.bank))
    const stall = clamp(1 - (this.speed / 58) ** 2 / load, 0)
    const trim = this.airborne < 4 ? 0.16 : this.gear ? -0.055 : 0
    const target = clamp(
      (this.gear
        ? trim + this.stickPitch * 0.134
        : this.stickPitch
          ? this.stickPitch * 0.53
          : trim) -
        stall * 0.72,
      -0.9,
      0.55,
    )
    this.climb += (target - this.climb) * (1 - Math.exp(-dt * 1.65))
    this.slip += (clamp(this.stickYaw * 0.22, -0.25, 0.25) - this.slip) * (1 - Math.exp(-dt * 4.5))
    const inducedDrag = 1.5 * load * (1 - ge * 0.35)
    const slipDrag = Math.abs(this.slip) * 4.2
    this.speed = clamp(
      this.speed +
        dt *
          (this.spool * 18 * Math.pow(densityRatio, 0.6) -
            0.00042 * densityRatio * this.speed ** 2 -
            inducedDrag -
            slipDrag -
            9.81 * Math.sin(this.climb)),
      34,
      225,
    )
    this.heading = angle(
      this.heading +
        (((dt * 9.81 * Math.tan(this.bank)) / this.speed) * (1 - stall) + this.stickYaw * 0.38 * dt),
    )
    const step = this.speed * dt * Math.cos(this.climb)
    this.x += step * Math.sin(this.heading + this.slip * 0.5)
    this.z += shipSpeed * dt - step * Math.cos(this.heading + this.slip * 0.5)
    this.y += this.speed * dt * Math.sin(this.climb)
    this.distance += step
    this.updateTelemetry(dt, prevSpeed, prevBank, prevClimb, prevHeading, load, stall)
    if (this.airborne > 1) this.contact(previous, dt)
  }
}
