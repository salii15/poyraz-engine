export interface Actions {
  held(action: string): boolean
  dragX: number
  dragY: number
  zoom: number
}

type Point = { x: number; y: number }

/**
 * O(1) reference-counted action state tracker.
 * Avoids allocating temporary arrays on every held() check during 60Hz ticks.
 */
export class ActionState {
  private readonly bindings: Record<string, string>
  private readonly keys = new Set<string>()
  private readonly counts = new Map<string, number>()

  constructor(bindings: Record<string, string>) {
    this.bindings = bindings
  }

  press(code: string): boolean {
    const action = this.bindings[code]
    if (!action) return false
    if (this.keys.has(code)) return true
    this.keys.add(code)
    this.counts.set(action, (this.counts.get(action) ?? 0) + 1)
    return true
  }

  release(code: string) {
    if (!this.keys.delete(code)) return
    const action = this.bindings[code]
    if (!action) return
    const next = (this.counts.get(action) ?? 1) - 1
    if (next <= 0) this.counts.delete(action)
    else this.counts.set(action, next)
  }

  held = (action: string): boolean => (this.counts.get(action) ?? 0) > 0

  reset() {
    this.keys.clear()
    this.counts.clear()
  }
}

export class Input {
  private readonly pointers = new Map<number, Point>()
  private readonly actions: ActionState
  private readonly events = new AbortController()
  private readonly snapshot: Actions
  private x = 0
  private y = 0
  private zoom = 0

  constructor(element: HTMLElement, bindings: Record<string, string>) {
    this.actions = new ActionState(bindings)
    this.snapshot = {
      held: this.actions.held,
      dragX: 0,
      dragY: 0,
      zoom: 0,
    }
    const signal = this.events.signal
    const distance = () => {
      const [a, b] = this.pointers.values()
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
    }
    element.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0) return
        element.setPointerCapture(e.pointerId)
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      },
      { signal },
    )
    element.addEventListener(
      'pointermove',
      (e) => {
        const p = this.pointers.get(e.pointerId)
        if (!p) return
        const before = distance()
        if (this.pointers.size === 1) {
          this.x += (e.clientX - p.x) / Math.max(1, element.clientWidth)
          this.y += (e.clientY - p.y) / Math.max(1, element.clientHeight)
        }
        p.x = e.clientX
        p.y = e.clientY
        if (before) this.zoom += Math.log(Math.max(1, distance()) / before)
      },
      { signal },
    )
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      element.addEventListener(event, (e) => this.pointers.delete(e.pointerId), { signal })
    }
    element.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        this.zoom -= Math.sign(e.deltaY) * 0.09
      },
      { passive: false, signal },
    )
    window.addEventListener(
      'keydown',
      (e) => {
        if (!bindings[e.code] || e.metaKey || e.ctrlKey || e.altKey) return
        if (
          e.target instanceof HTMLElement &&
          e.target.closest('input,select,textarea,[contenteditable]')
        )
          return
        e.preventDefault()
        this.actions.press(e.code)
      },
      { signal },
    )
    window.addEventListener('keyup', (e) => this.actions.release(e.code), { signal })
    window.addEventListener('blur', () => this.reset(), { signal })
  }

  consume(): Actions {
    this.snapshot.dragX = this.x
    this.snapshot.dragY = this.y
    this.snapshot.zoom = this.zoom
    this.x = this.y = this.zoom = 0
    return this.snapshot
  }

  reset() {
    this.actions.reset()
    this.pointers.clear()
    this.x = this.y = this.zoom = 0
  }

  dispose() {
    this.events.abort()
    this.reset()
  }
}
