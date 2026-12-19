import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { axles, parking, type Rover } from '../vehicle'

const olive = 0x737651,
  charcoal = 0x232726,
  black = 0x121516,
  sand = 0xb6ac81,
  amber = 0xffac29
// Batch fixed parts by surface. Moving wheels stay in separate coordinate spaces.
export function builder() {
  const parts: T.BufferGeometry[] = []
  function colorize(geo: T.BufferGeometry, color: number) {
    const c = new T.Color(color),
      a = new Float32Array(geo.getAttribute('position').count * 3)
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i)
    geo.setAttribute('color', new T.BufferAttribute(a, 3))
    parts.push(geo)
  }
  function box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    pitch = 0,
    r = 0,
  ) {
    const geo = r
      ? new RoundedBoxGeometry(w, h, d, 1, r)
      : new T.BoxGeometry(w, h, d).toNonIndexed()
    colorize(geo.rotateX(pitch).translate(x, y, z), color)
  }
  function disk(
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    width: number,
    rear = false,
  ) {
    const geo = new T.CylinderGeometry(r, r, width, 24).toNonIndexed()
    if (rear) geo.rotateX(Math.PI / 2)
    else geo.rotateZ(Math.PI / 2)
    colorize(geo.translate(x, y, z), color)
  }
  function mesh(metalness = 0.24, roughness = 0.65) {
    const geometry = mergeGeometries(parts)
    parts.forEach((p) => p.dispose())
    const m = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ vertexColors: true, metalness, roughness }),
    )
    m.receiveShadow = m.castShadow = true
    return m
  }
  return { box, disk, mesh, colorize }
}
export function makeRover() {
  const root = new T.Group()
  const { box, disk, mesh } = builder(),
    glass = builder()
  box(black, 0, -0.22, 0, 1.48, 0.39, 4.13)
  box(olive, 0, 0.15, 0, 1.88, 0.6, 4.2, 0, 0.08)
  box(olive, 0, 0.49, -1.57, 1.83, 0.15, 1.01, -0.096, 0.05)
  box(olive, 0, 0.66, 0.54, 1.78, 0.59, 2.91, 0, 0.065)
  box(olive, 0, 1.23, 0.54, 1.87, 0.13, 3.03, 0, 0.05)
  glass.box(0x264650, 0, 0.88, -0.945, 1.7, 0.6, 0.075, 0.32)
  box(black, 0, 0.88, -0.99, 0.044, 0.65, 0.08, 0.32)
  box(charcoal, 0, 0.19, -2.1, 0.94, 0.42, 0.09)
  for (let i = -4; i <= 4; i++) box(olive, i * 0.103, 0.2, -2.16, 0.05, 0.38, 0.05)
  for (const s of [-1, 1]) {
    box(charcoal, 0, -0.13, 2.13 * s, 2.08, 0.26, 0.18, 0, 0.04)
    box(charcoal, s * 0.95, -0.22, 0, 0.29, 0.09, 1.88)
    box(0xffedb9, s * 0.695, 0.26, -2.12, 0.34, 0.17, 0.084, 0, 0.022)
    box(0xba2615, s * 0.802, 0.15, 2.12, 0.16, 0.31, 0.064)
    box(amber, s * 0.802, 0.31, 2.13, 0.16, 0.08, 0.064)
    box(charcoal, s * 0.975, 0.85, -0.85, 0.3, 0.04, 0.044)
    box(black, s * 1.115, 0.85, -0.85, 0.13, 0.26, 0.13, 0, 0.035)
    box(olive, s * 0.875, 0.865, -0.92, 0.11, 0.69, 0.12, 0.32)
    for (const z of [-0.36, 0.59, 1.53]) {
      box(charcoal, s * 0.903, 0.84, z, 0.053, 0.65, 0.92)
      glass.box(0x284752, s * 0.943, 0.84, z, 0.04, 0.49, 0.775)
      box(olive, s * 0.937, 0.253, z, 0.068, 0.59, 0.907, 0, 0.023)
      box(charcoal, s * 0.985, 0.424, z + 0.25, 0.04, 0.05, 0.17)
      for (const y of [0.12, 0.37]) box(charcoal, s * 0.985, y, z - 0.4, 0.034, 0.068, 0.09)
    }
    for (const z of [-1.39, 1.38]) {
      box(olive, s * 0.969, 0.19, z, 0.38, 0.127, 1.25, 0, 0.05)
      box(black, s * 0.94, -0.386, z + 0.55, 0.32, 0.58, 0.062)
    }
    box(charcoal, s * 0.78, 1.36, 0.61, 0.07, 0.065, 2.53)
    for (const z of [-0.52, 0.52, 1.65]) box(black, s * 0.78, 1.301, z, 0.073, 0.16, 0.088)
    box(olive, s * 0.785, 0.85, 1.98, 0.22, 0.72, 0.105)
  }
  for (const z of [-0.52, 1.65]) box(charcoal, 0, 1.36, z, 1.62, 0.064, 0.065)
  box(0x525239, 0, 1.512, 1.12, 1.33, 0.27, 0.85, 0, 0.05)
  for (const x of [-0.42, 0.42]) box(black, x, 1.52, 1.12, 0.08, 0.27, 0.86)
  glass.box(0x233742, 0, 0.86, 2, 1.38, 0.55, 0.08)
  disk(black, 0, 0.46, 2.21, 0.445, 0.31, true)
  disk(olive, 0, 0.46, 2.38, 0.292, 0.04, true)
  disk(charcoal, 0, 0.46, 2.405, 0.116, 0.06, true)
  box(olive, -0.64, 0.46, 2.21, 0.344, 0.59, 0.212, 0, 0.03)
  box(charcoal, -0.64, 0.46, 2.21, 0.071, 0.6, 0.226)
  box(black, 0.776, 1.76, 1.65, 0.022, 1.37, 0.022)
  box(amber, 0.776, 2.427, 1.65, 0.038, 0.078, 0.038)
  const body = mesh()
  body.add(glass.mesh(0.73, 0.13))
  body.position.set(parking.x, 0.83, parking.z)
  root.add(body)
  const tire = builder()
  tire.disk(black, 0, 0, 0, 0.415, 0.336)
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI) / 13
    tire.box(charcoal, 0, 0.413 * Math.cos(a), 0.413 * Math.sin(a), 0.35, 0.048, 0.073, a)
  }
  for (const s of [-1, 1]) {
    tire.disk(olive, s * 0.173, 0, 0, 0.259, 0.029)
    tire.disk(charcoal, s * 0.19, 0, 0, 0.128, 0.042)
    for (let i = 0; i < 8; i++)
      tire.disk(
        sand,
        s * 0.197,
        0.177 * Math.cos(i * 0.785),
        0.177 * Math.sin(i * 0.785),
        0.019,
        0.02,
      )
  }
  const wheel = tire.mesh()
  const wheels = axles.map(([x, z]) => {
    const w = wheel.clone()
    w.position.set(x + parking.x, 0.51, z + parking.z)
    root.add(w)
    return w
  })
  function update(rover: Pick<Rover, 'body' | 'car'>) {
    const { position: p, quaternion: q } = rover.body
    body.position.set(p.x, p.y + 0.08, p.z)
    body.quaternion.set(q.x, q.y, q.z, q.w)
    wheels.forEach((w, i) => {
      rover.car.updateWheelTransform(i)
      const { position: p, quaternion: q } = rover.car.wheelInfos[i]!.worldTransform
      w.position.set(p.x, p.y + 0.08, p.z)
      w.quaternion.set(q.x, q.y, q.z, q.w)
    })
  }
  return { root, update }
}

