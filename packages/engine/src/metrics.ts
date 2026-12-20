export interface FrameMetricsSnapshot {
  samples: number
  avgMs: number
  p95Ms: number
  fps: number
  overBudget: number
}

/**
 * Fixed-capacity ring buffer for zero-GC frame time telemetry.
 * Computes rolling average, p95 frame time, and budget misses (default 16.67ms / 60Hz).
 */
export class FrameMetrics {
  private readonly samples: Float64Array
  private readonly scratch: Float64Array
  private readonly budgetMs: number
  private cursor = 0
  private count = 0
  private lastTimestamp = -1

  constructor(capacity = 60, budgetMs = 1000 / 60) {
    this.samples = new Float64Array(Math.max(4, capacity))
    this.scratch = new Float64Array(this.samples.length)
    this.budgetMs = budgetMs
  }

  record(nowMs: number): number {
    if (this.lastTimestamp < 0) {
      this.lastTimestamp = nowMs
      return 0
    }
    const delta = Math.max(0, Math.min(250, nowMs - this.lastTimestamp))
    this.lastTimestamp = nowMs
    this.samples[this.cursor] = delta
    this.cursor = (this.cursor + 1) % this.samples.length
    if (this.count < this.samples.length) this.count++
    return delta
  }

  snapshot(): FrameMetricsSnapshot {
    if (this.count === 0) {
      return { samples: 0, avgMs: 0, p95Ms: 0, fps: 0, overBudget: 0 }
    }
    let sum = 0
    let overBudget = 0
    for (let i = 0; i < this.count; i++) {
      const value = this.samples[i]!
      this.scratch[i] = value
      sum += value
      if (value > this.budgetMs) overBudget++
    }
    const view = this.scratch.subarray(0, this.count)
    view.sort()
    const avgMs = sum / this.count
    const p95Index = Math.min(this.count - 1, Math.floor(this.count * 0.95))
    const p95Ms = view[p95Index]!
    return {
      samples: this.count,
      avgMs: Math.round(avgMs * 100) / 100,
      p95Ms: Math.round(p95Ms * 100) / 100,
      fps: avgMs > 0 ? Math.round(1000 / avgMs) : 0,
      overBudget,
    }
  }

  reset() {
    this.cursor = 0
    this.count = 0
    this.lastTimestamp = -1
  }
}
