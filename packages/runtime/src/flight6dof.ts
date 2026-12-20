export interface AtmosphereSample {
  altitudeMeters: number
  temperatureK: number
  pressurePa: number
  density: number
  speedOfSound: number
}

export interface AirframeSpec {
  mass: number
  wingArea: number
  wingspan: number
  meanChord: number
  maxThrustN: number
  /** Principal moments of inertia (kg·m²): roll (Ixx), yaw (Iyy), pitch (Izz) */
  inertia: { roll: number; pitch: number; yaw: number }
  aspectRatio: number
  oswaldEfficiency: number
  cd0: number
}

export interface SixDofControls {
  throttle: number // 0..1
  roll: number // -1..1 (aileron)
  pitch: number // -1..1 (elevator)
  yaw: number // -1..1 (rudder)
  flaps?: number // 0..1
  gear?: boolean
  airbrake?: number // 0..1
}

export interface SixDofState {
  // 3 Translational axes (world position, meters)
  x: number
  y: number
  z: number
  // 3 Translational axes (body-frame velocities: u=surge forward, v=sway right, w=heave up, m/s)
  u: number
  v: number
  w: number
  // 3 Rotational axes (Euler attitude, radians)
  roll: number // phi (+ right wing down)
  pitch: number // theta (+ nose up)
  yaw: number // psi (+ clockwise from north/-Z)
  // 3 Rotational axes (body-frame angular rates, rad/s)
  p: number // roll rate
  q: number // pitch rate
  r: number // yaw rate
}

export interface SixDofTelemetry {
  iasKnots: number
  tasKnots: number
  mach: number
  altitudeMeters: number
  verticalSpeedFpm: number
  alphaDeg: number
  betaDeg: number
  gLoad: number
  rollDeg: number
  pitchDeg: number
  yawDeg: number
  rollRateDegS: number
  pitchRateDegS: number
  yawRateDegS: number
  /** 3-axis body linear accelerations (m/s²): surge (ax), sway (ay), heave (az) */
  ax: number
  ay: number
  az: number
  groundEffect: number
  airDensity: number
  stall: boolean
  overspeed: boolean
}

export interface SixDofWrench {
  /** Body-frame forces (N): fx (surge/+fwd), fy (sway/+right), fz (heave/+up) */
  fx: number
  fy: number
  fz: number
  /** Body-frame moments (N·m): roll (L), pitch (M), yaw (N) */
  mRoll: number
  mPitch: number
  mYaw: number
  telemetry: SixDofTelemetry
}

export const defaultJetAirframe: AirframeSpec = {
  mass: 11800,
  wingArea: 32,
  wingspan: 11.4,
  meanChord: 3.1,
  maxThrustN: 115000,
  inertia: { roll: 14500, pitch: 58000, yaw: 68000 },
  aspectRatio: 4.1,
  oswaldEfficiency: 0.78,
  cd0: 0.024,
}

export const defaultPropAirframe: AirframeSpec = {
  mass: 1450,
  wingArea: 16.2,
  wingspan: 11.0,
  meanChord: 1.49,
  maxThrustN: 5400,
  inertia: { roll: 1350, pitch: 2100, yaw: 3100 },
  aspectRatio: 7.45,
  oswaldEfficiency: 0.82,
  cd0: 0.029,
}

const G0 = 9.80665
const R_AIR = 287.058
const GAMMA_AIR = 1.4
const RHO0 = 1.225
const T0 = 288.15
const P0 = 101325
const LAPSE = 0.0065

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const RAD_TO_DEG = 180 / Math.PI
const MPS_TO_KNOTS = 1.94384449

/**
 * International Standard Atmosphere (ISA) model up to 20 km.
 */
