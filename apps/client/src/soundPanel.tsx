import { useEffect, useRef, useState } from 'react'
import { Headphones, Home, SlidersHorizontal, Square, Trees, Volume2 } from 'lucide-react'
import { channels, mixes, soundState, type Mix, type Listening } from '@platform/runtime/sound'
import { Soundscape } from '@platform/runtime/soundscape'
import type { Level } from '@platform/runtime/format'
import { elevation } from '@platform/runtime/land'
export function SoundPanel({ level, edit }: { level: Level; edit: (l: Level) => void }) {
  const [active, set] = useState(false),
    [error, report] = useState(false)
  const [state, choose] = useState('scene')
  const live = useRef<{ ctx: AudioContext; fx: Soundscape; start: number } | undefined>(undefined)
  const settings = level.audio ?? mixes.balanced
  const hero = level.entities.find((e) => e.kind === 'hero')!
  const input: Listening = {
    climate: level.climate,
    night: level.light === 'night',
    motor: level.vehicle?.kind,
    sea: level.land?.sea ? Math.max(0.01, level.land.sea.swell) : level.coast?.sea ? 1 : 0,
    depth: level.land?.sea ? level.land.sea.height - elevation(level.land, hero.x, hero.z) : 0,
    speed: state === 'scene' ? 0 : 28,
    score: 0,
    health: 100,
    power: state === 'scene' ? 0 : 0.68,
    rpm: state === 'scene' ? 800 : 2400,
    inside: state === 'cabin',
  }
  const latest = useRef({ input, settings })
  latest.current = { input, settings }
  function stop() {
    const a = live.current
    if (a) {
      a.fx.dispose()
      void a.ctx.close()
      live.current = undefined
    }
  }
  useEffect(() => () => stop(), [])
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => {
      const a = live.current
      if (a) a.fx.update(latest.current.input, latest.current.settings, a.ctx.currentTime - a.start)
    }, 65)
    const quiet = () => {
      if (document.hidden) {
        stop()
        set(false)
      }
    }
    document.addEventListener('visibilitychange', quiet)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', quiet)
    }
  }, [active])
  async function toggle() {
    report(false)
    if (live.current) {
      stop()
      set(false)
      return
    }
    try {
      const ctx = new AudioContext()
      live.current = { ctx, fx: new Soundscape(ctx), start: ctx.currentTime }
      set(true)
      await ctx.resume()
    } catch {
      stop()
      set(false)
      report(true)
    }
  }
  function apply(audio: Mix) {
    edit({ ...level, audio })
  }
  return (
    <section className="sound-panel">
      <h3>
        <Headphones /> Ses stüdyosu
      </h3>
      <div className="sim-panel">
        <div className="sky-presets">
          {(
            [
              ['balanced', 'Balanced', SlidersHorizontal],
              ['cabin', 'Cabin', Home],
              ['wild', 'Nature', Trees],
            ] as const
          ).map(([k, label, Icon]) => (
            <button key={k} onClick={() => apply(mixes[k])}>
              <Icon size={14} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <label>
          Dinleme
          <select value={state} onChange={(e) => choose(e.target.value)}>
            <option value="scene">Başlangıç</option>
            <option value="power">Seyir</option>
            <option value="cabin">Kabin içi</option>
          </select>
        </label>
        <button aria-pressed={active} onClick={() => void toggle()}>
          {active ? <Square /> : <Volume2 />}
          {active ? 'Önizlemeyi durdur' : 'Sesi önizle'}
        </button>
        <small>
          {error
            ? 'Ses aygıtı kullanılamıyor.'
            : soundState(input, settings, 0).name + ' · Oyun sırasında otomatik geçiş'}
        </small>
        {(Object.keys(channels) as (keyof Mix)[]).map((k) => (
          <label key={k}>
            {channels[k]}
            <output>%{Math.round(100 * settings[k])}</output>
            <input
              type="range"
              aria-label={channels[k] + ' seviyesi'}
              value={settings[k]}
              min={0}
              max={1}
              step={0.01}
              onChange={(e) => apply({ ...settings, [k]: +e.target.value })}
            />
          </label>
        ))}
      </div>
    </section>
  )
}
