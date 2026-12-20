import { openGame } from '@platform/runtime/format'
export async function coast(ridge = false) {
  const url = ridge
    ? new URL('../../../examples/North-Ridge.poygame', import.meta.url)
    : new URL('../../../examples/Coastal-Drill.poygame', import.meta.url)
  const res = await fetch(url)
  if (!res.ok) throw Error('Örnek oyun paketi yüklenemedi.')
  return openGame(await res.blob())
}
