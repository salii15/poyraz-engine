import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Entity, Level } from './format'
const pi = Math.PI
// Bake component shapes into a single coloured geometry to limit draw calls.
class Model {
  parts: T.BufferGeometry[] = []
  add(g: T.BufferGeometry, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    const a = g.index ? g.toNonIndexed() : g
    // Preserve each part's UVs for tiled PBR textures.
    a.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    const col = new T.Color(c),
      values = new Float32Array(a.getAttribute('position').count * 3)
    for (let i = 0; i < values.length; i += 3) col.toArray(values, i)
    a.setAttribute('color', new T.BufferAttribute(values, 3))
    this.parts.push(a)
  }
  box(c: string, x: number, y: number, z: number, w: number, h: number, d: number, r = 0, a = 0) {
    this.add(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      0,
      0,
      a,
    )
  }
  cyl(c: string, x: number, y: number, z: number, b: number, t: number, h: number, n = 9) {
    const g = new T.CylinderGeometry(t, b, h, n).toNonIndexed()
    g.computeVertexNormals()
    this.add(g, c, x, y, z)
  }
  gem(c: string, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
    this.add(new T.DodecahedronGeometry(1).rotateY(x * y).scale(w, h, d), c, x, y, z, 0, 0, tilt)
  }
  mesh() {
    const g = mergeGeometries(this.parts)
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 }))
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}
const white = '#fff8df',
  dark = '#182642',
  leather = '#72392c',
  brass = '#ffbf32'
function tint(color: string, v: number) {
  return '#' + new T.Color(color).multiplyScalar(v).getHexString()
}

