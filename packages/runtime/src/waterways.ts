import * as T from 'three'
import { curve, type Path } from './paths.ts'

function river(points: T.Vector3[], width: number) {
  const vertices: number[] = [],
    uv: number[] = [],
    index: number[] = []
  let len = 0
  points.forEach((p, i) => {
    const prev = points[i - 1] ?? p,
      next = points[i + 1] ?? p
    const dir = next.clone().sub(prev).setY(0).normalize()
    len += p.distanceTo(prev)
    for (const k of [-1, 1]) {
      vertices.push(p.x + (k * dir.z * width) / 2, p.y, p.z - (k * dir.x * width) / 2)
      uv.push((k * width) / 2, len)
    }
    const j = i * 2
    if (i) index.push(j - 2, j - 1, j, j, j - 1, j + 1)
  })
  // Round the open ends to meet the same radial bank used by the heightfield.
  for (const end of [0, 1]) {
    const p = points[end ? points.length - 1 : 0]!
    const dir = p
      .clone()
      .sub(points[end ? points.length - 2 : 1]!)
      .setY(0)
      .normalize()
    const center = vertices.length / 3
    vertices.push(p.x, p.y, p.z)
    uv.push(0, end ? len : 0)
    for (let i = 0; i <= 16; i++) {
      const angle = (Math.PI * i) / 16
      const a = (Math.cos(angle) * width) / 2,
        b = (Math.sin(angle) * width) / 2
      vertices.push(p.x + dir.z * a + dir.x * b, p.y, p.z - dir.x * a + dir.z * b)
      uv.push(end ? a : -a, end ? len + b : -b)
      if (i) index.push(center, center + i, center + i + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  return geo
}
export class Waterways {
  root = new T.Group()
  private meshes: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = []
  private time: { value: number }
  constructor(time: { value: number }) {
    this.time = time
  }
  sync(paths: Path[]) {
    this.clear()
    for (const p of paths) {
      if (p.kind !== 'lake' && p.kind !== 'river') continue
      const pts = curve(p)
      if (!pts.length) continue
      const lake = p.kind === 'lake'
      const geo = lake
        ? new T.ShapeGeometry(new T.Shape(pts.slice(0, -1).map((v) => new T.Vector2(v.x, -v.z))))
            .rotateX(-Math.PI / 2)
            .translate(0, pts[0]!.y, 0)
        : river(pts, p.width)
      const mat = new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        uniforms: {
          time: this.time,
          flow: { value: lake ? 0.21 : 1.7 },
          bank: { value: lake ? 1e5 : p.width * 0.5 },
        },
        vertexShader: `varying vec2 st; varying vec3 wp;
 void main(){st=uv; wp=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 st; varying vec3 wp; uniform float time,flow,bank;
 void main(){
 vec2 p=st-vec2(time*.11,time*flow);
 p+=.26*sin(p.yx*2.+time*.7)+.13*sin(p*3.4-p.yx);
 float wave=sin(p.y*6.+sin(p.x*4.2+time))+sin(dot(p,vec2(5.,9.))+sin(p.y*2.));
 vec3 view=normalize(cameraPosition-wp);
 float f=pow(1.-abs(view.y),3.);
 vec3 col=mix(vec3(.008,.108,.14),vec3(.48,.79,.94),f)+wave*.013;
 col+=vec3(.47,.73,.77)*(smoothstep(1.91,2.,wave)*.48+smoothstep(bank-.5,bank,abs(st.x)+.13*wave));
 gl_FragColor=vec4(col,.81+.16*f);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
      })
      const mesh = new T.Mesh(geo, mat)
      this.meshes.push(mesh)
      this.root.add(mesh)
    }
  }
  clear() {
    for (const m of this.meshes) {
      m.geometry.dispose()
      m.material.dispose()
      m.removeFromParent()
    }
    this.meshes = []
  }
}
export class PathGuide {
  root = new T.Group()
  private line = new T.Line(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      color: 0x49f9cb,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  private handles = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      size: 10,
      transparent: true,
      sizeAttenuation: false,
      color: 0xffce58,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  constructor() {
    this.line.renderOrder = 52
    this.handles.renderOrder = 53
    this.root.add(this.line, this.handles)
  }
  show(p?: Path) {
    this.root.visible = !!p?.points.length
    if (!p?.points.length) return
    this.handles.geometry.dispose()
    this.line.geometry.dispose()
    const samples = curve(p)
    const pts = p.points.map(
      ({ x, y, z }, i) =>
        samples[i * 10] ?? new T.Vector3(x, (p.kind === 'lake' ? p.points[0]!.y : y) + p.offset, z),
    )
    this.handles.geometry = new T.BufferGeometry().setFromPoints(pts)
    this.line.geometry = new T.BufferGeometry().setFromPoints(samples.length ? samples : pts)
  }
  dispose() {
    for (const obj of [this.line, this.handles]) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
  }
}