export function isaAtmosphere(altitudeMeters: number): AtmosphereSample {
  const h = clamp(altitudeMeters, -500, 20000)
  let temperatureK: number
  let pressurePa: number
  if (h <= 11000) {
    temperatureK = T0 - LAPSE * h
    pressurePa = P0 * Math.pow(temperatureK / T0, G0 / (LAPSE * R_AIR))
  } else {
    const t11 = T0 - LAPSE * 11000
    const p11 = P0 * Math.pow(t11 / T0, G0 / (LAPSE * R_AIR))
    temperatureK = t11
    pressurePa = p11 * Math.exp((-G0 * (h - 11000)) / (R_AIR * t11))
  }
  const density = pressurePa / (R_AIR * temperatureK)
  const speedOfSound = Math.sqrt(GAMMA_AIR * R_AIR * temperatureK)
  return { altitudeMeters: h, temperatureK, pressurePa, density, speedOfSound }
}

/**
 * Ground-effect induced drag reduction factor (0 at high altitude, up to ~0.48 near runway).
 */
export function groundEffectFactor(heightAglMeters: number, wingspan: number): number {
  if (heightAglMeters <= 0 || wingspan <= 0) return 0.48
  const ratio = heightAglMeters / wingspan
  if (ratio >= 1.2) return 0
  const k = 16 * ratio
  return clamp((1 / (1 + k * k)) * 0.48, 0, 0.48)
}

/**
 * Nonlinear aerodynamic lift/drag/pitching-moment polar including stall, flaps, gear, and ground effect.
 */
export function aeroPolar(
  alphaRad: number,
  options?: {
    flaps?: number
    gear?: boolean
    airbrake?: number
    groundEffect?: number
    aspectRatio?: number
    oswaldEfficiency?: number
    cd0?: number
  },
) {
  const flaps = clamp(options?.flaps ?? 0, 0, 1)
  const gear = options?.gear ?? false
  const airbrake = clamp(options?.airbrake ?? 0, 0, 1)
  const ge = clamp(options?.groundEffect ?? 0, 0, 0.5)
  const ar = options?.aspectRatio ?? 6.5
  const e = options?.oswaldEfficiency ?? 0.8
  const cd0 = options?.cd0 ?? 0.028

  const absA = Math.abs(alphaRad)
  const stallAngle = 0.275 + flaps * 0.03
  const separated = clamp((absA - (stallAngle - 0.03)) / 0.22, 0, 1)

  const linearCl = (0.28 + flaps * 0.48 + 4.95 * alphaRad) * (1 + ge * 0.18)
  const postStallCl = 1.05 * Math.sin(2 * alphaRad)
  const cl = clamp(linearCl * (1 - 0.78 * separated) + postStallCl * separated * 0.35, -1.35, 1.85)

  const inducedK = (1 - ge) / (Math.PI * ar * e)
  const cdParasitic = cd0 + flaps * 0.032 + (gear ? 0.022 : 0) + airbrake * 0.085
  const cdInduced = inducedK * cl * cl
  const cdSeparated = 1.18 * Math.sin(alphaRad) ** 2 * (0.25 + 0.75 * separated)
  const cd = cdParasitic + cdInduced + cdSeparated

  // Nose-down static pitching moment stability increases cleanly with AoA
  const cm = -0.02 - 0.62 * alphaRad - flaps * 0.08

  return {
    cl,
    cd,
    cm,
    stall: absA > stallAngle,
  }
}

/**
 * Computes full 6-DOF body-frame aerodynamic + propulsion + gravity forces and moments.
 */
