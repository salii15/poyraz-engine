import * as T from 'three'

export class Animator {
  private mixer: T.AnimationMixer
  private active?: T.AnimationAction
  private fading = new Map<T.AnimationAction, number>()
  constructor(
    root: T.Object3D,
    private clips: T.AnimationClip[],
  ) {
    this.mixer = new T.AnimationMixer(root)
  }
  update(dt: number, index: number, rate: number, once = false) {
    const clip = this.clips[index]
    const next = clip ? this.mixer.clipAction(clip) : undefined
    if (next !== this.active) {
      const old = this.active
      if (next) {
        this.fading.delete(next)
        next
          .reset()
          .setLoop(once ? T.LoopOnce : T.LoopRepeat, Infinity)
          .setEffectiveWeight(1)
          .play()
        next.clampWhenFinished = once
        if (old) next.crossFadeFrom(old, 0.16, false)
      }
      if (old) this.fading.set(old, next ? 0.16 : 0)
      this.active = next
    }
    for (const [action, t] of this.fading) {
      if (t <= dt) {
        action.stop()
        this.fading.delete(action)
      } else this.fading.set(action, t - dt)
    }
    if (next) next.timeScale = rate
    this.mixer.update(dt)
  }
  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mixer.getRoot())
    this.fading.clear()
  }
}
