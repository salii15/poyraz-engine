import { z } from 'zod'
import { embeddedBytes } from './embedded.ts'

export const heightSchema = z
  .strictObject({
    name: z.string().max(96),
    width: z.int().min(2).max(2048),
    height: z.int().min(2).max(2048),
    data: z
      .string()
      .max(11184812)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/),
    amplitude: z.number().min(0).max(120),
    offset: z.number().min(-60).max(60),
    flip: z.boolean(),
  })
  .refine(
    (h) =>
      h.data.length % 4 === 0 &&
      (h.data.length * 3) / 4 - (h.data.endsWith('==') ? 2 : h.data.endsWith('=') ? 1 : 0) ===
        h.width * h.height * 2,
  )
export type HeightSource = z.infer<typeof heightSchema>
const decoded = new WeakMap<HeightSource, DataView>()
export function sampleHeight(h: HeightSource, x: number, z: number, size: number) {
  let d = decoded.get(h)
  if (!d) {
    d = new DataView(embeddedBytes(h.data).buffer)
    decoded.set(h, d)
  }
  const u = Math.min(1, Math.max(0, x / size + 0.5)) * (h.width - 1)
  const v = Math.min(1, Math.max(0, (h.flip ? -z : z) / size + 0.5)) * (h.height - 1)
  const a = Math.min(h.width - 2, Math.floor(u)),
    b = Math.min(h.height - 2, Math.floor(v))
  const i = 2 * (b * h.width + a),
    s = h.width * 2,
    dx = u - a,
    dz = v - b
  const top = d.getUint16(i, true) * (1 - dx) + d.getUint16(i + 2, true) * dx
  const bottom = d.getUint16(i + s, true) * (1 - dx) + d.getUint16(i + s + 2, true) * dx
  return h.offset + (h.amplitude * (top * (1 - dz) + bottom * dz)) / 65535
}
export async function readHeight(file: File): Promise<HeightSource> {
  if (!file.size || file.size > 12 * 1024 * 1024) throw Error('Select a file up to 12 MiB.')
  let width: number, height: number, bytes: Uint8Array
  if (/\.(r16|raw)$/i.test(file.name)) {
    width = height = Math.sqrt(file.size / 2)
    if (!Number.isInteger(width) || width < 2 || width > 2048)
      throw Error('RAW file must be square and 16-bit. Maximum size is 2048 px.')
    bytes = new Uint8Array(await file.arrayBuffer())
  } else {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      throw Error('Select a PNG, JPG, WebP, or R16 file.')
    const image = await createImageBitmap(file, { colorSpaceConversion: 'none' })
    try {
      width = image.width
      height = image.height
      if (Math.min(width, height) < 2 || Math.max(width, height) > 2048)
        throw Error('Select a heightmap between 2 and 2048 pixels.')
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const rgb = ctx.getImageData(0, 0, width, height).data
      bytes = new Uint8Array(2 * width * height)
      for (let p = 0; p < width * height; p++) {
        const k = 4 * p
        bytes[2 * p] = bytes[2 * p + 1] = Math.round(
          0.2126 * rgb[k]! + 0.7152 * rgb[k + 1]! + 0.0722 * rgb[k + 2]!,
        )
      }
    } finally {
      image.close()
    }
  }
  let data = ''
  for (let i = 0; i < bytes.length; i += 12288)
    data += btoa(String.fromCharCode(...bytes.subarray(i, i + 12288)))
  return {
    data,
    width,
    height,
    name: file.name.slice(0, 96),
    amplitude: 24,
    offset: 0,
    flip: false,
  }
}