export function computeSixDofWrench(
  state: SixDofState,
  controls: SixDofControls,
  spec: AirframeSpec = defaultJetAirframe,
  heightAglMeters = state.y,
): SixDofWrench {
  const atm = isaAtmosphere(state.y)
  const ge = groundEffectFactor(heightAglMeters, spec.wingspan)

  const speed = Math.hypot(state.u, state.v, state.w)
  const forward = Math.max(0.1, state.u)
  const alpha = Math.atan2(-state.w, forward)
  const beta = Math.atan2(state.v, Math.max(2, speed))

  const polarSample = aeroPolar(alpha, {
    flaps: controls.flaps,
    gear: controls.gear,
    airbrake: controls.airbrake,
    groundEffect: ge,
    aspectRatio: spec.aspectRatio,
    oswaldEfficiency: spec.oswaldEfficiency,
    cd0: spec.cd0,
  })

  const qBar = 0.5 * atm.density * speed * speed
  const lift = state.u > 0 ? qBar * spec.wingArea * polarSample.cl : 0
  const drag = qBar * spec.wingArea * polarSample.cd
  const sideForce = -qBar * spec.wingArea * (0.58 * beta - 0.14 * controls.yaw)

  // Density-lapsed thrust model
  const densityRatio = Math.pow(atm.density / RHO0, 0.7)
  const thrust = clamp(controls.throttle, 0, 1) * spec.maxThrustN * densityRatio

  const sinA = Math.sin(alpha)
  const cosA = Math.cos(alpha)

  // Aerodynamic + thrust forces in body frame (u=forward, v=right, w=up)
  const fAeroX = thrust - drag * cosA + lift * sinA
  const fAeroY = sideForce
  const fAeroZ = lift * cosA + drag * sinA

  // Gravity projected into body frame
  const sinP = Math.sin(state.pitch)
  const cosP = Math.cos(state.pitch)
  const sinR = Math.sin(state.roll)
  const cosR = Math.cos(state.roll)
  const weight = spec.mass * G0
  const fGravX = -weight * sinP
  const fGravY = weight * cosP * sinR
  const fGravZ = -weight * cosP * cosR

  const fx = fAeroX + fGravX
  const fy = fAeroY + fGravY
  const fz = fAeroZ + fGravZ

  // Non-dimensional angular damping rates
  const safeSpeed = Math.max(18, speed)
  const pHat = (state.p * spec.wingspan) / (2 * safeSpeed)
  const qHat = (state.q * spec.meanChord) / (2 * safeSpeed)
  const rHat = (state.r * spec.wingspan) / (2 * safeSpeed)

  // Stall degrades aileron/elevator control effectiveness smoothly
  const controlEffectiveness = polarSample.stall ? 0.45 : 1

  // 3 Rotational Moments (Roll L, Pitch M, Yaw N)
  const cRoll =
    controls.roll * 0.18 * controlEffectiveness -
    0.11 * beta - // dihedral stability
    0.48 * pHat + // roll damping
    0.09 * rHat // roll due to yaw rate

  const cPitch =
    polarSample.cm +
    controls.pitch * 0.34 * controlEffectiveness -
    1.15 * qHat // pitch damping

  const cYaw =
    controls.yaw * 0.14 +
    0.16 * beta - // weathercock stability
    0.26 * rHat - // yaw damping
    0.035 * controls.roll // realistic adverse yaw from aileron deflection

  const qS = Math.min(qBar, 48000) * spec.wingArea
  const mRoll = qS * spec.wingspan * cRoll
  const mPitch = qS * spec.meanChord * cPitch
  const mYaw = qS * spec.wingspan * cYaw

  // 6-Axis telemetry (IMU body accelerations + load factor + airdata)
  const ax = fx / spec.mass
  const ay = fy / spec.mass
  const az = fz / spec.mass
  const gLoad = clamp(fAeroZ / weight, -4, 9.5)
  const mach = speed / atm.speedOfSound
  const tasKnots = speed * MPS_TO_KNOTS
  const iasKnots = speed * Math.sqrt(atm.density / RHO0) * MPS_TO_KNOTS
  const climbMps = state.u * sinP - state.v * cosP * sinR + state.w * cosP * cosR

  return {
    fx,
    fy,
    fz,
    mRoll,
    mPitch,
    mYaw,
    telemetry: {
      iasKnots: Math.round(iasKnots),
      tasKnots: Math.round(tasKnots),
      mach: Math.round(mach * 100) / 100,
      altitudeMeters: Math.round(state.y),
      verticalSpeedFpm: Math.round(climbMps * 196.8504),
      alphaDeg: Math.round(alpha * RAD_TO_DEG * 10) / 10,
      betaDeg: Math.round(beta * RAD_TO_DEG * 10) / 10,
      gLoad: Math.round(gLoad * 10) / 10,
      rollDeg: Math.round(state.roll * RAD_TO_DEG * 10) / 10,
      pitchDeg: Math.round(state.pitch * RAD_TO_DEG * 10) / 10,
      yawDeg: Math.round(((state.yaw * RAD_TO_DEG) % 360 + 360) % 360),
      rollRateDegS: Math.round(state.p * RAD_TO_DEG * 10) / 10,
      pitchRateDegS: Math.round(state.q * RAD_TO_DEG * 10) / 10,
      yawRateDegS: Math.round(state.r * RAD_TO_DEG * 10) / 10,
      ax: Math.round(ax * 100) / 100,
      ay: Math.round(ay * 100) / 100,
      az: Math.round(az * 100) / 100,
      groundEffect: Math.round(ge * 100) / 100,
      airDensity: Math.round(atm.density * 1000) / 1000,
      stall: polarSample.stall && speed > 14,
      overspeed: mach > 0.92,
    },
  }
}

