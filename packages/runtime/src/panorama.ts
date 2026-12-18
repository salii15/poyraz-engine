import * as T from 'three'
import { embeddedBytes } from './embedded.ts'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import type { Level } from './format'
import type { Graphics } from './graphics'
type Panorama = NonNullable<Level['panorama']>

function decode(buffer: ArrayBuffer) {
  const header = new TextDecoder('ascii').decode(
    new Uint8Array(buffer, 0, Math.min(4096, buffer.byteLength)),
  )
  const match = /\n-Y +(\d+) +\+X +(\d+)\r?\n/.exec(header)
  const w = Number(match?.[2]),
    h = Number(match?.[1])
  if (
    !match ||
    !/^#\?(RADIANCE|RGBE)\s/.test(header) ||
    w !== h * 2 ||
    h < 32 ||
    w > 4096 ||
    /[+-][XY]\s+\d+/.test(header.slice(0, match.index))
  )
    throw Error('2:1 oranında, en fazla 4096 × 2048 Radiance HDR seçin.')
  const image = new HDRLoader().setDataType(T.HalfFloatType).parse(buffer)
  if (image.width !== w || image.height !== h || image.data?.length !== w * h * 4)
    throw Error('HDR verisi eksik.')
  return { width: w, pixels: image.data as Uint16Array }
}
export async function importHDR(file: File): Promise<Panorama> {
  if (!file.name.toLowerCase().endsWith('.hdr') || file.size > 12 * 1024 * 1024)
    throw Error('En fazla 12 MiB .hdr dosyası seçin.')
  const raw = await file.arrayBuffer()
  const { width } = decode(raw)
  const bytes = new Uint8Array(raw)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return { name: file.name.slice(0, 96), width, data: btoa(binary) }
}

// Linear radiance in a lat/long image. The windows and solar disc exceed display white.
function generate(width: number, dusk: boolean) {
  const pixels = new Uint16Array(width * width * 2)
  const sun = new T.Vector3(-0.5, 0.13, -1).normalize()
  const dir = new T.Vector3(),
    sky = new T.Color(),
    warm = new T.Color(1, 0.46, 0.17)
  for (let y = 0; y < width / 2; y++) {
    const latitude = Math.PI * (0.5 - ((y + 0.5) * 2) / width)
    const h = Math.sin(latitude),
      r = Math.cos(latitude)
    for (let x = 0; x < width; x++) {
      const a = ((x + 0.5) / width - 0.5) * Math.PI * 2
      dir.set(r * Math.cos(a), h, r * Math.sin(a))
      if (dusk) {
        const d = dir.distanceTo(sun)
        sky.setRGB(0.075, 0.14, 0.27).multiplyScalar(h < 0 ? 0.36 : 1)
        const energy =
          1.6 * Math.exp(-7 * Math.abs(h)) +
          0.55 * Math.exp(-2 * d) +
          8 * Math.exp(-16 * d) +
          (d < 0.042 ? 80 : 0)
        sky.r += warm.r * energy
        sky.g += warm.g * energy
        sky.b += warm.b * energy
      } else {
        const panel =
          (Math.abs(dir.z) < 0.37 && h > 0.1 && h < 0.84 && dir.x > 0) ||
          (dir.z < -0.7 && Math.abs(dir.x) < 0.16 && h > -0.15 && h < 0.79)
        const v = panel ? 8 : h > 0.93 ? 3.8 : 0.085 + 0.33 * Math.max(h, 0)
        sky.setRGB(v * 0.94, v, v * 1.1)
        if (dir.x < -0.8 && Math.abs(dir.z) < 0.24 && h > -0.08 && h < 0.59) sky.setRGB(5, 3.8, 2.5)
      }
      const i = (y * width + x) * 4
      pixels[i] = T.DataUtils.toHalfFloat(sky.r)
      pixels[i + 1] = T.DataUtils.toHalfFloat(sky.g)
      pixels[i + 2] = T.DataUtils.toHalfFloat(sky.b)
      pixels[i + 3] = 0x3c00
    }
  }
  return pixels
}
function downsize(source: Uint16Array, width: number, target: number) {
  if (width === target) return source
  const pixels = new Uint16Array(target * target * 2)
  const scale = width / target
  // Box filtering preserves small highlights when reducing large panoramas.
  for (let y = 0; y < target / 2; y++)
    for (let x = 0; x < target; x++) {
      let r = 0,
        g = 0,
        b = 0,
        n = 0
      for (let j = Math.floor(y * scale); j < Math.floor((y + 1) * scale); j++)
        for (let k = Math.floor(x * scale); k < Math.floor((x + 1) * scale); k++) {
          const index = (j * width + k) * 4
          r += T.DataUtils.fromHalfFloat(source[index]!)
          g += T.DataUtils.fromHalfFloat(source[index + 1]!)
          b += T.DataUtils.fromHalfFloat(source[index + 2]!)
          n++
        }
      const i = (y * target + x) * 4
      pixels[i] = T.DataUtils.toHalfFloat(r / n)
      pixels[i + 1] = T.DataUtils.toHalfFloat(g / n)
      pixels[i + 2] = T.DataUtils.toHalfFloat(b / n)
      pixels[i + 3] = 0x3c00
    }
  return pixels
}
export class Radiance {
  private texture?: T.DataTexture
  private original?: T.Scene['background']
  private source?: string
  private width = 0
  restore(scene: T.Scene) {
    if (this.texture && scene.background === this.texture) scene.background = this.original ?? null
    this.original = undefined
  }
  apply(
    scene: T.Scene,
    g: Graphics,
    limit: number,
    file: Panorama | undefined,
    base: T.Texture | null,
  ) {
    const source = g.environment === 'custom' ? file?.data : g.environment
    if (source !== this.source || this.width !== limit) {
      this.clear()
      if (source && source !== 'scene') {
        let width = Math.min(1024, limit)
        let data: Uint16Array
        if (g.environment === 'custom') {
          const image = decode(embeddedBytes(source).buffer)
          width = Math.min(image.width, limit)
          data = downsize(image.pixels, image.width, width)
        } else data = generate(width, g.environment === 'dusk')
        const texture = new T.DataTexture(data, width, width / 2, T.RGBAFormat, T.HalfFloatType)
        texture.flipY = true
        texture.mapping = T.EquirectangularReflectionMapping
        texture.minFilter = texture.magFilter = T.LinearFilter
        texture.colorSpace = T.LinearSRGBColorSpace
        texture.needsUpdate = true
        this.texture = texture
      }
      this.source = source
      this.width = limit
    }
    scene.environment = this.texture ?? base
    scene.environmentIntensity = this.texture ? g.environmentPower : 0.24
    scene.environmentRotation.y = this.texture ? T.MathUtils.degToRad(g.rotation) : 0
    scene.backgroundRotation.y = scene.environmentRotation.y
    scene.backgroundIntensity = this.texture && g.backdrop ? g.environmentPower : 1
    if (g.backdrop && this.texture) {
      this.original = scene.background
      scene.background = this.texture
    }
  }
  clear() {
    this.texture?.dispose()
    this.texture = undefined
    this.source = undefined
  }
}
