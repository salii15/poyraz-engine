import * as T from 'three'
import type { Bitmap } from './format'
import type { Land } from './land.ts'
import { embeddedBytes } from './embedded.ts'

// Three GPU samplers cover all four layers. Pack individual linear channels into ORM.
export class SoilMaps {
  private key = ''
  private revision = 0
  private fallback = new T.DataArrayTexture(new Uint8Array(16), 1, 1, 4)
  private bindings = [{ value: this.fallback }, { value: this.fallback }, { value: this.fallback }]
  readonly flags = Array.from({ length: 4 }, () => new T.Vector4())
  readonly uniforms = {
    soilBase: this.bindings[0]!,
    soilN: this.bindings[1]!,
    soilORM: this.bindings[2]!,
    soilFlags: { value: this.flags },
  }
  constructor() {
    this.fallback.needsUpdate = true
  }
  private release() {
    for (const slot of this.bindings) {
      if (slot.value !== this.fallback) slot.value.dispose()
      slot.value = this.fallback
    }
    for (const f of this.flags) f.set(0, 0, 0, 0)
  }
  async update(l: Land, library: Bitmap[], size: number) {
    const key = JSON.stringify([size, ...l.layers.map((s) => s.maps)])
    if (this.key === key) return
    this.key = key
    const version = ++this.revision
    this.release()
    if (!l.layers.some((s) => s.maps && Object.keys(s.maps).length)) return
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    const stride = size * size * 4
    const arrays = [
      new Uint8Array(stride * 4),
      new Uint8Array(stride * 4),
      new Uint8Array(stride * 4),
    ]
    const masks: number[][] = []
    for (const [i, s] of l.layers.entries()) {
      const maps = s.maps ?? {},
        start = i * stride
      const orm = arrays[2]!
      for (let k = start; k < start + stride; k += 4) {
        orm[k] = 255
        orm[k + 1] = 255
      }
      for (const channel of ['albedo', 'normal', 'orm', 'ao', 'rough', 'metal'] as const) {
        const id = maps[channel]
        if (!id) continue
        const source = library.find((t) => t.id === id)
        if (!source) throw Error('Katman dokusu bulunamadı.')
        const image = await createImageBitmap(
          new Blob([embeddedBytes(source.data)], { type: 'image/png' }),
          { colorSpaceConversion: 'none' },
        )
        try {
          if (version !== this.revision) return
          ctx.clearRect(0, 0, size, size)
          ctx.drawImage(image, 0, 0, size, size)
          const pixels = ctx.getImageData(0, 0, size, size).data
          if (channel === 'albedo' || channel === 'normal' || channel === 'orm')
            arrays[channel === 'albedo' ? 0 : channel === 'normal' ? 1 : 2]!.set(pixels, start)
          else {
            const offset = channel === 'ao' ? 0 : channel === 'rough' ? 1 : 2
            for (let k = 0; k < stride; k += 4) orm[start + k + offset] = pixels[k]!
          }
        } finally {
          image.close()
        }
      }
      masks.push([
        Number(!!maps.albedo),
        Number(!!maps.normal),
        Number(!!(maps.rough || maps.orm)),
        Number(!!(maps.orm || maps.ao || maps.metal || maps.rough)),
      ])
    }
    arrays.forEach((data, i) => {
      const tex = new T.DataArrayTexture(data, size, size, 4)
      if (i === 0) tex.colorSpace = T.SRGBColorSpace
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.magFilter = T.LinearFilter
      tex.minFilter = T.LinearMipmapLinearFilter
      tex.generateMipmaps = true
      tex.needsUpdate = true
      this.bindings[i]!.value = tex
    })
    masks.forEach((mask, i) => this.flags[i]!.fromArray(mask))
  }
  dispose() {
    this.revision++
    this.release()
    this.fallback.dispose()
  }
}
