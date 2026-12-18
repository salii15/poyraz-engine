import * as T from 'three'
import type { Level } from './format'
import { lightingKey, fixed, baked } from './lighting'
import type { Detail } from './lod'
type Bake = NonNullable<Level['bake']>
function canvas(width: number, height: number) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c.getContext('2d', { willReadFrequently: true })!
}
const region = (level: Level) => (level.coast ? new T.Vector2(24, 180) : new T.Vector2(18, 18))
// Project the authored triangles along the sun onto the flat playable surface.
// All paths have one winding, so overlapping silhouettes are a union.
function project(
  ctx: CanvasRenderingContext2D,
  space: T.Vector2,
  sun: T.Vector3,
  g: T.BufferGeometry,
  matrix: T.Matrix4,
  contact: boolean,
) {
  const pos = g.getAttribute('position')
  const v = new T.Vector3()
  const stride = pos.count
  const coords = new Float32Array(stride * 3)
  for (let i = 0; i < stride; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(matrix)
    const h = Math.max(0, v.y - 0.075)
    coords[i * 3] = ((v.x - (contact ? 0 : (sun.x * h) / sun.y)) / space.x + 0.5) * ctx.canvas.width
    coords[i * 3 + 1] =
      ((v.z - (contact ? 0 : (sun.z * h) / sun.y)) / space.y + 0.5) * ctx.canvas.height
    coords[i * 3 + 2] = h
  }
  ctx.beginPath()
  const count = g.index?.count ?? stride
  for (let i = 0; i + 2 < count; i += 3) {
    const a = (g.index?.getX(i) ?? i) * 3,
      b = (g.index?.getX(i + 1) ?? i + 1) * 3,
      c = (g.index?.getX(i + 2) ?? i + 2) * 3
    if (contact && Math.min(coords[a + 2]!, coords[b + 2]!, coords[c + 2]!) > 0.55) continue
    const ax = coords[a]!,
      ay = coords[a + 1]!,
      bx = coords[b]!,
      by = coords[b + 1]!,
      cx = coords[c]!,
      cy = coords[c + 1]!
    const winding = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (Math.abs(winding) < 0.00001) continue
    ctx.moveTo(ax, ay)
    if (winding > 0) {
      ctx.lineTo(bx, by)
      ctx.lineTo(cx, cy)
    } else {
      ctx.lineTo(cx, cy)
      ctx.lineTo(bx, by)
    }
    ctx.closePath()
    if (i % 6000 === 5997) {
      ctx.fill()
      ctx.beginPath()
    }
  }
  ctx.fill()
}
// Separable box filter in texel space. Independent X/Z scales keep coast penumbrae round.
function filter(ctx: CanvasRenderingContext2D, meters: number, space: T.Vector2) {
  const { width: w, height: h } = ctx.canvas
  const bytes = ctx.getImageData(0, 0, w, h).data
  const a = new Float32Array(w * h),
    b = new Float32Array(w * h)
  for (let i = 0; i < a.length; i++) a[i] = bytes[i * 4 + 3]! / 255
  function pass(
    src: Float32Array,
    dst: Float32Array,
    n: number,
    lines: number,
    step: number,
    offset: number,
    radius: number,
  ) {
    const r = Math.max(1, Math.round(radius))
    for (let j = 0; j < lines; j++) {
      const start = j * offset
      let sum = 0
      for (let i = -r; i < n; i++) {
        if (i + r < n) sum += src[start + (i + r) * step]!
        if (i > r) sum -= src[start + (i - r - 1) * step]!
        if (i >= 0) dst[start + i * step] = sum / (2 * r + 1)
      }
    }
  }
  for (let k = 0; k < 2; k++) {
    pass(a, b, w, h, 1, w, (w * meters) / space.x)
    pass(b, a, h, w, w, 1, (h * meters) / space.y)
  }
  return a
}
export async function bakeGround(
  level: Level,
  details: Map<string, Detail>,
  sun: T.Vector3,
  tower: T.Mesh | undefined,
  resolution: Bake['resolution'],
) {
  const w = level.coast ? Math.max(128, resolution / 4) : resolution,
    h = resolution
  const area = region(level)
  const direct = canvas(w, h),
    contact = canvas(w, h)
  const items = level.entities.filter((e) => fixed(e, level))
  if (!items.length && !tower) throw Error('Önce sabit bir nesne ekleyin.')
  if (items.some((e) => !details.has(e.id))) throw Error('Sabit modellerin yüklenmesini bekleyin.')
  const parts: { geometry: T.BufferGeometry; matrix: T.Matrix4 }[] = []
  for (const e of items) parts.push(...details.get(e.id)!.casters())
  if (tower) {
    tower.updateWorldMatrix(true, false)
    parts.push({ geometry: tower.geometry, matrix: tower.matrixWorld.clone() })
  }
  let last = performance.now()
  for (const p of parts) {
    project(direct, area, sun, p.geometry, p.matrix, false)
    project(contact, area, sun, p.geometry, p.matrix, true)
    if (performance.now() - last > 20) {
      await new Promise((r) => setTimeout(r, 0))
      last = performance.now()
    }
  }
  const sunMask = filter(direct, 0.045, area),
    ao = filter(contact, 0.24, area)
  const image = direct.createImageData(w, h)
  for (let i = 0; i < w * h; i++) {
    const occ = ao[i]!,
      vis = sunMask[i]!
    image.data[i * 4] = 255 * (1 - vis * 0.94)
    image.data[i * 4 + 1] = 255 * (1 - occ * 0.67)
    image.data[i * 4 + 2] = 255 * (1 - vis * 0.56 - occ * 0.3)
    image.data[i * 4 + 3] = 255
  }
  direct.putImageData(image, 0, 0)
  const data = direct.canvas.toDataURL('image/png').split(',')[1]!
  return {
    key: lightingKey(level),
    resolution,
    data,
    count: items.length + Number(!!tower),
    enabled: true,
    strength: 1,
  } satisfies Bake
}

