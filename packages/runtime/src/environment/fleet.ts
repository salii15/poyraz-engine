import * as T from 'three'
import { builder, makeRover } from './convoy'
import { parking } from '../vehicle'
import { gearPoints } from '../powertrain'
import type { Rig } from '../rig'
import type { RigConfig } from '../rigConfig'

const paint = 0xe5e4d9,
  blue = 0x153553,
  windowTint = 0x20333e,
  steel = 0x87959c,
  fire = 0xff5619,
  black = 0x181d21
// Cross sections are [longitudinal station, radius, bottom, top].
function skin(sections: number[][], boat: boolean) {
  const vertices: number[] = [],
    index: number[] = []
  const n = boat ? 6 : 16
  for (const [i, s] of sections.entries()) {
    const [z, r, b, t] = s as [number, number, number, number]
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n
      const x = boat ? [-1, -0.84, 0, 0.84, 1, 0][j]! : Math.sin(a)
      const y = boat ? [1, 0.28, 0, 0.28, 1, 1][j]! : 0.5 + 0.5 * Math.cos(a)
      vertices.push(r * x, b + (t - b) * y, z)
      const k = i * n + j,
        m = i * n + ((j + 1) % n)
      if (i) {
        if (boat) index.push(k - n, m, k, m, k - n, m - n)
        else index.push(k - n, k, m, m, m - n, k - n)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(index)
  geo.setAttribute(
    'uv',
    new T.Float32BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2),
  )
  geo.computeVertexNormals()
  const g = geo.toNonIndexed()
  geo.dispose()
  if (boat) g.computeVertexNormals()
  return g
}
function launch(beam: number) {
  const b = builder(),
    r = beam / 2
  const stations = [
    [-3.6, 0.015, 0.27, 0.62],
    [-3.15, r * 0.48, -0.12, 0.57],
    [-2.25, r * 0.86, -0.39, 0.47],
    [-1, r, -0.47, 0.39],
    [2.86, r, -0.42, 0.39],
    [2.87, 0, 0.05, 0.05],
  ]
  b.colorize(skin(stations, true), blue)
  b.colorize(
    skin(
      stations.map(([z, w, , y]) => [z!, w! * 1.012, y! - 0.095, y! + 0.012]),
      true,
    ),
    fire,
  )
  b.box(paint, 0, 0.42, 0.28, beam * 0.89, 0.13, 5.06, 0, 0.05)
  b.box(paint, 0, 0.84, -0.15, 1.55, 0.78, 2.6, 0, 0.09)
  b.box(windowTint, 0, 1.48, -0.24, 1.51, 0.65, 2.12, 0, 0.1)
  b.box(paint, 0, 1.47, -1.3, 0.055, 0.68, 0.055)
  b.box(paint, 0, 1.86, -0.18, 1.72, 0.13, 2.52, 0, 0.045)
  b.box(steel, 0, 2.3, 0.31, 0.055, 0.9, 0.055)
  b.box(paint, 0, 2.48, 0.3, 0.73, 0.14, 0.18)
  for (const k of [-1, 1]) {
    for (const z of [-1.2, -0.3, 0.72]) b.box(paint, k * 0.75, 1.48, z, 0.06, 0.7, 0.065)
    for (const z of [-2, -1, 0, 1, 2]) b.box(steel, k * r * 0.87, 0.68, z, 0.034, 0.48, 0.034)
    b.box(steel, k * r * 0.87, 0.92, 0.1, 0.038, 0.04, 4.3)
    b.box(black, k * 0.45, 0.37, 3.02, 0.45, 0.84, 0.6, 0, 0.085)
    b.box(steel, k * 0.45, -0.21, 3.03, 0.17, 0.63, 0.21)
    b.box(k === 1 ? 0x26db78 : 0xf33937, k * 0.81, 1.98, -1, 0.11, 0.1, 0.18)
  }
  return b.mesh(0.28, 0.4)
}
function aircraft(area: number) {
  const b = builder(),
    span = 10 * Math.sqrt(area / 16.2)
  b.colorize(
    skin(
      [
        [-3, 0.005, 0, 0.02],
        [-2.65, 0.43, -0.34, 0.39],
        [-1, 0.61, -0.59, 0.58],
        [0.8, 0.58, -0.59, 0.58],
        [3.85, 0.14, -0.08, 0.24],
        [4.25, 0.01, 0.05, 0.07],
      ],
      false,
    ),
    paint,
  )
  b.colorize(
    skin(
      [
        [-1.52, 0.05, 0.23, 0.3],
        [-0.8, 0.55, 0.19, 0.91],
        [0.53, 0.53, 0.19, 0.92],
        [1.38, 0.04, 0.23, 0.38],
      ],
      false,
    ),
    windowTint,
  )
  b.box(blue, 0, 0.17, 0, span, 0.16, 1.54, 0, 0.065)
  b.box(paint, 0, 0.245, 0, span - 0.84, 0.07, 1.42)
  b.box(blue, 0, 0.21, 3.54, 3.95, 0.1, 0.86, 0, 0.045)
  b.box(fire, 0, 0.72, 3.57, 0.13, 1.34, 0.87, 0.31, 0.05)
  b.box(blue, 0, 1.37, 3.82, 0.15, 0.18, 0.9, 0.31)
  for (const k of [-1, 1]) {
    b.box(fire, k * (span / 2 - 0.22), 0.205, 0, 0.44, 0.18, 1.52, 0, 0.068)
    b.box(blue, k * 0.575, 0.03, -0.39, 0.08, 0.16, 2.9)
    b.box(fire, k * 0.573, 0.14, -0.42, 0.06, 0.048, 2.91)
    b.box(steel, k * 0.508, 0.53, 0.07, 0.055, 0.76, 0.057)
    b.box(k === 1 ? 0x14da61 : 0xff2126, (k * span) / 2, 0.22, -0.46, 0.085, 0.1, 0.19)
    b.box(fire, k * 1.81, 0.22, 3.54, 0.36, 0.12, 0.84)
  }
  b.disk(steel, 0, 0, -2.87, 0.21, 0.35, true)
  for (const [x, z] of gearPoints) {
    b.box(steel, x, -0.57, z, 0.069, 0.8, 0.08)
    b.disk(black, x, -0.91, z, 0.24, 0.15)
    b.disk(steel, x, -0.91, z, 0.11, 0.165)
  }
  return b.mesh(0.27, 0.38)
}
export function fleet(c: RigConfig) {
  const root = new T.Group(),
    frame = new T.Group()
  root.add(frame)
  const truck = c.kind === 'truck' ? makeRover() : undefined
  let prop: T.Mesh | undefined
  if (truck) {
    truck.root.position.set(-parking.x, -parking.y, -parking.z)
    frame.add(truck.root)
  } else if (c.kind === 'ship') frame.add(pilotShip(c.beam))
  else if (c.kind === 'boat') frame.add(launch(c.beam))
  else {
    frame.add(aircraft(c.area))
    const rotor = builder()
    rotor.box(black, 0, 0, 0, 0.108, 2.14, 0.06, 0, 0.026)
    for (const side of [-1, 1]) rotor.box(fire, 0, side * 1.06, 0, 0.11, 0.19, 0.065)
    prop = rotor.mesh()
    prop.position.z = -3.06
    frame.add(prop)
  }
  return {
    root,
    preview(p: { x: number; y: number; z: number; angle: number }) {
      root.position.set(p.x, p.y, p.z)
      root.rotation.y = p.angle
    },
    update(r: Rig) {
      if (truck && r.car) {
        truck.root.position.setScalar(0)
        truck.update({ body: r.body, car: r.car })
        return
      }
      const { position: p, quaternion: q } = r.body
      frame.position.set(p.x, p.y, p.z)
      frame.quaternion.set(q.x, q.y, q.z, q.w)
      if (prop) prop.rotation.z = r.time * 16 + r.time * 57 * r.throttle
    },
  }
}

// Paired course markers share one draw call and leave the sensor corridor open.
export function courseGate(kind: RigConfig['kind'], finish: boolean) {
  const g = new T.Group()
  const b = builder(),
    stripe = finish ? 0x39e3ad : fire
  for (const sign of [-1, 1]) {
    if (kind === 'boat' || kind === 'ship') {
      const x = (kind === 'ship' ? 2 : 1.36) * sign
      b.box(blue, x, 0.05, 0, 0.48, 0.29, 0.48, 0, 0.1)
      b.box(stripe, x, 0.42, 0, 0.26, 0.69, 0.26, 0, 0.065)
      b.box(paint, x, 0.53, 0, 0.27, 0.135, 0.27)
      b.box(steel, x, 1, 0, 0.042, 0.62, 0.042)
      b.box(stripe, x, 1.3, 0, 0.105, 0.12, 0.105)
    } else if (kind === 'plane') {
      const x = 2.34 * sign
      b.box(stripe, x, finish ? -0.8 : 0.16, 0, 0.13, finish ? 5.1 : 0.32, 0.13)
      b.box(paint, x, finish ? 1.25 : 0.22, 0, 0.14, finish ? 0.39 : 0.11, 0.14)
      b.box(stripe, x, finish ? 1.85 : 0.37, 0, 0.2, 0.1, 0.2)
    } else {
      const x = 1.41 * sign
      b.box(black, x, 0.09, 0, 0.29, 0.18, 0.29)
      b.box(paint, x, 0.86, 0, 0.077, 1.61, 0.077)
      for (let i = 0; i < 3; i++) b.box(stripe, x, 0.42 + 0.38 * i, 0, 0.08, 0.17, 0.08)
      b.box(blue, x, 1.65, 0, 0.23, 0.63, 0.1)
      b.box(stripe, x, 1.65, 0.053, 0.18, 0.56, 0.015)
    }
  }
  g.add(b.mesh(0.15, 0.53))
  return g
}

function pilotShip(beam: number) {
  const b = builder(),
    r = beam * 0.5,
    teal = 0x156879,
    deck = 0x46575a
  const stations = [
    [-10.45, 0.02, 0.12, 1.95],
    [-9, r * 0.52, -0.94, 1.85],
    [-6, r * 0.93, -1.4, 1.54],
    [-3, r, -1.46, 1.44],
    [6, r, -1.46, 1.31],
    [9, r * 0.93, -1.18, 1.32],
    [9.02, 0.01, 0.04, 0.04],
  ]
  b.colorize(skin(stations, true), teal)
  b.colorize(
    skin(
      stations.map(([z, x, y]) => [z!, x! * 0.82, y!, y! + 0.59]),
      true,
    ),
    0x993829,
  )
  b.colorize(
    skin(
      stations.map(([z, x, , t]) => [z!, x! * 1.006, t! - 0.24, t! + 0.02]),
      true,
    ),
    black,
  )
  b.box(deck, 0, 1.38, 1.5, beam * 0.925, 0.16, 14.6, 0, 0.045)
  b.box(paint, 0, 2.35, -1.52, 3.97, 1.92, 7.24, 0, 0.15)
  b.box(fire, 0, 3.37, -1.86, 4.45, 0.33, 5.73, 0, 0.09)
  b.box(windowTint, 0, 4.15, -1.86, 4.13, 1.39, 5.19, 0, 0.18)
  b.box(paint, 0, 4.98, -1.86, 4.58, 0.22, 5.7, 0, 0.07)
  b.box(steel, 0, 6.54, -1.2, 0.15, 3.15, 0.15)
  b.box(steel, 0, 7.14, -1.2, 2.82, 0.09, 0.09)
  b.box(paint, 0, 7.47, -1.2, 1.65, 0.17, 0.22)
  b.box(0xffffd0, 0, 8.16, -1.2, 0.17, 0.15, 0.17)
  for (const k of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      b.box(paint, k * 2.065, 4.14, -4 + j * 1.08, 0.11, 1.42, 0.105)
      b.box(windowTint, k * 1.99, 2.61, -4 + j * 1.11, 0.04, 0.5, 0.74)
      b.box(black, k * r, 1, -5 + j * 3.1, 0.22, 0.81, 0.44, 0, 0.1)
    }
    for (let i = 0; i < 11; i++)
      b.box(steel, k * (r - 0.12), 1.92, -5.4 + i * 1.38, 0.055, 1.06, 0.055)
    for (const y of [1.92, 2.42]) b.box(steel, k * (r - 0.12), y, 1.5, 0.055, 0.055, 13.9)
    b.box(fire, k * 1.12, 3.28, 2.36, 0.8, 3.65, 1.14, -0.13, 0.08)
    b.box(black, k * 1.12, 5.06, 2.12, 0.84, 0.51, 1.18, -0.13, 0.08)
    b.box(k > 0 ? 0x3ce08b : 0xff3322, k * 2.2, 5.2, -3.9, 0.18, 0.19, 0.26)
    for (let j = 0; j < 3; j++)
      b.box(steel, k * 0.96, 1.76, 4.17 + j * 1.46, 1.73, 0.62, 1.31, 0, 0.065)
    b.box(fire, k * 1.67, 2.32, 7.92, 0.22, 1.85, 0.26)
    b.disk(black, k * 1.67, 3.18, 7.92, 0.18, 0.31)
  }
  for (let i = -2; i <= 2; i++) {
    b.box(paint, i * 0.74, 4.13, 0.735, 0.095, 1.42, 0.12)
    b.box(paint, i * 0.74, 4.13, -4.45, 0.095, 1.42, 0.12)
  }
  b.box(steel, 0, 2.33, 2.14, 1.04, 1.65, 0.05)
  b.box(windowTint, 0, 2.61, 2.18, 0.59, 0.58, 0.04)
  // Rescue rings, davits, mooring equipment and the stern boarding ladder.
  for (const sign of [-1, 1]) {
    const x = sign * 1.96
    b.colorize(
      new T.TorusGeometry(0.375, 0.082, 8, 24).toNonIndexed().translate(x, 2.12, 8.51),
      fire,
    )
    for (const a of [0, Math.PI / 2, Math.PI, 1.5 * Math.PI])
      b.box(paint, x + 0.37 * Math.cos(a), 2.12 + 0.37 * Math.sin(a), 8.52, 0.16, 0.16, 0.16)
    for (const z of [-4.6, 7.35]) {
      b.box(black, x, 1.54, z, 0.54, 0.12, 0.73)
      for (const dz of [-0.18, 0.18]) {
        b.box(steel, x, 1.73, z + dz, 0.14, 0.36, 0.14)
        b.box(black, x, 1.92, z + dz, 0.24, 0.06, 0.24)
      }
    }
    b.box(black, sign * 0.43, 1.06, 9.11, 0.06, 2.45, 0.06)
    b.box(steel, sign * 1.13, 6.05, -1.2, 0.044, 1.82, 0.044)
    for (let i = 0; i < 6; i++)
      b.box(black, sign * 1.12, 4.12 + 0.1 * i, 2.83 - 0.012 * i, 0.62, 0.052, 0.055)
    b.disk(paint, sign * 1.68, 5.36, -2.2, 0.24, 0.44, true)
    b.disk(0xfff8d0, sign * 1.68, 5.36, -2.43, 0.2, 0.035, true)
  }
  for (let i = 0; i < 8; i++) b.box(steel, 0, 0.04 + i * 0.3, 9.11, 0.9, 0.055, 0.06)
  for (let i = 0; i < 7; i++) b.box(steel, 0, 5.37 + i * 0.26, -1.11, 0.89, 0.036, 0.06)
  return b.mesh(0.22, 0.45)
}
