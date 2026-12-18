export interface Actions {
  held(action: string): boolean
  dragX: number
  dragY: number
  zoom: number
}

type Point = { x: number; y: number }

export class Input {
  private pointers = new Map<number, Point>()
  private keys = new Set<string>()
  private events = new AbortController()
  private x = 0
  private y = 0
  private zoom = 0

  constructor(
    element: HTMLElement,
    private bindings: Record<string, string>,
  ) {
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
          this.x += (e.clientX - p.x) / element.clientWidth
          this.y += (e.clientY - p.y) / element.clientHeight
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
        this.keys.add(e.code)
      },
      { signal },
    )
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), { signal })
    window.addEventListener('blur', () => this.reset(), { signal })
  }

  consume(): Actions {
    const actions = {
      held: (name: string) => Array.from(this.keys).some((code) => this.bindings[code] === name),
      dragX: this.x,
      dragY: this.y,
      zoom: this.zoom,
    }
    this.x = this.y = this.zoom = 0
    return actions
  }

  reset() {
    this.keys.clear()
    this.pointers.clear()
    this.x = this.y = this.zoom = 0
  }

  dispose() {
    this.events.abort()
    this.reset()
  }
}
