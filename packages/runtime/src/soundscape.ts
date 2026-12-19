import { soundState, type Listening, type Mix } from './sound.ts'

// Shared, looped noise and a small fixed bank of filters. No network or asset decoding.
export class Soundscape {
  private ctx: BaseAudioContext
  private master: GainNode
  private room: BiquadFilterNode
  private voices = new Map<string, { volume: GainNode; pitch: AudioParam; pan: StereoPannerNode }>()
  private sources: AudioScheduledSourceNode[] = []
  private last = -1
  private score?: number
  private health?: number
  private signals = 0
  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3.8), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.room = ctx.createBiquadFilter()
    this.room.type = 'lowpass'
    this.room.Q.value = -3
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.ratio.value = 6
    this.room.connect(this.master).connect(limiter).connect(ctx.destination)
    for (const key of [
      'wind',
      'rain',
      'snow',
      'surf',
      'breaker',
      'rumble',
      'engine',
      'harmonic',
      'night',
    ]) {
      const volume = ctx.createGain(),
        pan = ctx.createStereoPanner()
      volume.gain.value = 0
      volume.connect(pan).connect(this.room)
      let pitch: AudioParam
      if (['engine', 'harmonic', 'night'].includes(key)) {
        const osc = ctx.createOscillator()
        osc.type = key === 'engine' ? 'triangle' : 'sine'
        pitch = osc.frequency
        osc.connect(volume)
        osc.start()
        this.sources.push(osc)
      } else {
        const src = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter()
        src.buffer = buffer
        src.loop = true
        filter.type = key === 'rumble' ? 'lowpass' : 'bandpass'
        filter.Q.value = key === 'rumble' ? 4 : key === 'rain' ? 0.57 : 1.2
        pitch = filter.frequency
        src.connect(filter).connect(volume)
        src.start(0, Math.random() * buffer.duration)
        this.sources.push(src)
      }
      this.voices.set(key, { volume, pitch, pan })
    }
  }
  private tone(hz: number, end: number, gain: number, duration: number, offset = 0) {
    const ctx = this.ctx,
      t = ctx.currentTime + offset
    const o = ctx.createOscillator(),
      g = ctx.createGain()
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(end, t + duration)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + 0.018)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g).connect(this.room)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
    o.start(t)
    o.stop(t + duration)
  }
  private lastHorn = -3
  horn() {
    const t = this.ctx.currentTime
    if (t - this.lastHorn < 1.6) return
    this.lastHorn = t
    for (const hz of [106, 158, 214]) this.tone(hz, hz * 0.98, this.signals * 0.165, 2.1)
  }
  update(input: Listening, m: Mix, t: number) {
    if (t >= this.last && t - this.last < 0.055) return
    const ctx = this.ctx,
      now = ctx.currentTime,
      s = soundState(input, m, t)
    const play = (key: string, level: number, hz: number, pan = 0) => {
      const v = this.voices.get(key)!
      v.volume.gain.setTargetAtTime(level, now, key === 'rumble' ? 0.035 : 0.115)
      v.pitch.setTargetAtTime(hz, now, 0.075)
      v.pan.pan.setTargetAtTime(pan, now, 0.16)
    }
    this.master.gain.setTargetAtTime(s.master, now, 0.09)
    this.room.frequency.setTargetAtTime(s.cutoff, now, 0.18)
    this.signals = s.signals
    play('wind', s.wind * 0.62, 165 + 290 * s.wind, 0.44 * Math.sin(0.38 * t))
    play('rain', s.rain * 0.205, 3100 + 530 * Math.sin(t * 1.4), -0.2)
    play('snow', s.snow * 0.21, 860 + 150 * Math.sin(t * 0.8), 0.32)
    play('surf', s.surf * 0.62, 280 + 120 * Math.sin(t * 1.55), -0.32)
    play('breaker', s.surf ** 2 * 0.38, 1280 + 380 * Math.cos(t * 1.63), 0.34)
    play('rumble', s.rumble * 2.95, 120 + 49 * Math.sin(t * 6), s.pan)
    play('engine', s.engine * 0.19, s.rate + Math.sin(t * 19) * 0.64)
    play('harmonic', s.engine * 0.049, s.rate * 2.025)
    play(
      'night',
      s.night
        ? s.nature * 0.009 * Math.max(0, Math.sin(t * 24)) * Math.max(0, Math.sin(t * 2.7))
        : 0,
      3670,
      0.3,
    )
    if (
      this.last >= 0 &&
      Math.floor(t / 6) > Math.floor(this.last / 6) &&
      !s.night &&
      s.nature > 0.12
    ) {
      this.tone(1780, 2910, s.nature * 0.046, 0.19)
      this.tone(2680, 1790, s.nature * 0.038, 0.22, 0.24)
    }
    if (this.score !== undefined && input.score > this.score) {
      this.tone(590, 790, s.signals * 0.13, 0.16)
      this.tone(890, 1180, s.signals * 0.089, 0.27, 0.1)
    }
    if (this.health !== undefined && input.health < this.health)
      this.tone(202, 63, s.signals * 0.23, 0.33)
    this.score = input.score
    this.health = input.health
    this.last = t
  }
  dispose() {
    for (const source of this.sources) {
      source.stop()
      source.disconnect()
    }
    this.sources = []
    this.voices.clear()
    this.master.disconnect()
    this.room.disconnect()
  }
}
