function shallowEqualRecord(
  a?: Record<string, string | number>,
  b?: Record<string, string | number>,
): boolean {
  if (a === b) return true
  if (!a || !b) return false
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  for (let i = 0; i < keysA.length; i++) {
    const key = keysA[i]!
    if (a[key] !== b[key]) return false
  }
  return true
}

export interface HudLike {
  shoal?: boolean
  lock?: boolean
  instruments?: Record<string, string>
  gauges?: string
  health: number
  inventory: Record<string, number>
  driving: boolean
  speed: number
  nearby: boolean
  score: number
  status: string
  locked: boolean
  boost: boolean
  message: string
}

/**
 * Fast structural diff for 60Hz HUD updates, replacing per-frame JSON.stringify.
 */
export function hudChanged(prev: HudLike | undefined, next: HudLike): boolean {
  if (!prev) return true
  return (
    prev.score !== next.score ||
    prev.health !== next.health ||
    prev.status !== next.status ||
    prev.speed !== next.speed ||
    prev.driving !== next.driving ||
    prev.nearby !== next.nearby ||
    prev.locked !== next.locked ||
    prev.boost !== next.boost ||
    prev.shoal !== next.shoal ||
    prev.lock !== next.lock ||
    prev.message !== next.message ||
    prev.gauges !== next.gauges ||
    !shallowEqualRecord(prev.inventory, next.inventory) ||
    !shallowEqualRecord(prev.instruments, next.instruments)
  )
}