// Attach the baked lighting to the existing ground shader, preserving its PBR pipeline.
export class GroundLighting {
  private undo: (() => void)[] = []
  private texture?: T.Texture
  private active?: Bake
  private power = { value: 1 }
  private targets: T.Mesh[] = []
  apply(level: Level, targets: T.Mesh[]) {
    const value = baked(level)
    this.power.value = value?.strength ?? 1
    if (value === undefined && !this.active) return
    if (this.active && value?.data === this.active.data && this.targets[0] === targets[0]) return
    this.clear()
    if (!value) return
    this.targets = targets
    this.active = value
    const tex = new T.TextureLoader().load('data:image/png;base64,' + value.data)
    tex.flipY = false
    this.texture = tex
    const area = region(level)
    for (const target of targets) {
      const mat = target.material as T.MeshStandardMaterial
      const original = mat.onBeforeCompile,
        key = mat.customProgramCacheKey
      const variant = key.call(mat) + '-ground-v1'
      mat.customProgramCacheKey = () => variant
      mat.onBeforeCompile = (program, renderer) => {
        original.call(mat, program, renderer)
        Object.assign(program.uniforms, {
          pzLight: { value: tex },
          pzArea: { value: area },
          pzStrength: this.power,
        })
        program.vertexShader =
          'varying vec3 pzWorld;\n' +
          program.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n pzWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
          )
        program.fragmentShader =
          'varying vec3 pzWorld; uniform sampler2D pzLight; uniform vec2 pzArea; uniform float pzStrength;\n' +
          program.fragmentShader.replace(
            '#include <aomap_fragment>',
            `
        #include <aomap_fragment>
        vec2 groundUV=pzWorld.xz/pzArea+.5;
        float inside=1.-step(.5,max(abs(groundUV.x-.5),abs(groundUV.y-.5)));
        vec3 illumination=mix(vec3(1.),texture2D(pzLight,groundUV).rgb,inside*pzStrength);
        reflectedLight.directDiffuse*=illumination.r;
        reflectedLight.directSpecular*=illumination.r;
        reflectedLight.indirectDiffuse*=illumination.g;
        reflectedLight.indirectSpecular*=illumination.b;
       `,
          )
      }
      mat.needsUpdate = true
      this.undo.push(() => {
        mat.customProgramCacheKey = key
        mat.onBeforeCompile = original
        mat.needsUpdate = true
      })
    }
  }
  clear() {
    for (const restore of this.undo) restore()
    this.undo = []
    this.texture?.dispose()
    this.texture = undefined
    this.active = undefined
    this.targets = []
  }
}