/**
 * Advances a full 6-DOF rigid-body aircraft state by dt seconds
 * using symplectic Euler integration with Coriolis and gyroscopic inertia coupling.
 */
export function stepSixDof(
  state: SixDofState,
  controls: SixDofControls,
  dt: number,
  spec: AirframeSpec = defaultJetAirframe,
  groundHeight = 0,
): { state: SixDofState; telemetry: SixDofTelemetry } {
  const hAgl = Math.max(0, state.y - groundHeight)
  const wrench = computeSixDofWrench(state, controls, spec, hAgl)

  // 3 Translational body accelerations with Coriolis terms (-omega x v)
  const du = wrench.fx / spec.mass + state.r * state.v - state.q * state.w
  const dv = wrench.fy / spec.mass - state.r * state.u + state.p * state.w
  const dw = wrench.fz / spec.mass + state.q * state.u - state.p * state.v

  const u = state.u + du * dt
  const v = state.v + dv * dt
  const w = state.w + dw * dt

  // 3 Rotational angular accelerations with gyroscopic inertia coupling
  const { roll: Ix, pitch: Iy, yaw: Iz } = spec.inertia
  const dp = (wrench.mRoll + (Iy - Iz) * state.q * state.r) / Ix
  const dq = (wrench.mPitch + (Iz - Ix) * state.r * state.p) / Iy
  const dr = (wrench.mYaw + (Ix - Iy) * state.p * state.q) / Iz

  const p = clamp(state.p + dp * dt, -5, 5)
  const q = clamp(state.q + dq * dt, -4, 4)
  const r = clamp(state.r + dr * dt, -4, 4)

  // Kinematic Euler rate equations
  const sinR = Math.sin(state.roll)
  const cosR = Math.cos(state.roll)
  const cosP = Math.max(0.15, Math.cos(state.pitch))
  const tanP = Math.tan(clamp(state.pitch, -1.42, 1.42))

  const dRoll = p + (q * sinR + r * cosR) * tanP
  const dPitch = q * cosR - r * sinR
  const dYaw = (q * sinR + r * cosR) / cosP

  const roll = Math.atan2(Math.sin(state.roll + dRoll * dt), Math.cos(state.roll + dRoll * dt))
  const pitch = clamp(state.pitch + dPitch * dt, -1.45, 1.45)
  const yaw = Math.atan2(Math.sin(state.yaw + dYaw * dt), Math.cos(state.yaw + dYaw * dt))

  // Rotate body velocity into world frame (-Z forward, +X right, +Y up)
  const cP = Math.cos(pitch)
  const sP = Math.sin(pitch)
  const cY = Math.cos(yaw)
  const sY = Math.sin(yaw)
  const cR = Math.cos(roll)
  const sR = Math.sin(roll)

  const vx =
    u * (cP * sY) +
    v * (cR * cY + sR * sP * sY) +
    w * (-sR * cY + cR * sP * sY)
  const vy = u * sP - v * (cP * sR) + w * (cP * cR)
  const vz =
    -u * (cP * cY) +
    v * (cR * sY - sR * sP * cY) +
    w * (-sR * sY - cR * sP * cY)

  const nextState: SixDofState = {
    x: state.x + vx * dt,
    y: Math.max(groundHeight, state.y + vy * dt),
    z: state.z + vz * dt,
    u,
    v,
    w,
    roll,
    pitch,
    yaw,
    p,
    q,
    r,
  }

  return { state: nextState, telemetry: wrench.telemetry }
}
