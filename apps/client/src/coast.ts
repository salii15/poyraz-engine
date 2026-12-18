import { openGame } from '@platform/runtime/format'
export async function coast() {
  const url = new URL('../../../examples/Kiyi-Tatbikati.poygame', import.meta.url)
  const res = await fetch(url)
  if (!res.ok) throw Error('Tatbikat paketi yüklenemedi.')
  return openGame(await res.blob())
}
