import { generate, type Recipe } from '@platform/runtime/erosion'
import type { Land } from '@platform/runtime/land'
self.onmessage = ({ data }: { data: { land: Land; settings: Recipe } }) => {
  try {
    const result = generate(data.land, data.settings)
    self.postMessage(result, { transfer: [result.field.buffer] })
  } catch (e) {
    self.postMessage({ error: (e as Error).message })
  }
}