export function asset(e: Entity, theme: Level['theme']) {
  const c = e.color,
    m = new Model(),
    root = new T.Group()
  switch (e.kind) {
    case 'hero':
      for (const s of [-1, 1]) {
        m.box(dark, s * 0.195, 0.21, 0, 0.28, 0.42, 0.34, 0.09)
        m.box(white, s * 0.195, 0.13, 0.064, 0.32, 0.24, 0.44, 0.09)
        m.box(c, s * 0.423, 0.59, 0, 0.23, 0.41, 0.37, 0.11, s * 0.21)
        m.box(dark, s * 0.45, 0.41, 0.05, 0.215, 0.215, 0.29, 0.09)
      }
      m.box(white, 0, 0.61, 0, 0.66, 0.62, 0.47, 0.16)
      m.box('#3e5bb2', 0, 0.61, -0.31, 0.63, 0.65, 0.3, 0.1)
      m.box(c, 0, 0.84, 0, 0.74, 0.21, 0.61, 0.095)
      m.box(white, 0, 1.29, 0, 1.04, 0.85, 0.85, 0.29)
      m.box(dark, 0, 1.26, 0.334, 0.89, 0.55, 0.28, 0.127)
      for (const s of [-1, 1]) {
        m.box('#50ffff', s * 0.173, 1.28, 0.478, 0.085, 0.185, 0.035, 0.018)
        m.box(c, s * 0.513, 1.27, 0, 0.145, 0.38, 0.39, 0.068)
      }
      m.cyl(dark, 0.28, 1.77, 0, 0.024, 0.024, 0.28)
      m.gem(c, 0.28, 1.925, 0, 0.103, 0.103, 0.103)
      m.box(c, 0, 0.63, 0.243, 0.22, 0.15, 0.037, 0.02)
      break
    case 'crystal': {
      const geo = new T.LatheGeometry(
        [
          new T.Vector2(0, 0.28),
          new T.Vector2(0.34, 0.82),
          new T.Vector2(0.3, 1.2),
          new T.Vector2(0, 1.56),
        ],
        6,
      ).toNonIndexed()
      geo.computeVertexNormals()
      m.add(geo, c, 0, 0, 0)
      for (const s of [-1, 1]) {
        m.add(
          new T.OctahedronGeometry(0.1).scale(0.52, 1.54, 0.52),
          '#fff7a9',
          s * 0.47,
          0.94 + s * 0.31,
          0,
        )
      }
      break
    }
    case 'pine':
      m.cyl(leather, 0, 0.73, 0, 0.21, 0.135, 1.46)
      for (let i = 0; i < 3; i++) {
        const r = 1.09 - i * 0.199
        m.cyl(tint(c, [0.69, 1, 1.55][i]!), 0, 1.34 + i * 0.74, 0, r, 0.05, 1.75, 9)
        if (theme === 'snow') m.cyl('#e5fbff', 0, 1.57 + i * 0.74, 0, r * 0.84, 0, 1.49, 9)
      }
      break
    case 'rock':
      m.gem(c, 0, 0.41, 0, 1.04, 0.84, 0.83, 0.13)
      m.gem(tint(c, 1.26), 0.63, 0.19, 0.37, 0.42, 0.46, 0.54, -0.18)
      break
    case 'bush':
      for (const i of [-1, 1, 0])
        m.gem(tint(c, 1 + i * 0.26), i * 0.54, 0.34, 0.12 * i, 0.52, 0.62 - i * i * 0.18, 0.61)
      break
    case 'crate':
      m.box(c, 0, 0.62, 0, 1.19, 1.19, 1.19, 0.06)
      for (const s of [-1, 1]) {
        m.box(leather, 0, 0.62, s * 0.607, 1.52, 0.12, 0.065, 0, 0.78)
        m.box(leather, 0, 0.62, s * 0.608, 1.52, 0.12, 0.065, 0, -0.78)
        m.box(tint(c, 1.5), 0, 0.62 + s * 0.55, 0, 1.28, 0.13, 1.28)
      }
      break
    case 'pillar':
      m.box(c, 0, 0.16, 0, 1.23, 0.32, 1.23, 0.07)
      m.cyl(c, 0, 1.43, 0, 0.58, 0.52, 2.33, 8)
      m.box(c, 0, 2.63, 0, 1.33, 0.34, 1.33, 0.08)
      m.cyl(brass, 0, 2.35, 0, 0.57, 0.57, 0.15)
      break
    case 'chest':
      m.box(c, 0, 0.5, 0, 1.37, 0.98, 0.91, 0.14)
      for (const s of [-1, 1]) m.box(brass, s * 0.47, 0.5, 0, 0.14, 1.02, 0.95, 0.05)
      m.box(dark, 0, 0.54, 0, 1.41, 0.095, 0.94)
      m.box(brass, 0, 0.54, 0.49, 0.27, 0.3, 0.068, 0.034)
      break
    case 'spike':
      for (const s of [-1, 0, 1]) m.cyl(c, s * 0.38, 0.46, 0, 0.22, 0, 0.92, 7)
      break
    case 'fence':
      for (const s of [-1, 0, 1]) m.box(c, s * 0.98, 0.51, 0, 0.22, 1, 0.23, 0.035)
      for (const y of [0.32, 0.76]) m.box(tint(c, 1.4), 0, y, 0.094, 2.26, 0.19, 0.14, 0.03)
      break
    case 'mushroom':
      m.cyl(white, 0, 0.36, 0, 0.22, 0.135, 0.72)
      m.gem(c, 0, 0.73, 0, 0.66, 0.42, 0.66)
      for (let i = 0; i < 7; i++)
        m.gem(white, Math.sin(i * 2.4) * 0.41, 0.96, Math.cos(i * 2.4) * 0.41, 0.104, 0.095, 0.1)
      break
    case 'gate': {
      const stone = theme === 'desert' ? '#bd6652' : '#7582ad'
      for (let i = 0; i < 13; i++) {
        const a = (i * pi) / 12
        m.box(
          i % 2 ? stone : tint(stone, 1.35),
          Math.cos(a) * 1.37,
          1.35 + Math.sin(a) * 1.37,
          0,
          0.334,
          0.53,
          0.67,
          0.045,
          a - pi / 2,
        )
      }
      for (const s of [-1, 1]) {
        m.box(stone, s * 1.37, 0.64, 0, 0.53, 1.38, 0.66, 0.045)
        m.box(tint(stone, 0.78), s * 1.37, 0.24, 0, 0.87, 0.48, 1, 0.065)
        m.box(brass, s * 1.37, 1.18, 0, 0.6, 0.14, 0.74, 0.018)
        m.add(new T.OctahedronGeometry(0.235).scale(0.78, 1.27, 1), c, s * 1.37, 0.8, 0.36)
      }
      m.add(new T.OctahedronGeometry(0.38).scale(0.77, 1.24, 1), brass, 0, 2.83, 0.36)
      const portal = new T.Mesh(
        new T.PlaneGeometry(2.37, 2.7),
        new T.ShaderMaterial({
          side: T.DoubleSide,
          transparent: true,
          uniforms: { clock: { value: 0 }, color: { value: new T.Color(c) } },
          vertexShader:
            'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `varying vec2 v;uniform float clock;uniform vec3 color;void main(){
      vec2 p=(v-.5)*vec2(2.,2.29);float r=length(vec2(p.x,max(0.,p.y)));if(r>1.)discard;
      float f=sin(13.*length(p)+clock*2.+3.*atan(p.y,p.x+.001));
      gl_FragColor=vec4(mix(color,vec3(1.),.15+.15*f+.46*pow(r,8.)+.28*(1.-length(p))),.91);
    }`,
        }),
      )
      portal.name = 'portal'
      portal.position.y = 1.35
      root.add(portal)
      break
    }
  }
  const main = m.mesh()
  if (e.kind === 'crystal') {
    main.material.emissive.set(c)
    main.material.emissiveIntensity = 0.42
    main.material.metalness = 0.24
    main.material.roughness = 0.29
  }
  root.add(main)
  return root
}
export function environment(theme: Level['theme']) {
  const m = new Model()
  let seed = 781
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const [grass, darker, path, stone] = {
    forest: ['#99cf50', '#70af42', '#edd398', '#67708a'],
    snow: ['#d3edff', '#76b7e4', '#94c7ef', '#596891'],
    desert: ['#ffca76', '#e3914b', '#e7a056', '#b85d49'],
  }[theme] as [string, string, string, string]
  m.box(stone, 0, -1.68, 0, 17.45, 2.89, 17.42, 1.23)
  m.box(darker, 0, -0.58, 0, 17.63, 1.02, 17.62, 0.47)
  m.box(grass, 0, -0.28, 0, 17.59, 0.56, 17.58, 0.26)
  for (let i = 0; i < 128; i++) {
    const a = (i * pi) / 64,
      x = Math.cos(a),
      z = Math.sin(a),
      r = 8.36 / Math.max(Math.abs(x), Math.abs(z))
    m.gem(
      tint(stone, 0.55 + rand() * 0.78),
      r * x,
      -1.86,
      r * z,
      0.58 + rand(),
      1.1 + rand() * 0.72,
      0.86 + rand() * 0.4,
    )
  }
  for (let i = 0; i < 27; i++) {
    const z = 7.6 - i * 0.52
    m.cyl(
      tint(path, 0.94 + 0.09 * rand()),
      0.29 * Math.sin(z),
      0.012 + i * 0.00069,
      z,
      1.12 + rand() * 0.33,
      1.11 + rand() * 0.3,
      0.038,
      9,
    )
    if (i % 2) m.cyl('#faebc8', rand() * 1.05 - 0.52, 0.062, z, 0.35, 0.35, 0.035, 7)
  }
  for (let i = 0; i < 150; i++) {
    const x = rand() * 16 - 8,
      z = rand() * 16 - 8
    if (Math.abs(x) < 1.58) continue
    m.cyl(
      tint(grass, 0.83 + rand() * 0.27),
      x,
      0.001 + i * 0.0001,
      z,
      0.17 + rand() * 0.62,
      0.22 + rand() * 0.52,
      0.012,
      8,
    )
  }
  for (let i = 0; i < 370; i++) {
    const x = rand() * 17 - 8.5,
      z = rand() * 17 - 8.5
    if (Math.abs(x) < 1.33) continue
    const h = 0.08 + rand() * 0.26
    const c = tint(darker, 0.75 + rand() * 0.62)
    for (let j = -1; j <= 1; j++)
      m.add(new T.ConeGeometry(0.052, h, 3), c, x + j * 0.061, h * 0.51, z, 0, 0, -j * 0.52)
    if (i % 4 === 0)
      m.add(new T.IcosahedronGeometry(0.076), ['#fff9d3', '#ffb11d', '#ff7369'][i % 3]!, x, h, z)
  }
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4,
      d = 19 + rand() * 21
    const x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      y = rand() * 6 - 5
    m.cyl(stone, x, y - 2, z, 0.21, 3, 4, 8)
    m.cyl(grass, x, y, z, 3.15, 3, 0.5, 8)
    for (let j = -1; j <= 1; j++)
      m.cyl(darker, x + j * 1.22, y + 1.25, z, 0.99, 0, 2 + rand() * 4, 7)
  }
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      r = 18 + rand() * 27,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      y = rand() * 8 - 9
    for (const s of [-1, 0, 1])
      m.gem('#ffffff', x + s * 1.68, y + (s ? 0 : 0.75), z, 2.3, 1.13 + (s ? 0 : 0.67), 1.85)
  }
  const terrain = m.mesh()
  terrain.name = 'terrain'
  return terrain
}