export function checkpoint(finish: boolean) {
  const group = new T.Group()
  const { mesh, box } = builder()
  const paint = finish ? 0x50e6bd : amber
  for (const s of [-1, 1]) {
    box(charcoal, 4.15 * s, 2.23, 0, 0.185, 4.46, 0.25)
    box(sand, 4.15 * s, 0.34, 0, 0.55, 0.68, 1.05)
    for (let i = 0; i < 5; i++) box(paint, 4.15 * s, 1 + i * 0.65, 0, 0.21, 0.24, 0.26)
    box(paint, 4.15 * s, 4.94, 0, 0.17, 0.28, 0.17)
  }
  box(olive, 0, 4.48, 0, 8.65, 0.65, 0.36)
  box(paint, 0, 4.16, 0, 8.65, 0.055, 0.38)
  for (let i = -3; i <= 3; i++) box(paint, i * 0.93, 4.48, 0.192, 0.55, 0.18, 0.03)
  group.add(mesh())
  return group
}

export function outpost() {
  const { mesh, box } = builder()
  for (const z of [-24, -63]) {
    for (const x of [8.3, 11.4])
      for (const s of [-1, 1]) {
        box(charcoal, x, 3.44, z + s * 1.5, 0.18, 6.88, 0.18)
        box(olive, x, 2.48, z, 0.15, 0.15, 5.66, s * 0.97)
      }
    box(olive, 9.85, 5.01, z, 4.4, 0.24, 4.4)
    box(sand, 9.85, 5.61, z, 3.5, 1.12, 3.5)
    box(0x213137, 9.85, 6.62, z, 3.47, 0.94, 3.47)
    box(olive, 9.85, 7.21, z, 4.1, 0.26, 4.1)
    box(charcoal, 9, 8.72, z, 0.05, 3.17, 0.05)
    box(amber, 9, 10.32, z, 0.12, 0.14, 0.12)
    for (let i = -2; i <= 2; i++) box(charcoal, 8.07, 6.62, z + i * 0.859, 0.09, 1, 0.082)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const dz = z + s * (4 + i * 2.5)
        box(0x9c9987, 7.92, 0.45, dz, 0.65, 0.89, 2.36)
        box(amber, 7.92, 0.72, dz, 0.68, 0.22, 2.37)
      }
  }
  return mesh()
}
