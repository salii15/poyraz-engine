// Elapsed time is bounded so a stalled frame cannot trigger a spiral of updates.
export class FixedClock {
  readonly step = 1 / 60
  private previous?: number
  private remainder = 0

  reset() {
    this.previous = undefined
    this.remainder = 0
  }

  advance(nowMs: number, update: (dt: number) => void) {
    const delta = (nowMs - (this.previous ?? nowMs)) / 1000
    this.previous = nowMs
    this.remainder += Math.max(0, Math.min(delta, this.step * 5))
    while (this.remainder + 1e-10 >= this.step) {
      update(this.step)
      this.remainder = Math.max(0, this.remainder - this.step)
    }
    return this.remainder / this.step
  }
}
